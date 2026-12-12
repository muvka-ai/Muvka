import type { MediaCandidate } from "@/components/MediaCandidateStrip";
import { api } from "@/lib/api";
import { planDeclaresNoVariants } from "@/lib/derivedAssetPlan";
import { storyboardDialogueLines } from "@muvka/shared";
import { isActiveGenerationState } from "@muvka/shared/enums";
import { type AssetMediaRow, assetMedia, groupMediaCandidates } from "./assetProjection";
import {
  type AssemblyAspect,
  type ReadinessView,
  blockerGroups,
  cellPhase,
  expectedSelections,
} from "./deliveryAssembly";
import { type TaskLike, isActiveTask } from "./taskButtons";
import type { TaskSubmissionResponse } from "./taskSubmission";

export const finishSteps = [
  "script",
  "assetList",
  "shootingPlan",
  "productionMaterialImages",
  "storyboardTable",
  "audio",
  "videoTracks",
  "delivery",
] as const;
export type FinishStep = (typeof finishSteps)[number];
export type FinishBatch = "assets" | "variants" | "image" | "tts" | "video";
type Asset = AssetMediaRow & { id: string; generationState: string };
interface Assets {
  assets: Asset[];
  derivedAssets: Asset[];
  links: { assetKind: string; assetId: string }[];
  mediaCandidates: MediaCandidate[];
}
interface Board {
  id: string;
  imagePath: string | null;
  generationState: string;
  videoDesc: unknown;
  audioPath: string | null;
  audioState: string;
  dialogueAudioStale: boolean;
}
interface Boards {
  storyboards: Board[];
  mediaCandidates: (MediaCandidate & { inputFingerprint?: string | null })[];
}
interface Tracks {
  tracks: {
    id: string;
    prompt: string;
    state: string;
    selectedCandidateId: string | null;
    storyboardId: string | null;
  }[];
  candidates: { id: string; trackId: string; filePath: string | null; state: string }[];
  trackStoryboards: { storyboardId: string; videoTrackId: string }[];
}

export interface FinishOptions {
  projectId: string;
  episodeId: string;
  aspect: AssemblyAspect;
  locale: string;
  imageModel: string | null;
  videoModel: string | null;
  signal: AbortSignal;
  progress: (stage: FinishStep, done?: number, total?: number) => void;
  approve: (kind: FinishBatch, ids: string[]) => Promise<boolean>;
  /** Optional visual inspection is distinct from the mandatory source and selection gates. */
  screen?: (id: string, signal: AbortSignal) => Promise<string | null>;
}

export function finishedFilm(check: ReadinessView | undefined) {
  if (!check?.ready || check.draft || cellPhase(check, false) !== "succeeded") return;
  const timeline = check.timeline;
  if (timeline?.outputCandidateId && timeline.outputPath) return timeline;
}

function waitForPoll(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 1800);
    signal.addEventListener("abort", cancel, { once: true });
  });
}

/** One explicit run. Only the server's persisted episode, tasks and adopted media count as progress. */
export async function finishComicEpisode(options: FinishOptions) {
  const {
    projectId,
    episodeId,
    aspect,
    locale,
    imageModel,
    videoModel,
    signal,
    progress,
    approve,
  } = options;
  const base = `/api/projects/${encodeURIComponent(projectId)}`;
  const ep = encodeURIComponent(episodeId);
  const scope = `?scriptEpisodeId=${ep}`;
  const episode = `/episodes/${ep}`;
  const delivery = `/delivery/episodes/${ep}`;
  const read = <T>(path: string) => {
    signal.throwIfAborted();
    return api<T>(base + path, { signal, cache: "no-store" });
  };
  const readBoards = () => read<Boards>(`/storyboards${scope}`);
  const readAssets = () => read<Assets>(`/assets${scope}`);
  const readTracks = () => read<Tracks>(`/tracks${scope}`);
  const readScript = async () =>
    (await read<{ episode: { content: string; version: number } }>(episode)).episode;
  const readTasks = async () => (await read<{ tasks: TaskLike[] }>("/tasks")).tasks;
  const readPlan = async () =>
    (
      await read<{ workspace: { content: string; updatedAt: number } | null }>(
        `${episode}/workspaces/shooting_plan`,
      )
    ).workspace;
  const readiness = () =>
    read<ReadinessView>(
      `${delivery}/readiness?${new URLSearchParams({ aspect, locale, draft: "false" })}`,
    );
  let step: FinishStep = "script";
  const enter = (next: FinishStep) => {
    signal.throwIfAborted();
    step = next;
    progress(next);
  };
  enter("script");
  const original = await readScript();
  if (!original.content.trim()) throw new Error("episode_script_required");
  const verifyScript = async () => {
    const current = await readScript();
    if (current.version !== original.version || current.content !== original.content)
      throw new Error("version_conflict");
  };

  // The first tasks page contains all active rows. Look up older terminal rows individually only when needed.
  async function submit(path: string, json: object) {
    await verifyScript();
    signal.throwIfAborted();
    const result = await api<
      TaskSubmissionResponse & { reused?: boolean; outputCandidateId?: string }
    >(base + path, { json, signal });
    const refused = result.failures?.[0];
    if (refused)
      throw new Error(refused.code || refused.error || refused.message || "operation_failed");
    if (path === `${delivery}/assemble` && result.reused && result.outputCandidateId) return;
    if (!result.taskIds?.length) throw new Error("generated_content_missing");
    const pending = new Set(result.taskIds);
    const total = pending.size;
    while (pending.size) {
      progress(step, total - pending.size, total);
      const tasks = new Map((await readTasks()).map((task) => [task.id, task]));
      for (const id of pending) {
        const task =
          tasks.get(id) ??
          (await read<{ task: TaskLike }>(`/tasks/${encodeURIComponent(id)}`)).task;
        if (isActiveTask(task)) continue;
        if (task.state !== "succeeded") throw new Error(task.failureReason || "operation_failed");
        pending.delete(id);
      }
      if (pending.size) await waitForPoll(signal);
    }
  }
  const generate = (target: string) =>
    submit("/creative-documents/generate", { target, episodeId });
  function neededImages(rows: Asset[], candidates: MediaCandidate[], kind: string) {
    const grouped = groupMediaCandidates(candidates);
    return rows
      .filter((row) => {
        const media = assetMedia(row);
        if (media.kind !== "image" || media.src || row.filePath) return false;
        const takes = grouped.get(`${kind}:${row.id}:image`) ?? [];
        if (takes.some((t) => t.state === "succeeded" && t.filePath))
          throw new Error("finishReview");
        if (isActiveGenerationState(row.generationState)) throw new Error("finishActive");
        return true;
      })
      .map((row) => row.id);
  }
  const variants = (data: Assets) => {
    const ids = new Set(
      data.links.filter((link) => link.assetKind === "derived_asset").map((link) => link.assetId),
    );
    return data.derivedAssets.filter((row) => ids.has(row.id));
  };

  // Existing boards are authoritative. Re-extracting a cast or recreating a plan could change older work.
  let boards = await readBoards();
  if (!boards.storyboards.length) {
    enter("assetList");
    let assets = await readAssets();
    if (!assets.assets.length) {
      await submit(`${episode}/extract`, {});
      assets = await readAssets();
      if (!assets.assets.length) throw new Error("episode_assets_required");
    }
    enter("shootingPlan");
    let plan = await readPlan();
    if (!plan?.content.trim()) {
      await generate("shooting_plan");
      plan = await readPlan();
      if (!plan?.content.trim()) throw new Error("shooting_plan_required");
    }

    enter("productionMaterialImages");
    for (const kind of ["assets", "variants"] as const) {
      assets = await readAssets();
      const derived = kind === "variants";
      if (derived && !variants(assets).length && !planDeclaresNoVariants(plan.content)) {
        const analyzed = (await readTasks()).some(
          (task) =>
            task.type === "creative_document_generation" &&
            task.payload?.target === "derived_assets" &&
            task.payload.episodeId === episodeId &&
            task.state === "succeeded" &&
            (task.createdAt ?? 0) >= plan.updatedAt,
        );
        if (!analyzed) {
          await generate("derived_assets");
          assets = await readAssets();
        }
      }
      const missing = (data: Assets) =>
        neededImages(
          derived ? variants(data) : data.assets,
          data.mediaCandidates,
          derived ? "derived_asset" : "asset",
        );
      const ids = missing(assets);
      if (!ids.length) continue;
      if (!(await approve(kind, ids))) return;
      const current = new Set(missing(await readAssets()));
      const targets = ids.filter((id) => current.has(id));
      if (targets.length)
        await submit("/assets/generate", {
          assetIds: derived ? [] : targets,
          derivedAssetIds: derived ? targets : [],
          model: imageModel,
          promptMode: derived ? "reuse" : "regenerate",
        });
      if (missing(await readAssets()).length) throw new Error("finishReview");
    }
    enter("storyboardTable");
    await generate("storyboard_table");
    boards = await readBoards();
    if (!boards.storyboards.length) throw new Error("generated_content_missing");
  }
  enter("storyboardTable");
  // The existing scoped tracks endpoint creates missing memberships idempotently.
  let tracks = await readTracks();
  // The scoped tracks read above builds missing memberships. Check the resulting cut
  // before asking the user to pay for frames, dubbing or video.
  const checkStory = (view: ReadinessView) => {
    if (!view.storyIssue) return;
    const { code } = view.storyIssue;
    enter(
      code === "story_missing_shot" || code === "story_repeat_shot" || code === "story_shot_order"
        ? "videoTracks"
        : "storyboardTable",
    );
    throw new Error(code);
  };
  checkStory(await readiness());
  function neededFrames(data: Boards, video: Tracks) {
    const selected = new Set(video.tracks.filter((t) => t.selectedCandidateId).map((t) => t.id));
    const covered = new Set(
      video.trackStoryboards
        .filter((link) => selected.has(link.videoTrackId))
        .map((link) => link.storyboardId),
    );
    for (const track of video.tracks)
      if (track.storyboardId && selected.has(track.id)) covered.add(track.storyboardId);
    return neededImages(
      data.storyboards
        .filter((row) => !covered.has(row.id))
        .map((row) => ({
          id: row.id,
          generatedImagePath: row.imagePath,
          generationState: row.generationState,
        })),
      data.mediaCandidates,
      "storyboard",
    );
  }
  const frames = neededFrames(boards, tracks);
  if (frames.length) {
    if (!(await approve("image", frames))) return;
    const current = new Set(neededFrames(await readBoards(), await readTracks()));
    const ids = frames.filter((id) => current.has(id));
    if (ids.length)
      await submit("/storyboards/generate", {
        storyboardIds: ids,
        model: imageModel,
        promptMode: "regenerate",
      });
    boards = await readBoards();
    if (neededFrames(boards, await readTracks()).length) throw new Error("finishReview");
  }
  enter("audio");
  const missingVoices = (data: Boards) => {
    const mixes = new Set(
      data.mediaCandidates
        .filter(
          (take) =>
            take.mediaKind === "audio" &&
            take.state === "succeeded" &&
            take.filePath &&
            take.audioRole !== "line" &&
            !take.inputFingerprint?.startsWith("tts-line:"),
        )
        .map((take) => take.targetId),
    );
    return data.storyboards
      .filter((row) => {
        if (
          (row.audioPath && !row.dialogueAudioStale) ||
          !storyboardDialogueLines(row.videoDesc).length
        )
          return false;
        if (isActiveGenerationState(row.audioState)) throw new Error("finishActive");
        if (!row.audioPath && mixes.has(row.id)) throw new Error("finishReview");
        return true;
      })
      .map((row) => row.id);
  };
  const voices = missingVoices(boards);
  if (voices.length) {
    if (!(await approve("tts", voices))) return;
    const current = new Set(missingVoices(await readBoards()));
    const ids = voices.filter((id) => current.has(id));
    if (ids.length) await submit("/storyboards/tts", { storyboardIds: ids, onlyMissing: true });
    if (missingVoices(await readBoards()).length) throw new Error("dialogue_audio_missing");
  }
  enter("videoTracks");
  function missingVideos(data: Tracks) {
    if (!data.tracks.length) throw new Error("no_tracks");
    const pending = data.tracks.filter((t) => !t.selectedCandidateId);
    const available = new Set(
      data.candidates.filter((c) => c.state === "succeeded" && c.filePath).map((c) => c.trackId),
    );
    if (pending.some((t) => available.has(t.id))) throw new Error("finishReview");
    if (pending.some((t) => isActiveGenerationState(t.state))) throw new Error("finishActive");
    return pending;
  }
  tracks = await readTracks();
  const prompts = missingVideos(tracks)
    .filter((t) => !t.prompt.trim())
    .map((t) => t.id);
  if (prompts.length) {
    await submit("/tracks/prompt", { trackIds: prompts });
    tracks = await readTracks();
    if (missingVideos(tracks).some((t) => !t.prompt.trim()))
      throw new Error("generated_content_missing");
  }
  const videos = missingVideos(tracks).map((t) => t.id);
  if (videos.length) {
    if (!(await approve("video", videos))) return;
    const current = new Set(missingVideos(await readTracks()).map((t) => t.id));
    const ids = videos.filter((id) => current.has(id));
    if (ids.length) await submit("/tracks/generate", { trackIds: ids, model: videoModel });
  }
  enter("delivery");
  const check = await readiness();
  checkStory(check);
  if (!check.ready || check.draft) {
    const code = blockerGroups(check, false)[0]?.codes[0];
    if (code === "no_selected_video") enter("videoTracks");
    throw new Error(code || "assembly_blocked");
  }
  if (cellPhase(check, false) === "succeeded" && !finishedFilm(check))
    throw new Error("finishUnavailable");
  if (!finishedFilm(check)) {
    const reviewKey = options.screen ? await options.screen(episodeId, signal) : null;
    if (options.screen && !reviewKey) return;
    await submit(`${delivery}/assemble`, {
      aspect,
      locale,
      draft: false,
      ...(reviewKey ? { reviewKey } : {}),
      expectedSelections: expectedSelections(check),
    });
  }
  const output = finishedFilm(await readiness());
  if (!output) throw new Error("generated_content_missing");
  return output;
}

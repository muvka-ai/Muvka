import { createHash } from "node:crypto";
import { realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, sep } from "node:path";
import {
  type MuvkaDb,
  assets,
  dataRoot,
  episodeProductionWorkspaces,
  materializeForProvider,
  projects,
  scriptEpisodes,
  storyboards,
  videoCandidates,
  videoTracks,
} from "@muvka/db";
import { readShotContinuityState, storyboardDialogueLines } from "@muvka/shared";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { type ComicReviewView, audienceFinding, canReshoot, shotFinding } from "../comicReview";
import { comicCrew, crewText } from "./comicCrew";
import { checkComicCut } from "./comicStoryContinuity";
import { resolveShotFacts } from "./deliveryTimeline";
import { encodeModelRef } from "./llm";
import { decodePerShotPromptDocument } from "./promoShotGeneration";
import { resolveBreakdownVisionModel } from "./referenceBreakdownVision";
import { loadShotDialogueLines } from "./shotDialogueTimeline";

export const reviewKind = "comic_review";
export const reviewRecord = z.object({
  key: z.string(),
  rows: z.array(
    z.object({
      trackId: z.string(),
      candidateId: z.string(),
      finding: shotFinding,
      samples: z.array(z.number().int().nonnegative()).min(1).max(3),
      previous: z.boolean(),
    }),
  ),
  audience: audienceFinding.optional(),
});
export type ReviewRecord = z.infer<typeof reviewRecord>;
export class ReviewError extends Error {
  constructor(
    public code: string,
    public status = 409,
  ) {
    super(code);
  }
}
function clipIdentity(ref: string | null) {
  if (!ref || /^(https?:|data:|blob:)/i.test(ref)) return null;
  try {
    const root = realpathSync(dataRoot());
    const path = realpathSync(materializeForProvider(ref));
    const rel = relative(root, path);
    if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return null;
    const stat = statSync(path, { bigint: true });
    if (!stat.isFile() || !stat.size) return null;
    return { path, stamp: [stat.size, stat.ctimeNs, stat.mtimeNs, stat.ino].join("/") };
  } catch {
    return null;
  }
}

function singlePrompt(prompt: string) {
  if (!prompt.trim()) return false;
  try {
    return decodePerShotPromptDocument(prompt, 1).length === 1;
  } catch {
    return false;
  }
}
export interface ReviewSourceDeps {
  vision?: typeof resolveBreakdownVisionModel;
  clip?: typeof clipIdentity;
  crew?: typeof comicCrew;
}
export function readComicReview(
  db: MuvkaDb,
  projectId: string,
  episodeId: string,
  deps: ReviewSourceDeps = {},
) {
  const episode = db
    .select({ script: scriptEpisodes.content, version: scriptEpisodes.version })
    .from(scriptEpisodes)
    .innerJoin(projects, eq(scriptEpisodes.projectId, projects.id))
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.projectType, "comic_drama"),
        eq(scriptEpisodes.id, episodeId),
      ),
    )
    .get();
  if (!episode) throw new ReviewError("not_found", 404);
  const load = deps.crew ?? comicCrew;
  const shots = load("shot_review");
  const audience = load("audience_review");
  const enabled = (name: string) => shots.some((s) => s.name === name);
  const handoff = enabled("comic-shot-handoff");
  const wantAudience = audience.some((s) => s.name === "comic-audience-review");
  const model = (deps.vision ?? resolveBreakdownVisionModel)(db, projectId);
  const ref =
    model.state === "available" ? encodeModelRef(model.providerId, model.modelName) : null;
  const boards = db
    .select({
      id: storyboards.id,
      sceneNo: storyboards.sceneNo,
      order: storyboards.order,
      blocking: storyboards.blocking,
      videoDesc: storyboards.videoDesc,
      visual: storyboards.visualPrompt,
      duration: storyboards.durationSec,
      audio: storyboards.audioPath,
    })
    .from(storyboards)
    .where(and(eq(storyboards.projectId, projectId), eq(storyboards.scriptEpisodeId, episodeId)))
    .orderBy(asc(storyboards.sceneNo), asc(storyboards.order), asc(storyboards.id))
    .all();
  const byId = new Map(boards.map((b) => [b.id, b]));
  const names = new Map(
    db
      .select({ id: assets.id, name: assets.name })
      .from(assets)
      .where(eq(assets.projectId, projectId))
      .all()
      .map((a) => [a.id, a.name]),
  );
  const tracks = db
    .select({
      trackId: videoTracks.id,
      shot: videoTracks.storyboardId,
      prompt: videoTracks.prompt,
      candidateId: videoCandidates.id,
      path: videoCandidates.filePath,
    })
    .from(videoTracks)
    .leftJoin(
      videoCandidates,
      and(
        eq(videoCandidates.projectId, projectId),
        eq(videoCandidates.trackId, videoTracks.id),
        eq(videoCandidates.id, videoTracks.selectedCandidateId),
        eq(videoCandidates.state, "succeeded"),
      ),
    )
    .where(and(eq(videoTracks.projectId, projectId), eq(videoTracks.scriptEpisodeId, episodeId)))
    .orderBy(asc(videoTracks.order), asc(videoTracks.id))
    .all();
  const clips = tracks.map((t) => {
    const facts = resolveShotFacts(db, projectId, episodeId, t.trackId, t.shot);
    let elapsed = 0;
    const members = (facts.ok ? facts.value : []).flatMap((m) => {
      const b = byId.get(m.id);
      if (!b) return [];
      const cues = loadShotDialogueLines(db, projectId, b.id).map((l) => ({
        speaker: l.speaker,
        startMs: elapsed + l.startMs,
        endMs: elapsed + l.endMs,
        text: l.text,
      }));
      elapsed += b.duration * 1000;
      const continuity = readShotContinuityState(b.videoDesc.continuityState);
      const state = continuity.status === "available" ? continuity.value : null;
      return [
        {
          id: b.id,
          scene: b.sceneNo,
          visual: b.visual.slice(0, 350),
          action: String(b.videoDesc.characterAction || b.videoDesc.visual || "").slice(0, 400),
          location: typeof b.videoDesc.scene === "string" ? b.videoDesc.scene.slice(0, 150) : "",
          emotion: typeof b.videoDesc.emotion === "string" ? b.videoDesc.emotion.slice(0, 120) : "",
          durationSec: b.duration,
          changes: state?.allowedChanges
            .slice(0, 8)
            .map((c) => ({ field: c.field, reason: c.reason.slice(0, 180) })),
          cast: state?.characters.slice(0, 8).map((c) => ({
            name: names.get(c.characterAssetId),
            outfit: c.costume.description.slice(0, 150) || names.get(c.costume.assetId ?? ""),
            injury: c.injury.slice(0, 120),
            holding: c.heldPropAssetIds.map((id) => names.get(id)).filter(Boolean),
          })),
          dialogue: storyboardDialogueLines(b.videoDesc).map((d) => ({
            speaker: d.speaker,
            line: d.line,
            kind: d.kind,
          })),
          cues,
        },
      ];
    });
    return {
      trackId: t.trackId,
      candidateId: t.candidateId ?? "",
      prompt: t.prompt,
      members,
      file: (deps.clip ?? clipIdentity)(t.path),
    };
  });
  const ready =
    clips.length > 0 &&
    boards.length > 0 &&
    clips.every((t) => t.candidateId && t.file && t.members.length) &&
    !checkComicCut(
      episode.script,
      boards,
      clips.flatMap((t) => t.members.map((m) => m.id)),
    );
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        "comic-review-v1",
        projectId,
        episodeId,
        episode,
        ref,
        shots,
        audience,
        boards,
        clips,
      ]),
    )
    .digest("hex");
  const saved = db
    .select({
      version: episodeProductionWorkspaces.version,
      structured: episodeProductionWorkspaces.structured,
    })
    .from(episodeProductionWorkspaces)
    .where(
      and(
        eq(episodeProductionWorkspaces.projectId, projectId),
        eq(episodeProductionWorkspaces.scriptEpisodeId, episodeId),
        eq(episodeProductionWorkspaces.kind, reviewKind),
      ),
    )
    .get();
  const prior = reviewRecord.safeParse(saved?.structured).data;
  const record: ReviewRecord =
    prior?.key === key &&
    prior.rows.every(
      (r, i) => r.trackId === clips[i]?.trackId && r.candidateId === clips[i]?.candidateId,
    )
      ? prior
      : { key, rows: [] };
  const remaining = clips.length - record.rows.length + (wantAudience && !record.audience ? 1 : 0);
  const items = record.rows.map(({ finding, ...meta }, i) => ({
    ...meta,
    ...finding,
    position: i + 1,
    retake:
      ready &&
      enabled("comic-targeted-retake") &&
      enabled("comic-shot-review") &&
      !!ref &&
      canReshoot(finding) &&
      clips[i]?.members.length === 1 &&
      singlePrompt(clips[i]?.prompt ?? ""),
  }));
  const attention =
    items.some((r) => r.status !== "ok") || !!(record.audience && record.audience.status !== "ok");
  const view: ComicReviewView = {
    key,
    count: clips.length,
    items,
    // MediaPreview uses the same authenticated project route as the production editor.
    // Never return absolute paths, remote URLs or paths of clips outside the accepted cut.
    previews:
      ready &&
      tracks.length > 1 &&
      tracks.every((t) => t.path?.startsWith("storage/") && !t.path.split("/").includes(".."))
        ? tracks.map((t) => t.path ?? "")
        : undefined,
    remaining,
    model: model.state === "available" ? model.modelName : null,
    handoff,
    audience: record.audience,
    state: !enabled("comic-shot-review")
      ? "disabled"
      : !ref
        ? "model"
        : !ready
          ? "waiting"
          : remaining
            ? items.length
              ? "partial"
              : "ready"
            : attention
              ? "attention"
              : "complete",
  };
  return {
    view,
    record,
    version: saved?.version,
    ref,
    script: episode.script,
    clips,
    shots,
    audience,
    shotText: crewText(shots),
    audienceText: crewText(audience),
  };
}
export type ComicSource = ReturnType<typeof readComicReview>;

// Only the reviewed suggestion is used. Never accept arbitrary prompt text from a retake request.
export function retakeFor(view: ComicReviewView, trackId: string, key: string) {
  if (view.key !== key || view.state !== "attention") return;
  const item = view.items.find((r) => r.trackId === trackId && r.retake);
  if (!item) return;
  const correction = item.correction.replace(/[\r\n\t]+/g, " ").trim();
  if (!correction || /https?:\/\/|data:|<\/?(?:system|tool|assistant)>/i.test(correction)) return;
  return { key, candidateId: item.candidateId, correction };
}
export const retakeSchema = z
  .object({
    episodeId: z.string().min(1),
    key: z.string().regex(/^[a-f0-9]{64}$/),
    candidateId: z.string().min(1),
    correction: z.string().trim().min(1).max(350),
  })
  .strict();

import { api } from "@/lib/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type FinishOptions, finishComicEpisode, finishedFilm } from "./comicFinish";
import type { ReadinessView } from "./deliveryAssembly";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));
afterEach(() => vi.resetAllMocks());

function existing() {
  const abort = new AbortController();
  const opts: FinishOptions = {
    projectId: "p",
    episodeId: "ep",
    locale: "zh",
    aspect: "9:16",
    imageModel: null,
    videoModel: null,
    signal: abort.signal,
    progress: vi.fn(),
    approve: vi.fn(async () => true),
  };
  const script = { content: "林舟抬起头。", version: 2 };
  const shot = (id: string, spoken = false, audioPath: string | null = null) => ({
    id,
    imagePath: "still.png",
    generationState: "succeeded",
    audioState: "idle",
    audioPath,
    dialogueAudioStale: false,
    videoDesc: { dialogue: spoken ? [{ line: "天亮了。", characterAssetId: "c" }] : [] },
  });
  const boards = { storyboards: [shot("s")], mediaCandidates: [] as object[] };
  const track = {
    id: "t",
    storyboardId: "s",
    prompt: "pan",
    state: "succeeded",
    selectedCandidateId: "good" as string | null,
  };
  const video = { tracks: [track], candidates: [] as object[], trackStoryboards: [] };
  const timeline = {
    id: "cut",
    outputPath: "a.mp4",
    outputCandidateId: "out",
    status: "succeeded",
    effectiveStatus: "succeeded",
    stale: false,
  };
  const check: ReadinessView = {
    ready: true,
    draftOnly: false,
    draft: false,
    episodeBlockers: [],
    sourceHash: "hash",
    timelineKey: "key",
    tracks: [
      {
        trackId: "t",
        order: 1,
        sourceCandidateId: "good",
        gateBasis: "gate_pass",
        dialogue: "none",
        sourceShortEdgePx: 720,
        draftOnly: [],
        blockers: [],
      },
    ],
    timeline,
  };
  const writes: [string, unknown][] = [];
  const task = { id: "job", state: "succeeded", failureReason: "model_not_configured" };
  const submit = vi.fn<(path: string) => object>(() => ({ taskIds: [task.id] }));
  vi.mocked(api).mockImplementation(async (url, init) => {
    expect(url.startsWith("/api/projects/p/")).toBe(true);
    const path = url.slice("/api/projects/p".length);
    if (init?.json) {
      writes.push([path, init.json]);
      return submit(path);
    }
    if (path === "/episodes/ep") return { episode: { ...script } };
    if (path === "/storyboards?scriptEpisodeId=ep") return boards;
    if (path === "/tracks?scriptEpisodeId=ep") return video;
    if (path === "/tasks") return { tasks: [task] };
    if (path === "/delivery/episodes/ep/readiness?aspect=9%3A16&locale=zh&draft=false")
      return check;
    throw new Error(`Unexpected ${path}`);
  });
  return {
    opts,
    abort,
    boards,
    shot,
    script,
    check,
    timeline,
    writes,
    track,
    video,
    task,
    submit,
    run: () => finishComicEpisode(opts),
  };
}

describe("finishing an existing comic episode", () => {
  it("holds the final cut on review concerns and binds an approved screening to the requested output", async () => {
    const f = existing();
    f.check.timeline = null;
    f.opts.screen = vi.fn(async () => null);
    expect(await f.run()).toBeUndefined();
    expect(f.writes).toEqual([]);
    f.opts.screen = vi.fn(async () => "a".repeat(64));
    f.submit.mockImplementation(() => {
      f.check.timeline = f.timeline;
      return { taskIds: ["job"] };
    });
    await f.run();
    expect(f.writes).toEqual([
      [
        "/delivery/episodes/ep/assemble",
        expect.objectContaining({ reviewKey: "a".repeat(64), draft: false }),
      ],
    ]);
  });
  it("stops on a story conflict before paying for more shots or voices", async () => {
    const f = existing();
    f.check.ready = false;
    f.check.storyIssue = { code: "story_shot_order", shot: 1 };
    f.track.selectedCandidateId = null;
    f.boards.storyboards.push(f.shot("voice", true));
    await expect(f.run()).rejects.toThrow("story_shot_order");
    expect(f.writes).toEqual([]);
    expect(f.opts.approve).not.toHaveBeenCalled();
  });
  it("reuses the selected clips and current film, including older clips without their original images", async () => {
    const f = existing();
    f.boards.storyboards[0]!.imagePath = "";
    expect(await f.run()).toEqual(f.timeline);
    expect(f.writes).toEqual([]);
    expect(f.opts.approve).not.toHaveBeenCalled();
  });
  it("requests only missing and outdated dialogue, never silent or already dubbed shots", async () => {
    const f = existing();
    f.boards.storyboards.push(f.shot("fresh", true, "ok.wav"), f.shot("missing", true), {
      ...f.shot("old", true, "old.wav"),
      dialogueAudioStale: true,
    });
    f.submit.mockImplementation(() => {
      for (const row of f.boards.storyboards.slice(2)) {
        row.audioPath = "new.wav";
        row.dialogueAudioStale = false;
      }
      return { taskIds: ["job"] };
    });
    await f.run();
    expect(f.opts.approve).toHaveBeenCalledWith("tts", ["missing", "old"]);
    expect(f.writes).toEqual([
      ["/storyboards/tts", { storyboardIds: ["missing", "old"], onlyMissing: true }],
    ]);
  });
  it("does not charge again if a mix was adopted during confirmation", async () => {
    const f = existing();
    const voice = f.shot("v", true);
    f.boards.storyboards.push(voice);
    f.opts.approve = async () => {
      voice.audioPath = "ready.wav";
      return true;
    };
    await f.run();
    expect(f.writes).toEqual([]);
  });
  it("does not regenerate a take waiting for review", async () => {
    const f = existing();
    f.track.selectedCandidateId = null;
    f.video.candidates.push({ trackId: "t", state: "succeeded", filePath: "take.mp4" });
    await expect(f.run()).rejects.toThrow("finishReview");
    expect(f.writes).toEqual([]);
  });
  it("stops for an unselected premix but allows checkpointed lines to resume", async () => {
    const f = existing();
    f.boards.storyboards.push(f.shot("v", true));
    const take = {
      targetId: "v",
      mediaKind: "audio",
      state: "succeeded",
      filePath: "mix.wav",
      inputFingerprint: "tts-premix:x",
    };
    f.boards.mediaCandidates.push(take);
    await expect(f.run()).rejects.toThrow("finishReview");
    take.inputFingerprint = "tts-line:x";
    f.opts.approve = vi.fn(async () => false);
    expect(await f.run()).toBeUndefined();
    expect(f.opts.approve).toHaveBeenCalledWith("tts", ["v"]);
    expect(f.writes).toEqual([]);
  });
  it("stops before writes on empty or concurrently edited scripts", async () => {
    const f = existing();
    f.script.content = " ";
    await expect(f.run()).rejects.toThrow("episode_script_required");
    f.script.content = "夜，雨。";
    f.track.selectedCandidateId = null;
    f.opts.approve = async () => {
      f.script.version++;
      return true;
    };
    await expect(f.run()).rejects.toThrow("version_conflict");
    expect(f.writes).toEqual([]);
  });
  it("leaves queued work alone", async () => {
    const f = existing();
    f.track.selectedCandidateId = null;
    f.track.state = "queued";
    await expect(f.run()).rejects.toThrow("finishActive");
    expect(f.writes).toEqual([]);
  });
  it("halts on partial admission failures or worker errors", async () => {
    const f = existing();
    f.track.selectedCandidateId = null;
    f.submit.mockReturnValueOnce({ taskIds: ["job"], failures: [{ code: "keyframe_missing" }] });
    await expect(f.run()).rejects.toThrow("keyframe_missing");
    f.task.state = "failed";
    await expect(f.run()).rejects.toThrow("model_not_configured");
    expect(f.writes.map(([path]) => path)).toEqual(["/tracks/generate", "/tracks/generate"]);
  });
  it("cancels polling without cancelling a submitted task", async () => {
    const f = existing();
    f.track.selectedCandidateId = null;
    f.task.state = "running";
    f.opts.progress = (_, done) => {
      if (done === 0) setTimeout(() => f.abort.abort(), 0);
    };
    await expect(f.run()).rejects.toMatchObject({ name: "AbortError" });
    expect(f.writes).toHaveLength(1);
  });
  it("blocks on delivery quality and never retries as draft", async () => {
    const f = existing();
    f.check.ready = false;
    f.check.draftOnly = true;
    f.check.tracks[0]!.draftOnly = ["source_below_720p"];
    await expect(f.run()).rejects.toThrow("source_below_720p");
    expect(f.writes).toEqual([]);
  });
  it("binds the current selection and requires a real output even after a successful job", async () => {
    const f = existing();
    f.check.timeline = null;
    await expect(f.run()).rejects.toThrow("generated_content_missing");
    expect(f.writes).toEqual([
      [
        "/delivery/episodes/ep/assemble",
        { aspect: "9:16", locale: "zh", draft: false, expectedSelections: { t: "good" } },
      ],
    ]);
  });
  it("rejects stale, draft and missing files", async () => {
    const f = existing();
    expect(finishedFilm({ ...f.check, draft: true })).toBeUndefined();
    expect(finishedFilm({ ...f.check, timeline: { ...f.timeline, stale: true } })).toBeUndefined();
    f.timeline.outputPath = "";
    expect(finishedFilm(f.check)).toBeUndefined();
    await expect(f.run()).rejects.toThrow("finishUnavailable");
    expect(f.writes).toEqual([]);
  });
});

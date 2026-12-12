import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { LlmCallInput } from "@muvka/agent";
import {
  modelBindings,
  projects,
  providerConfigs,
  scriptEpisodes,
  storyboards,
  videoTracks,
} from "@muvka/db";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { addTrack, makeAssemblyDb } from "./__fixtures__/deliveryAssemblyKit";
import { comicCrew, plannedHandoff } from "./comicCrew";
import { readComicReview, retakeFor } from "./comicReviewSource";
import { runComicScreening, type sampleJoin } from "./comicScreening";
import { providerPolicyFetch } from "./outboundPolicy";
vi.mock("./outboundPolicy", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./outboundPolicy")>()),
  providerPolicyFetch: vi.fn(),
}));

const vision = () => ({ state: "available" as const, providerId: "test", modelName: "vision" });
const clip = (ref: string | null) => (ref ? { path: ref, stamp: "1" } : null);
const good = { status: "ok", aspect: "clear", observation: "信封仍在右手", correction: "" };
const issue = {
  status: "issue",
  aspect: "handoff",
  observation: "切镜后直接换手",
  correction: "让信封保持在右手",
};
const audience = { status: "ok", summary: "递信、收信的因果清晰", focus: 2 };
const response = (result: unknown) => ({ text: JSON.stringify(result) });
function setup() {
  const db = makeAssemblyDb();
  db.update(projects).set({ projectType: "comic_drama" }).run();
  addTrack(db, 1);
  addTrack(db, 2);
  db.update(videoTracks).set({ prompt: "交接信封" }).run();
  const call = vi.fn(async (_request: LlmCallInput) => response(good));
  const sample = vi.fn(async (...[, prior]: Parameters<typeof sampleJoin>) => [
    ...(prior ? [{ url: "data:image/jpeg;base64,QQ==", time: 2900, previous: true }] : []),
    { url: "data:image/jpeg;base64,Qg==", time: 0, previous: false },
  ]);
  const deps = { vision, clip, call, sample };
  const read = () => readComicReview(db, "p", "ep", deps).view;
  const { key } = read();
  const step = (step: number, signal = new AbortController().signal) =>
    runComicScreening(db, "p", "ep", { step, key, locale: "zh" }, signal, deps);
  return { db, deps, key, read, step, call, sample };
}
describe("comic screening", () => {
  it("uses the bound vision model and sends image parts through the production SDK without exposing local paths", async () => {
    const { db, sample } = setup();
    db.insert(providerConfigs)
      .values({
        id: "lm",
        userId: "u",
        providerId: "lmstudio",
        enabled: true,
        inputValues: { baseUrl: "http://127.0.0.1:1234/v1" },
        enabledModels: ["qwen3.6-27b"],
      })
      .run();
    db.insert(modelBindings)
      .values({
        id: "binding",
        projectId: null,
        kind: "text",
        slot: "default",
        providerId: "lmstudio",
        modelName: "qwen3.6-27b",
      })
      .run();
    const outbound = vi.mocked(providerPolicyFetch);
    outbound.mockResolvedValueOnce(
      Response.json({
        id: "mock",
        object: "chat.completion",
        created: 1,
        model: "qwen3.6-27b",
        choices: [
          {
            index: 0,
            message: { role: "assistant", content: JSON.stringify(good) },
            finish_reason: "stop",
          },
        ],
        usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
      }),
    );
    const { view } = readComicReview(db, "p", "ep", { clip });
    expect(view).toMatchObject({ model: "qwen3.6-27b", state: "ready" });
    expect(outbound).not.toHaveBeenCalled();
    const result = await runComicScreening(
      db,
      "p",
      "ep",
      { key: view.key, step: 0, locale: "zh" },
      new AbortController().signal,
      { clip, sample },
    );
    expect(result.items[0]?.status).toBe("ok");
    expect(outbound).toHaveBeenCalledTimes(1);
    const body = String(outbound.mock.calls[0]?.[1]?.body);
    expect(body).toContain("image_url");
    expect(body).toContain("data:image/jpeg;base64");
    expect(body).not.toContain("storage/videos");
  });
  it("passes only the planned action of the immediately preceding shot in this scene", () => {
    const { db } = setup();
    db.update(storyboards)
      .set({ videoDesc: { characterAction: "抬起右手", dialogue: [{ line: "不许带入的台词" }] } })
      .where(eq(storyboards.id, "sb_1"))
      .run();
    const current = db.select().from(storyboards).where(eq(storyboards.id, "sb_2")).get()!;
    expect(plannedHandoff(db, current)).toContain("抬起右手");
    expect(plannedHandoff(db, current)).not.toContain("不许带入的台词");
    expect(plannedHandoff(db, { ...current, sceneNo: 2 })).toBe("");
    expect(plannedHandoff(db, { ...current, projectId: "other" })).toBe("");
    expect(plannedHandoff(db, { ...current, scriptEpisodeId: "other" })).toBe("");
    expect(
      plannedHandoff(db, {
        ...current,
        videoDesc: {
          continuityState: { version: 1, allowedChanges: [{ field: "timeOfDay", reason: "隔日" }] },
        },
      }),
    ).toBe("");
  });

  it("persists one step, resumes without charging twice, compares adjacent frames and reviews the whole order", async () => {
    const { key, read, step, sample, call } = setup();
    expect(read()).toMatchObject({ state: "ready", count: 2, remaining: 3 });
    expect(call).not.toHaveBeenCalled();
    expect(await step(0)).toMatchObject({ state: "partial", remaining: 2 });
    expect(await step(0)).toEqual(read());
    expect(call).toHaveBeenCalledTimes(1);
    call.mockResolvedValueOnce(response(issue)).mockResolvedValueOnce(response(audience));
    await step(1);
    expect(sample.mock.calls[1]?.[1]?.trackId).toBe("trk_1");
    expect(JSON.stringify(call.mock.calls[1]?.[0]?.messages)).toContain("previous");
    expect(JSON.stringify(call.mock.calls[1]?.[0]?.messages)).not.toContain("storage/");
    const report = await step(2);
    expect(report).toMatchObject({ state: "attention", audience, remaining: 0 });
    expect(report.items[1]).toMatchObject({
      previous: true,
      retake: true,
      position: 2,
      samples: [0],
    });
    expect(retakeFor(report, "trk_2", key)).toEqual({
      key,
      candidateId: "vc_2",
      correction: issue.correction,
    });
    expect(retakeFor(report, "trk_1", key)).toBeUndefined();
    expect(retakeFor(report, "trk_2", "stale")).toBeUndefined();
    expect(await step(2)).toEqual(report);
    expect(call).toHaveBeenCalledTimes(3);
    expect(sample).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(call.mock.calls[2]?.[0]?.messages)).not.toContain("image_url");
  });
  it("refuses missing or unselected material, disabled skills, non-vision models and other projects", async () => {
    const { db, deps, call } = setup();
    expect(() => readComicReview(db, "other", "ep", deps)).toThrow("not_found");
    expect(readComicReview(db, "p", "ep", { ...deps, crew: () => [] }).view.state).toBe("disabled");
    expect(readComicReview(db, "p", "ep", { ...deps, clip: () => null }).view.state).toBe(
      "waiting",
    );
    expect(
      readComicReview(db, "p", "ep", {
        ...deps,
        vision: () => ({ state: "unavailable", reason: "model_not_vision" }),
      }).view.state,
    ).toBe("model");
    db.update(videoTracks).set({ selectedCandidateId: null }).run();
    expect(readComicReview(db, "p", "ep", deps).view.state).toBe("waiting");
    expect(call).not.toHaveBeenCalled();
  });
  it("invalidates a saved review on a script, model or file change and rejects stale in-flight results", async () => {
    const { step, read, db, deps, call } = setup();
    await step(0);
    expect(
      readComicReview(db, "p", "ep", {
        ...deps,
        vision: () => ({ ...vision(), modelName: "replacement" }),
      }).view.items,
    ).toEqual([]);
    expect(
      readComicReview(db, "p", "ep", { ...deps, clip: () => ({ path: "b", stamp: "2" }) }).view
        .items,
    ).toEqual([]);
    call.mockImplementationOnce(async () => {
      db.update(scriptEpisodes).set({ content: "剧情改写" }).run();
      return response(good);
    });
    await expect(step(1)).rejects.toThrow("version_conflict");
    expect(read().items).toEqual([]);
    await expect(step(0)).rejects.toThrow("version_conflict");
    expect(call).toHaveBeenCalledTimes(2);
  });
  it("stops on malformed or aborted responses, prevents concurrent runs and never recommends retaking uncertain evidence", async () => {
    const { step, call, read } = setup();
    call.mockResolvedValueOnce(response({ ...good, status: "issue" }));
    await expect(step(0)).rejects.toThrow("review_response_invalid");
    const ctl = new AbortController();
    call.mockImplementationOnce(async () => {
      ctl.abort();
      return response(good);
    });
    await expect(step(0, ctl.signal)).rejects.toThrow();
    expect(read().items).toEqual([]);
    call.mockResolvedValueOnce(response({ ...good, status: "uncertain", aspect: "uncertain" }));
    const first = step(0);
    await expect(step(0)).rejects.toThrow("review_busy");
    await first;
    expect(read().items[0]?.retake).toBe(false);
    await step(1);
    call
      .mockResolvedValueOnce(response({ ...audience, focus: 99 }))
      .mockResolvedValueOnce(response(audience));
    await expect(step(2)).rejects.toThrow("review_response_invalid");
    expect(read().remaining).toBe(1);
    expect((await step(2)).state).toBe("attention");
  });
  it("respects disabled audience and handoff skills without extra model calls", async () => {
    const { db, deps, sample, call } = setup();
    const config = {
      ...deps,
      crew: (stage: string) =>
        comicCrew(stage).filter(
          (s) => !["comic-audience-review", "comic-shot-handoff"].includes(s.name),
        ),
    };
    const { view } = readComicReview(db, "p", "ep", config);
    expect(view.remaining).toBe(2);
    for (const step of [0, 1])
      await runComicScreening(
        db,
        "p",
        "ep",
        { step, key: view.key, locale: "en" },
        new AbortController().signal,
        config,
      );
    expect(call).toHaveBeenCalledTimes(2);
    expect(sample.mock.calls[1]?.[1]).toBeUndefined();
    expect(readComicReview(db, "p", "ep", config).view.state).toBe("complete");
  });
});
it.skipIf(["ffmpeg", "ffprobe"].some((bin) => spawnSync(bin, ["-version"]).status !== 0))(
  "samples real local cuts and keeps only a bounded report in the workspace",
  async () => {
    const { db, call } = setup();
    const root = mkdtempSync(join(tmpdir(), "comic-screen-"));
    vi.stubEnv("MUVKA_DATA_DIR", root);
    try {
      mkdirSync(join(root, "storage/videos"), { recursive: true });
      for (const i of [1, 2])
        execFileSync("ffmpeg", [
          "-v",
          "error",
          "-y",
          "-f",
          "lavfi",
          "-i",
          "testsrc2=size=720x1280:rate=24:duration=1",
          "-pix_fmt",
          "yuv420p",
          "-c:v",
          "libx264",
          join(root, `storage/videos/vc_${i}.mp4`),
        ]);
      const { view } = readComicReview(db, "p", "ep", { vision });
      expect(view.state).toBe("ready");
      expect(view.previews).toEqual(["storage/videos/vc_1.mp4", "storage/videos/vc_2.mp4"]);
      expect(readComicReview(db, "p", "ep").view.previews).toEqual(view.previews);
      call
        .mockResolvedValueOnce(response(good))
        .mockResolvedValueOnce(response(good))
        .mockResolvedValueOnce(response(audience));
      for (const step of [0, 1, 2])
        await runComicScreening(
          db,
          "p",
          "ep",
          { key: view.key, step, locale: "zh" },
          new AbortController().signal,
          { vision, call },
        );
      const result = readComicReview(db, "p", "ep", { vision });
      expect(result.view.state).toBe("complete");
      expect(result.view.items[1]).toMatchObject({ previous: true, samples: [0, 900] });
      expect(
        JSON.stringify(call.mock.calls[1]?.[0]?.messages).match(/data:image\/jpeg;base64/g),
      ).toHaveLength(3);
      expect(JSON.stringify(result.record)).not.toContain("base64");
    } finally {
      vi.unstubAllEnvs();
      rmSync(root, { recursive: true, force: true });
    }
  },
  30000,
);

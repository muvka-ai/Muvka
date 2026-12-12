import { StoryboardRowInputSchema, storyboardRowInputToWriteRow } from "@muvka/shared";
import { describe, expect, it } from "vitest";
import {
  checkComicBoards,
  checkComicCut,
  checkStorySubmission,
  comicStoryBeats,
} from "./comicStoryContinuity";

const script = "阿青把车票交给小竹。\n小竹用车票过闸。\n小竹登上夜班车。";
const beats = comicStoryBeats(script);
function shot(
  i: number,
  source: number[] = [i],
  dialogue: { line: string; speaker: string }[] = [],
) {
  return {
    id: `s${i}`,
    order: i,
    sceneNo: 1,
    blocking: {},
    videoDesc: {
      dialogue,
      continuityState: { version: 1, storyBeatIds: source.map((n) => beats[n - 1]!.id) },
    },
  };
}
const rows = [shot(1), shot(2), shot(3)];
const ids = rows.map((s) => s.id);
describe("ordered episode sources and the final cut", () => {
  it("accepts a complete cut and diagnoses the first missing, repeated or reversed occurrence", () => {
    expect(checkComicCut(script, rows, ids)).toBeUndefined();
    expect(checkComicCut(script, rows, ["s1", "s3"])).toEqual({
      code: "story_missing_shot",
      shot: 2,
    });
    expect(checkComicCut(script, rows, ["s2", "s1", "s3"])).toEqual({
      code: "story_shot_order",
      shot: 1,
    });
    expect(checkComicCut(script, rows, ["s1", "s2", "s2", "s3"])).toEqual({
      code: "story_repeat_shot",
      shot: 3,
    });
  });
  it("requires coverage even for silent scenes and notices a source rewrite without a count change", () => {
    expect(checkComicBoards(beats, [shot(1), shot(3)])).toMatchObject({
      code: "story_missing_beat",
      beat: 2,
    });
    expect(checkComicBoards(beats, [shot(1), shot(2)])).toMatchObject({
      code: "story_missing_beat",
      beat: 3,
    });
    expect(checkComicBoards(beats, [shot(1), shot(2), shot(3, [1])])).toMatchObject({
      code: "story_shot_order",
    });
    expect(checkComicCut(script.replace("过闸", "换票"), rows, ids)).toMatchObject({
      code: "story_script_changed",
      shot: 2,
    });
    expect(checkComicBoards(beats, [shot(1, [1, 2]), shot(2, [2]), shot(3)])).toBeUndefined();
  });
  it("accepts legacy shots without inventing source IDs, but fails missing or mixed claims on new writes", () => {
    const legacy = { ...shot(2), videoDesc: {} };
    expect(checkComicBoards(beats, [legacy])).toBeUndefined();
    expect(checkComicBoards(beats, [legacy], true)?.code).toBe("story_missing_beat");
    expect(checkComicBoards(beats, [shot(1), legacy, shot(3)])?.code).toBe("story_missing_beat");
    expect(checkStorySubmission(beats, { rows: [legacy] })).toContain("story_missing_beat");
    expect(checkStorySubmission(beats, { rows })).toBeNull();
  });
  it("preserves storyBeatIds in versioned agent rows", () => {
    const row = StoryboardRowInputSchema.parse({
      sceneNo: 1,
      order: 0,
      durationSec: 3,
      visualPrompt: "窗前",
      videoDescription: "开窗",
      shotSize: "medium",
      cameraMovement: "static",
      lighting: "日光",
      cameraPosition: "窗前",
      continuityState: shot(1).videoDesc.continuityState,
    });
    expect(storyboardRowInputToWriteRow(row)).toMatchObject({
      videoDesc: { continuityState: { storyBeatIds: [beats[0]!.id] } },
    });
    const submit = (order: number[]) =>
      checkStorySubmission(beats, {
        storyboardSchemaVersion: 1,
        rows: order.map((n, i) => ({
          ...row,
          order: i,
          visualPrompt: beats[n - 1]!.text,
          videoDescription: beats[n - 1]!.text,
          continuityState: shot(n).videoDesc.continuityState,
        })),
      });
    expect(submit([1, 2, 3])).toBeNull();
    expect(submit([1, 3])).toContain("story_missing_beat");
    expect(submit([1, 2, 1, 3])).toContain("story_shot_order");
    const duplicate = { ...row, order: 0, continuityState: shot(2).videoDesc.continuityState };
    expect(
      checkStorySubmission(beats.slice(0, 2), {
        storyboardSchemaVersion: 1,
        rows: [row, duplicate],
      }),
    ).toContain("story_shot_order");
  });
  it("handles screenplay headings, OS continuation and split lines, rejects changed speaker, missing and repeated words", () => {
    const text =
      "# 示例\n## 剧情梗概\n不要生成梗概内容。\n1-1 车站 夜/内\n人物：阿青 小竹\n△递票。\n阿青：拿好车票。\nOS（小竹，疑惑）：\n是真的吗？";
    const lines = comicStoryBeats(text);
    expect(lines.map((s) => s.speaker)).toEqual([undefined, "阿青", "小竹"]);
    const seq = (parts: string[], name = "小竹") =>
      parts.map((line, i) => ({
        ...shot(i + 1, []),
        videoDesc: { dialogue: [{ speaker: i < 2 ? "阿青" : name, line }] },
      }));
    expect(checkComicBoards(lines, seq(["拿好", "车票", "是真的吗"]))).toBeUndefined();
    for (const broken of [
      seq(["拿好", "车票", "是真的吗"], "阿青"),
      seq(["车票", "拿好", "是真的吗"]),
      seq(["拿好", "车票"]),
      seq(["拿好", "车票", "是真的吗", "是真的吗"]),
    ]) {
      expect(checkComicBoards(lines, broken)?.code).toBe("story_dialogue_conflict");
    }
  });
  it("keeps a prologue and action labels, rejects replaying an identical action under a new shot ID", () => {
    expect(
      comicStoryBeats("小竹跑进车站。\n第一场 站台\n动作：上车。").map((b) => b.speaker),
    ).toEqual([undefined, undefined]);
    const action = {
      ...shot(2),
      videoDesc: { ...shot(2).videoDesc, visual: "站台前过闸", characterAction: "过闸" },
    };
    const replay = { ...action, id: "duplicate", order: 3 };
    expect(checkComicBoards(beats, [shot(1), action, replay, { ...shot(3), order: 4 }])).toEqual({
      code: "story_repeat_shot",
      shot: 3,
      beat: 2,
    });
    expect(checkComicBoards(beats, [shot(1, [])])?.code).toBe("story_missing_beat");
    expect(checkComicBoards(beats.slice(0, 1), [{ ...shot(1), videoDesc: {} }], true)?.code).toBe(
      "story_missing_beat",
    );
  });
  it("rejects a correct line spoken one shot too early, even if the full transcript matches", () => {
    const b = comicStoryBeats("△小竹抬头。\n小竹：走吧。");
    const speak = (n: number) =>
      b.map((beat, i) => ({
        ...shot(i + 1),
        videoDesc: {
          continuityState: { version: 1, storyBeatIds: [beat.id] },
          dialogue: n === i ? [{ speaker: "小竹", line: "走吧" }] : [],
        },
      }));
    expect(checkComicBoards(b, speak(0))?.code).toBe("story_dialogue_conflict");
    expect(checkComicBoards(b, speak(1))).toBeUndefined();
  });
  it("does not mistake a deliberate flashback or a motivated change for a broken cut", () => {
    const a = { ...shot(1), videoDesc: { continuityState: { version: 1, timeOfDay: "夜" } } };
    const b = { ...shot(2), videoDesc: { continuityState: { version: 1, timeOfDay: "日" } } };
    expect(checkComicBoards([], [a, b])?.code).toBe("story_state_jump");
    expect(checkComicBoards([], [a, { ...b, sceneNo: 2 }])).toBeUndefined();
    expect(
      checkComicBoards(
        [],
        [
          a,
          {
            ...b,
            videoDesc: {
              continuityState: {
                ...b.videoDesc.continuityState,
                allowedChanges: [{ field: "timeOfDay", reason: "窗外天亮" }],
              },
            },
          },
        ],
      ),
    ).toBeUndefined();
  });
});

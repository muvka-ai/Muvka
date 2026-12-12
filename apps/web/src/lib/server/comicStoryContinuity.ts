/** Script sources and edit order are independent. A complete set of clips can still tell the wrong story. */
import { createHash } from "node:crypto";
import {
  StoryboardRowInputSchema,
  normalizeStoryboardInput,
  storyboardDialogueLines,
  storyboardRowInputToWriteRow,
} from "@muvka/shared";
import { validateShotContinuitySequence } from "./shotContinuityValidator";

export type StoryProblem =
  | "story_missing_shot"
  | "story_repeat_shot"
  | "story_shot_order"
  | "story_missing_beat"
  | "story_script_changed"
  | "story_dialogue_conflict"
  | "story_state_jump";

export interface StoryIssue {
  code: StoryProblem;
  /** Human-visible position in the episode, starting at one. */
  shot: number;
  beat?: number;
  repairKey?: string;
}

interface Shot {
  id: string;
  sceneNo: number;
  order: number;
  videoDesc: Record<string, unknown>;
  blocking: unknown;
}

const header =
  /^(?:#+\s*)?(?:\d+[-－]\d+\s+.+\s+[^/／\s]+[/／][内外]+|EP\d+-SC\d+\b.*|第[一二三四五六七八九十百零〇\d]+场(?:\s|[：:·]).*)$/iu;
const metadata =
  /^(?:#+\s*|[-—*=]{3,}$|(?:人物|出场人物|角色|地点|场景|时间|镜号|时长|画幅|风格|音效|音乐|转场|说明|标题|剧情梗概|BGM|SFX)\s*[：:])/iu;
const direction = /^(?:镜头\s*\d*|画面|动作|字幕|场面|提示)\s*[：:]/u;
const voice = /^(?:OS|V\.?S\.?|VO|V\.O\.)\s*[（(]([^，,）)]+)[^）)]*[）)]\s*[：:]\s*(.*)$/iu;
const spoken = /^([\p{L}\p{N}·]{1,16})(?:[（(][^）)]*[）)])?\s*[：:]\s*(.+)$/u;

/** Follow the script's presentation order, including flashbacks. Skip the generated synopsis and production metadata. */
export function comicStoryBeats(script: string) {
  const lines = script
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const synopsis = lines.findIndex((line) => /^#+\s*剧情梗概\s*$/u.test(line));
  const start =
    synopsis < 0
      ? 0
      : lines.findIndex((line, i) => i > synopsis && (header.test(line) || /^---+$/.test(line)));
  const result: { id: string; text: string; speaker?: string; line?: string }[] = [];
  function add(text: string, speaker?: string, line?: string) {
    const digest = createHash("sha256").update(text).digest("hex").slice(0, 8);
    result.push({ id: `${String(result.length + 1)}-${digest}`, text, speaker, line });
  }
  for (let i = Math.max(start, 0); i < lines.length; i++) {
    const text = lines[i];
    if (!text) continue;
    if (header.test(text) || metadata.test(text)) continue;
    const offscreen = voice.exec(text);
    const next = lines[i + 1];
    if (
      offscreen &&
      !offscreen[2] &&
      next &&
      !header.test(next) &&
      !metadata.test(next) &&
      !spoken.test(next) &&
      !next.startsWith("△")
    ) {
      add(text + next, offscreen[1]?.trim(), next);
      i++;
      continue;
    }
    const match = offscreen ?? (direction.test(text) ? null : spoken.exec(text));
    if (match?.[2]) {
      add(text, match[1]?.trim(), match[2]);
    } else {
      // A free-form paragraph may contain several separate actions. Keep quoted speech intact.
      const pieces = /[「」“”"『』]/.test(text) ? [text] : text.split(/(?<=[。！？])\s*/u);
      for (const part of pieces) if (part.trim()) add(part.trim());
    }
  }
  return result;
}

type Beat = ReturnType<typeof comicStoryBeats>[number];

function sources(shot: Shot): unknown[] | undefined {
  const state = shot.videoDesc.continuityState as { storyBeatIds?: unknown } | undefined;
  if (state?.storyBeatIds === undefined) return;
  return Array.isArray(state.storyBeatIds) ? state.storyBeatIds : [];
}

function clean(text: string) {
  return text.normalize("NFKC").replace(/[\s，。！？、；：,.!?;:…"“”「」『』]/gu, "");
}

function dialogueIssue(beats: Beat[], shots: readonly Shot[]): StoryIssue | undefined {
  // Test only explicit speaker lines. Free prose and unlabelled narration do not supply a transcript.
  const expected = beats
    .flatMap((b, i) =>
      b.line && b.speaker
        ? [{ speaker: b.speaker, text: clean(b.line), beat: i + 1, id: b.id }]
        : [],
    )
    .filter((b) => b.text);
  if (!expected.length) return;
  // Prose can also contain quoted speech. Only compare fully attributed portions in mixed scripts.
  const mixed = beats.some((b) => !b.speaker && /[「“"『]/.test(b.text));
  const explicit = new Set(expected.map((b) => b.id));
  const actual = shots.flatMap((s, i) => {
    const ids = sources(s);
    if (mixed && !ids?.some((id) => typeof id === "string" && explicit.has(id))) return [];
    return storyboardDialogueLines(s.videoDesc).map((d) => ({
      speaker: d.speaker.trim(),
      text: clean(d.line),
      shot: i + 1,
      ids,
    }));
  });
  if (mixed && !shots.some((s) => sources(s))) return;
  let row = 0;
  let offset = 0;
  for (const part of actual) {
    let text = part.text;
    while (text) {
      const line = expected[row];
      if (
        !line ||
        (part.speaker && part.speaker !== line.speaker) ||
        (part.ids && !part.ids.includes(line.id))
      ) {
        return { code: "story_dialogue_conflict", shot: part.shot, beat: line?.beat };
      }
      const count = Math.min(line.text.length - offset, text.length);
      if (line.text.slice(offset, offset + count) !== text.slice(0, count))
        return { code: "story_dialogue_conflict", shot: part.shot, beat: line.beat };
      text = text.slice(count);
      offset += count;
      if (offset === line.text.length) {
        row++;
        offset = 0;
      }
    }
  }
  if (row < expected.length)
    return {
      code: "story_dialogue_conflict",
      shot: actual.at(-1)?.shot ?? 1,
      beat: expected[row]?.beat,
    };
}

/** Validate a whole set of boards, never a partial edit patch. Legacy rows have no source index. */
export function checkComicBoards(
  beats: Beat[],
  shots: readonly Shot[],
  requireSources = false,
): StoryIssue | undefined {
  if (!shots.length) return;
  const positions = new Map(beats.map((b, i) => [b.id, i]));
  if ((requireSources && beats.length > 0) || shots.some((s) => sources(s) !== undefined)) {
    let cursor = -1;
    for (const [i, shot] of shots.entries()) {
      const ids = sources(shot);
      if (!ids?.length)
        return {
          code: "story_missing_beat",
          shot: i + 1,
          beat: Math.min(cursor + 2, beats.length) || undefined,
        };
      const previous = shots[i - 1];
      if (
        previous &&
        ids.length === 1 &&
        sources(previous)?.at(-1) === ids[0] &&
        shot.videoDesc.characterAction &&
        shot.videoDesc.characterAction === previous.videoDesc.characterAction &&
        shot.videoDesc.visual &&
        shot.videoDesc.visual === previous.videoDesc.visual &&
        !storyboardDialogueLines(shot.videoDesc).length &&
        !storyboardDialogueLines(previous.videoDesc).length
      )
        return { code: "story_repeat_shot", shot: i + 1, beat: cursor + 1 };
      for (const [index, id] of ids.entries()) {
        const pos = typeof id === "string" ? positions.get(id) : undefined;
        if (pos === undefined) return { code: "story_script_changed", shot: i + 1 };
        if (pos > cursor + 1) return { code: "story_missing_beat", shot: i + 1, beat: cursor + 2 };
        if (pos < cursor || (index > 0 && pos === cursor))
          return { code: "story_shot_order", shot: i + 1, beat: pos + 1 };
        cursor = pos;
      }
    }
    if (cursor + 1 !== beats.length)
      return { code: "story_missing_beat", shot: shots.length, beat: cursor + 2 };
  }
  const transcript = dialogueIssue(beats, shots);
  if (transcript) return transcript;
  const state = validateShotContinuitySequence(shots.map((s) => ({ ...s, episode: 1 })));
  const broken = state.issues.find((issue) => issue.severity === "blocked");
  if (broken)
    return {
      code: broken.code === "ambiguous_order" ? "story_shot_order" : "story_state_jump",
      shot: shots.findIndex((s) => s.id === broken.storyboardId) + 1,
    };
}

/** Use the already resolved membership lists in the same order as assembly. */
export function checkComicCut(
  script: string,
  shots: readonly Shot[],
  actual: readonly string[],
): StoryIssue | undefined {
  const seen = new Set<string>();
  for (const [index, id] of actual.entries()) {
    if (seen.has(id)) return { code: "story_repeat_shot", shot: index + 1 };
    seen.add(id);
  }
  const missing = shots.findIndex((s) => !seen.has(s.id));
  if (missing >= 0) return { code: "story_missing_shot", shot: missing + 1 };
  const moved = actual.findIndex((id, i) => shots[i]?.id !== id);
  if (moved >= 0) return { code: "story_shot_order", shot: moved + 1 };
  return checkComicBoards(comicStoryBeats(script), shots);
}

/** The tool sees rows before the host maps versioned inputs to videoDesc. Structural errors
 * still belong to the standard row parser, with its original per-field repair hints. */
export function checkStorySubmission(beats: Beat[], data: Record<string, unknown>): string | null {
  if (!Array.isArray(data.rows) || !data.rows.length) return null;
  const shots: Shot[] = [];
  for (const [i, raw] of data.rows.entries()) {
    if (!raw || typeof raw !== "object") return null;
    let row = raw;
    if (data.storyboardSchemaVersion === 1) {
      const parsed = StoryboardRowInputSchema.safeParse(raw);
      if (!parsed.success) return null;
      row = storyboardRowInputToWriteRow(parsed.data);
    }
    const normalized = normalizeStoryboardInput(row, i);
    shots.push({
      id: row.id ?? `rows[${i}]`,
      sceneNo: normalized.sceneNo,
      order: normalized.order,
      videoDesc: normalized.videoDesc,
      blocking: row.blocking ?? {},
    });
  }
  shots.sort((a, b) => a.sceneNo - b.sceneNo || a.order - b.order);
  const issue = checkComicBoards(beats, shots, true);
  if (!issue) return null;
  const location = shots[issue.shot - 1]?.id ?? issue.shot;
  const beat = issue.beat ? beats[issue.beat - 1]?.id : undefined;
  return `${issue.code} at ${location}${beat ? ` (source ${beat})` : ""}. Recheck storyBeatIds, sceneNo/order, action states and exact dialogue against the ordered script. Repair the full set before saving.`;
}

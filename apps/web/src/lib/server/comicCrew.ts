import { type MuvkaDb, storyboards } from "@muvka/db";
import { readShotContinuityState } from "@muvka/shared";
import { and, desc, eq, lt } from "drizzle-orm";
import { skillSource } from "./skills";

// Keep planning instructions separate from review prompts. The primary skill retains all tools.
const production = [
  "comic-series-memory",
  "comic-shot-handoff",
  "comic-performance",
  "comic-dialogue-sync",
  "comic-edit-rhythm",
];
const techniques: Record<string, readonly string[]> = {
  episode_script: ["comic-series-memory", "comic-performance", "comic-edit-rhythm"],
  shooting_plan: production,
  storyboard_table: production,
  audio_visual_plan: ["comic-performance", "comic-dialogue-sync", "comic-edit-rhythm"],
  storyboard_image: ["comic-shot-handoff", "comic-performance"],
  track_narrative: [
    "comic-shot-handoff",
    "comic-performance",
    "comic-dialogue-sync",
    "comic-edit-rhythm",
  ],
  shot_review: [
    "comic-shot-review",
    "comic-shot-handoff",
    "comic-performance",
    "comic-dialogue-sync",
    "comic-targeted-retake",
  ],
  audience_review: ["comic-audience-review", "comic-edit-rhythm"],
};

export function comicCrew(stage: string) {
  return (techniques[stage] ?? []).flatMap((name) => {
    const skill = skillSource().find(name);
    return skill?.enabled ? [{ name, instructions: skill.instructions }] : [];
  });
}

export function crewText(crew: ReturnType<typeof comicCrew>) {
  return crew.map((s) => `[${s.name}]\n${s.instructions}`).join("\n\n");
}

// Use a planned adjacent action only as context. It must never become a new beat or spoken line.
export function plannedHandoff(db: MuvkaDb, row: typeof storyboards.$inferSelect) {
  if (!row.scriptEpisodeId) return "";
  const state = readShotContinuityState(row.videoDesc.continuityState);
  if (state.status === "available" && state.value.allowedChanges.length) return "";
  const prior = db
    .select({ id: storyboards.id, desc: storyboards.videoDesc })
    .from(storyboards)
    .where(
      and(
        eq(storyboards.projectId, row.projectId),
        eq(storyboards.scriptEpisodeId, row.scriptEpisodeId),
        eq(storyboards.sceneNo, row.sceneNo),
        lt(storyboards.order, row.order),
      ),
    )
    .orderBy(desc(storyboards.order), desc(storyboards.id))
    .limit(1)
    .get();
  if (!prior) return "";
  if (
    state.status === "available" &&
    state.value.predecessorStoryboardId &&
    state.value.predecessorStoryboardId !== prior.id
  )
    return "";
  const action =
    typeof prior.desc.characterAction === "string" ? prior.desc.characterAction.trim() : "";
  return action
    ? `同场前镜计划动作（仅用于接续，不要重演或添加进本镜）：${JSON.stringify(action.slice(0, 300))}\n`
    : "";
}

/** Compare the storyboard with the exact clip memberships used for assembly. A repair may
 * only move whole tracks. Re-read the proposal under the write transaction on user action. */
import { createHash } from "node:crypto";
import { type MuvkaDb, projects, scriptEpisodes, storyboards, videoTracks } from "@muvka/db";
import { newId } from "@muvka/shared";
import { and, asc, eq } from "drizzle-orm";
import { type StoryIssue, checkComicCut } from "./comicStoryContinuity";
import { updateTrack } from "./dataObjects/trackCommands";
import { resolveShotFacts } from "./deliveryTimeline";

type Group = { trackId: string; shots: { id: string }[] };
type Verdict = { issue?: StoryIssue; trackIds?: string[] };
export function inspectComicOrder(
  db: Pick<MuvkaDb, "select">,
  projectId: string,
  episodeId: string,
  groups: Group[],
): Verdict {
  if (!groups.length || groups.some((t) => !t.shots.length)) return {};
  const script = db
    .select({ content: scriptEpisodes.content })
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
  if (!script) return {};
  const boards = db
    .select({
      id: storyboards.id,
      sceneNo: storyboards.sceneNo,
      order: storyboards.order,
      videoDesc: storyboards.videoDesc,
      blocking: storyboards.blocking,
    })
    .from(storyboards)
    .where(and(eq(storyboards.projectId, projectId), eq(storyboards.scriptEpisodeId, episodeId)))
    .orderBy(asc(storyboards.sceneNo), asc(storyboards.order), asc(storyboards.id))
    .all();
  const flatten = (tracks: Group[]) => tracks.flatMap((t) => t.shots.map((s) => s.id));
  const issue = checkComicCut(script.content, boards, flatten(groups));
  if (issue?.code !== "story_shot_order") return { issue };
  const rank = new Map(boards.map((s, i) => [s.id, i]));
  const first = (t: Group) => rank.get(t.shots[0]?.id ?? "") ?? -1;
  const sorted = [...groups].sort((a, b) => first(a) - first(b));
  // Do not propose a shuffle if the source order, transcript or a group itself is wrong.
  if (checkComicCut(script.content, boards, flatten(sorted))) return { issue };
  const trackIds = sorted.map((t) => t.trackId);
  const input = groups.map((t) => [t.trackId, t.shots.map((s) => s.id)]);
  const repairKey = createHash("sha256")
    .update(JSON.stringify([projectId, episodeId, script.content, input, trackIds]))
    .digest("hex");
  return { issue: { ...issue, repairKey }, trackIds };
}

export function restoreComicOrder(
  db: MuvkaDb,
  projectId: string,
  episodeId: string,
  repairKey: string,
) {
  return db.transaction((tx) => {
    const tracks = tx
      .select({ id: videoTracks.id, shot: videoTracks.storyboardId })
      .from(videoTracks)
      .where(and(eq(videoTracks.projectId, projectId), eq(videoTracks.scriptEpisodeId, episodeId)))
      .orderBy(asc(videoTracks.order), asc(videoTracks.id))
      .all();
    const groups = tracks.map((t) => {
      const facts = resolveShotFacts(tx, projectId, episodeId, t.id, t.shot);
      return { trackId: t.id, shots: facts.ok ? facts.value : [] };
    });
    const proposal = inspectComicOrder(tx, projectId, episodeId, groups);
    if (!proposal.trackIds || proposal.issue?.repairKey !== repairKey) return false;
    const context = { projectId, actor: "user", source: "api", operationId: newId("op") } as const;
    for (const [order, id] of proposal.trackIds.entries()) {
      const result = updateTrack(tx, context, id, { order });
      if (!result.ok) throw new Error(result.code);
    }
    return true;
  });
}

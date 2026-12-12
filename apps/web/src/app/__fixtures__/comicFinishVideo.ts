/** Local generator stand-in for the browser flow. Use real project snapshots, media hashes and selection evidence. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createDb, projects, videoCandidates, videoTracks } from "@muvka/db";
import { eq } from "drizzle-orm";
import { compileContinuityMaterials } from "../../lib/server/continuityMaterialCompiler";
import {
  createOrReuseDeliveryGateRun,
  recordDeliveryGateResult,
  setDeliveryGateRunStatus,
} from "../../lib/server/dataObjects/deliveryGateCommands";
import { freezeTrackGenerationSnapshot } from "../../lib/server/dataObjects/generationStateTransitions";
import { materializeMediaVersion } from "../../lib/server/dataObjects/mediaVersionCommands";
import {
  CONTINUITY_SELECTION_POLICY_VERSION,
  mediaCandidateBodyHash,
  mediaCandidateEvidenceFingerprint,
  readMediaCandidateSnapshotHash,
  recordMediaCandidate,
} from "../../lib/server/mediaCandidates";
import { encodeTtsLineFingerprint } from "../../lib/server/shotDialogueTimeline";

/** A short test tone in place of paid speech, with a real timed line and selected mix. */
export function seedComicDialogue(
  projectId: string,
  shot: string,
  text: string,
  speaker = "小舟",
  seconds = 1,
) {
  const root = process.env.MUVKA_HOME_E2E_DATA_DIR;
  if (!root || root !== process.env.MUVKA_DATA_DIR) throw new Error("Isolated data root required");
  const db = createDb(join(root, "muvka.sqlite"));
  try {
    const taskId = `voice_${shot}`;
    const filePath = `storage/audio/${taskId}.wav`;
    mkdirSync(dirname(join(root, filePath)), { recursive: true });
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      `sine=frequency=440:duration=${seconds}`,
      join(root, filePath),
    ]);
    const target = {
      projectId,
      targetKind: "storyboard",
      targetId: shot,
      mediaKind: "audio",
      state: "succeeded",
      filePath,
    } as const;
    recordMediaCandidate(db, {
      ...target,
      inputFingerprint: encodeTtsLineFingerprint({
        taskId,
        lineId: "l0",
        speaker,
        text,
        voiceProfileId: "vp",
        anchorSha256: "sha",
        anchorTranscript: "t",
        model: "tone",
        startMs: 0,
        endMs: seconds * 1000,
      }),
    });
    recordMediaCandidate(db, { ...target, inputFingerprint: `tts-premix:${taskId}`, select: true });
  } finally {
    db.$client.close();
  }
}

export function seedComicClip(projectId: string, trackId: string, color?: "red" | "lime" | "blue") {
  const root = process.env.MUVKA_HOME_E2E_DATA_DIR;
  if (!root || root !== process.env.MUVKA_DATA_DIR) throw new Error("Isolated data root required");
  const db = createDb(join(root, "muvka.sqlite"));
  try {
    const candidateId = `take_${trackId}`;
    const filePath = `storage/videos/${candidateId}.mp4`;
    mkdirSync(dirname(join(root, filePath)), { recursive: true });
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      color
        ? `color=c=${color}:size=720x1280:rate=24:duration=3`
        : "testsrc2=size=720x1280:rate=24:duration=3",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      join(root, filePath),
    ]);
    const image = db
      .select({ path: videoTracks.storyboardImagePath, user: projects.userId })
      .from(videoTracks)
      .innerJoin(projects, eq(projects.id, videoTracks.projectId))
      .where(eq(videoTracks.id, trackId))
      .get();
    if (image?.path) {
      const bytes = readFileSync(join(root, image.path));
      materializeMediaVersion(db, {
        ownerUserId: image.user,
        dataRef: image.path,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        byteLength: bytes.byteLength,
        mediaKind: "image",
        mediaType: "image/png",
      });
    }
    const materials = compileContinuityMaterials(db, {
      projectId,
      target: { kind: "video_track", id: trackId },
    });
    if (!materials.ok) throw new Error(`${materials.message} ${JSON.stringify(materials.details)}`);
    const generationSnapshotRef = freezeTrackGenerationSnapshot({
      snapshotId: `snp_${trackId}`,
      mode: "reference",
      planId: materials.value.manifest.manifestId,
      planRevision: 0,
      groupId: trackId,
      profileId: "test-video",
      profileVersion: 1,
      adapter: "video@test",
      workflowHash: "workflow:video:v1",
      track: {
        prompt: "镜头推近",
        durationSec: 3,
        model: "test-video",
        resolution: null,
        aspectRatio: null,
        generateAudio: false,
        references: materials.value.manifest.materials
          .filter((m) => m.modality !== "text")
          .map((m) => ({
            materialId: m.materialId,
            contentHash: m.contentHash ?? "",
            semanticRole: m.semanticRole,
            order: m.order,
            providerRole:
              m.semanticRole === "first_frame" || m.semanticRole === "last_frame"
                ? m.semanticRole
                : "reference_image",
          })),
      },
    });
    const bodyHash = mediaCandidateBodyHash({ filePath });
    const { snapshotHash } = readMediaCandidateSnapshotHash({
      generationSnapshotRef,
      inputFingerprint: null,
    });
    if (!bodyHash || !snapshotHash) throw new Error("Fixture has no source identity");
    db.insert(videoCandidates)
      .values({
        id: candidateId,
        projectId,
        trackId,
        state: "succeeded",
        durationSec: 3,
        filePath,
        generationSnapshotRef,
        createdAt: Date.now(),
      })
      .run();
    const ctx = {
      projectId,
      actor: "system" as const,
      source: "task" as const,
      operationId: candidateId,
    };
    const run = createOrReuseDeliveryGateRun(db, ctx, {
      candidateKind: "video_candidate",
      candidateId,
      policyVersion: CONTINUITY_SELECTION_POLICY_VERSION,
      sourceFingerprint: mediaCandidateEvidenceFingerprint({ bodyHash, snapshotHash }),
    });
    if (!run.ok) throw new Error(run.message);
    recordDeliveryGateResult(db, ctx, run.value.id, {
      checkSource: "spec",
      checkId: "fixture-source",
      ruleSource: "test",
      status: "pass",
    });
    setDeliveryGateRunStatus(db, ctx, run.value.id, "pass");
    db.update(videoTracks)
      .set({ selectedCandidateId: candidateId, state: "succeeded", generationSnapshotRef })
      .where(eq(videoTracks.id, trackId))
      .run();
  } finally {
    db.$client.close();
  }
}

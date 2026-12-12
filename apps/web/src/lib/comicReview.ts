import { z } from "zod";

export const shotFinding = z
  .object({
    status: z.enum(["ok", "uncertain", "issue"]),
    aspect: z.enum([
      "clear",
      "identity",
      "artifact",
      "handoff",
      "performance",
      "mouth",
      "dialogue",
      "pacing",
      "story",
      "uncertain",
    ]),
    observation: z.string().trim().min(1).max(450),
    correction: z.string().trim().max(350),
  })
  .strict()
  .refine((row) =>
    row.status === "ok"
      ? row.aspect === "clear"
      : row.status === "uncertain"
        ? row.aspect === "uncertain"
        : row.aspect !== "clear" && row.aspect !== "uncertain",
  );
export const audienceFinding = z
  .object({
    status: z.enum(["ok", "uncertain", "issue"]),
    summary: z.string().trim().min(1).max(650),
    focus: z.number().int().nonnegative(),
  })
  .strict();
export type ComicShotFinding = z.infer<typeof shotFinding>;
export type AudienceFinding = z.infer<typeof audienceFinding>;
export type ComicReviewRow = ComicShotFinding & {
  trackId: string;
  candidateId: string;
  position: number;
  samples: number[];
  previous: boolean;
  retake: boolean;
};
export interface ComicReviewView {
  key: string;
  state: "disabled" | "model" | "waiting" | "ready" | "partial" | "attention" | "complete";
  model: string | null;
  count: number;
  remaining: number;
  items: ComicReviewRow[];
  previews?: string[];
  audience?: AudienceFinding;
  handoff: boolean;
}
export const retakeAspects = ["identity", "artifact", "handoff", "mouth", "performance"] as const;
export function canReshoot(row: ComicShotFinding) {
  return (
    row.status === "issue" &&
    row.correction.length > 0 &&
    retakeAspects.some((v) => v === row.aspect)
  );
}

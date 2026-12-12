import { api } from "@/lib/api";
import type { ComicReviewView } from "@/lib/comicReview";

export function reviewUrl(projectId: string, episodeId: string) {
  return `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/comic-review`;
}
export function readReview(projectId: string, episodeId: string, signal?: AbortSignal) {
  return api<ComicReviewView>(reviewUrl(projectId, episodeId), { signal, cache: "no-store" });
}

/** A confirmed run has a fixed upper bound. Resumed steps are served from the saved report. */
export async function screenComicEpisode(options: {
  projectId: string;
  episodeId: string;
  locale: string;
  signal: AbortSignal;
  approve: (model: string, count: number) => Promise<boolean>;
  report: (view: ComicReviewView) => void;
}) {
  const { projectId, episodeId, signal, locale, report } = options;
  signal.throwIfAborted();
  let view = await readReview(projectId, episodeId, signal);
  report(view);
  if (view.state === "complete" || view.state === "attention") return view;
  if (!view.model || !["ready", "partial"].includes(view.state))
    throw new Error("review_unavailable");
  const { key, remaining } = view;
  if (!(await options.approve(view.model, remaining))) return null;
  for (let i = 0; i < remaining; i++) {
    signal.throwIfAborted();
    const next = await api<ComicReviewView>(reviewUrl(projectId, episodeId), {
      signal,
      json: { key, locale, step: view.items.length, confirmed: true },
    });
    if (next.key !== key || next.remaining >= view.remaining) throw new Error("version_conflict");
    report(next);
    if (next.state === "complete" || next.state === "attention") return next;
    view = next;
  }
  throw new Error("review_unavailable");
}

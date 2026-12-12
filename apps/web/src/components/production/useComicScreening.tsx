"use client";

import { useConfirm } from "@/components/ConfirmDialog";
import { resolveMediaSrc } from "@/components/MediaPreview";
import { useModalDialog } from "@/components/useModalDialog";
import { api } from "@/lib/api";
import { readReview, screenComicEpisode } from "@/lib/client/comicScreening";
import { continuityConfirmationText } from "@/lib/client/continuityConfirm";
import { productionTrackHref } from "@/lib/client/deliveryAssembly";
import { diagnosticReasonText } from "@/lib/client/diagnosticCodeText";
import type { TaskSubmissionResponse } from "@/lib/client/taskSubmission";
import type { ComicReviewRow, ComicReviewView } from "@/lib/comicReview";
import { interpolateMessage as fmt } from "@/lib/i18n/interpolate";
import { useI18n } from "@/lib/i18n/provider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Columns2, ScanEye, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const key = (project: string, episode: string) => ["comic-review", project, episode];
function seekCut(video: HTMLVideoElement, previous: boolean) {
  video.pause();
  if (Number.isFinite(video.duration))
    video.currentTime = previous ? Math.max(0, video.duration - 0.1) : 0;
}

function CutComparison({
  projectId,
  clips,
  index,
  onClose,
}: {
  projectId: string;
  clips: string[];
  index: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [position, setPosition] = useState(index);
  const ref = useModalDialog(true, onClose);
  const track = (n: number) => fmt(t.screenTrack, { n });
  return (
    <dialog ref={ref} className="screening-compare" aria-label={t.screenCompare}>
      <header>
        <strong>{t.screenCompare}</strong>
        <button type="button" className="btn-ghost" aria-label={t.close} onClick={onClose}>
          <X size={18} aria-hidden />
        </button>
      </header>
      <div className="screening-pair">
        {clips.slice(position - 1, position + 1).map((path, i) => {
          const title = `${i === 0 ? t.screenTail : t.screenHead} · ${track(position + i)}`;
          return (
            <figure key={title}>
              <video
                muted
                playsInline
                controls
                preload="auto"
                aria-label={title}
                src={resolveMediaSrc(projectId, path) ?? undefined}
                onLoadedMetadata={(e) => seekCut(e.currentTarget, i === 0)}
              />
              <figcaption>{title}</figcaption>
            </figure>
          );
        })}
      </div>
      <footer>
        <select
          className="field"
          value={position}
          aria-label={t.screenCompare}
          onChange={(e) => setPosition(Number(e.target.value))}
        >
          {clips.slice(1).map((path, i) => (
            <option key={`${track(i + 2)}-${path}`} value={i + 1}>
              {track(i + 1)} → {track(i + 2)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() =>
            ref.current?.querySelectorAll("video").forEach((video, i) => seekCut(video, i === 0))
          }
        >
          {t.screenSeek}
        </button>
      </footer>
    </dialog>
  );
}

export function useComicScreening({
  projectId,
  id,
  busy,
  film,
  model,
}: {
  projectId: string;
  id: string;
  busy: boolean;
  film: boolean;
  model: () => string | null;
}) {
  const { t, locale } = useI18n();
  const client = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState<ComicReviewView>();
  const [comparison, setComparison] = useState<{ scope: string; index: number }>();
  const [notice, setNotice] = useState<{ scope: string; text: string }>();
  const [submitted, setSubmitted] = useState<{ scope: string; ids: string[] }>();
  const controller = useRef<AbortController | null>(null);
  const query = useQuery({
    queryKey: key(projectId, id),
    enabled: !!id && !busy && !pending,
    retry: false,
    queryFn: ({ signal }) => readReview(projectId, id, signal),
  });
  const view = id ? query.data : undefined;
  const scope = view?.key ?? id;
  const message = notice?.scope === scope ? notice.text : "";
  const setMessage = (text: string) => setNotice({ scope, text });
  const queued = submitted?.scope === scope ? submitted.ids : [];
  useEffect(() => () => controller.current?.abort(), []);

  const inspect = async (episode: string, signal: AbortSignal) => {
    setMessage("");
    try {
      const result = await screenComicEpisode({
        projectId,
        episodeId: episode,
        signal,
        locale,
        approve: (name, count) =>
          confirm({ title: t.screenTitle, message: fmt(t.screenConfirm, { model: name, count }) }),
        report: (report) => {
          setProgress(report);
          client.setQueryData(key(projectId, episode), report);
        },
      });
      if (!result) return null;
      if (result.state !== "complete") throw new Error("screenManual");
      return result.key;
    } catch (e) {
      if (signal.aborted) throw e;
      if (e instanceof Error && e.message === "screenManual") throw e;
      if (e instanceof Error && e.message === "review_billing_unavailable")
        throw new Error("screenBilling");
      throw new Error(
        e instanceof Error && e.message === "version_conflict" ? "screenChanged" : "screenFailed",
      );
    } finally {
      setProgress(undefined);
    }
  };
  const manual = async () => {
    if (!id || busy || pending || controller.current) return;
    const ctl = new AbortController();
    controller.current = ctl;
    setPending(true);
    try {
      await inspect(id, ctl.signal);
    } catch (e) {
      if (!ctl.signal.aborted && e instanceof Error && e.message !== "screenManual")
        setMessage(
          e.message === "screenChanged" || e.message === "screenBilling"
            ? t[e.message]
            : t.screenFailed,
        );
    } finally {
      controller.current = null;
      setPending(false);
    }
  };
  const retake = async (row: ComicReviewRow) => {
    if (!view || pending || busy || !id || !row.retake || queued.includes(row.trackId)) return;
    setPending(true);
    setMessage("");
    try {
      const selected = model();
      if (
        !(await confirm({
          title: t.screenRetake,
          message: `${fmt(t.screenCost, { model: selected || t.batchDefaultModel, n: row.position })}\n\n${row.correction}`,
        }))
      )
        return;
      const send = (confirmed: boolean) =>
        api<TaskSubmissionResponse>(`/api/projects/${projectId}/tracks/generate`, {
          json: {
            trackIds: [row.trackId],
            model: selected,
            confirmed,
            comicRetake: { episodeId: id, key: view.key, confirmed: true },
          },
        });
      let response = await send(false);
      if (response.failures?.some((f) => f.code === "continuity_confirmation_required")) {
        const details = continuityConfirmationText(response.failures, {
          message: t.continuityConfirmBody,
          confirmLabel: t.continuityConfirmGenerate,
          dictionary: t,
        });
        if (!(await confirm({ title: t.continuityConfirmGenerate, message: details.message })))
          return;
        response = await send(true);
      }
      if (response.failures?.length || !response.taskIds?.length)
        throw new Error(response.failures?.[0]?.code || "operation_failed");
      setSubmitted({ scope, ids: [...queued, row.trackId] });
      void client.invalidateQueries({ predicate: (q) => q.queryKey.includes(projectId) });
    } catch (e) {
      setMessage(
        e instanceof Error && e.message === "version_conflict"
          ? t.screenChanged
          : e instanceof Error
            ? diagnosticReasonText(e.message, t, { locale })
            : t.operationFailed,
      );
      void query.refetch();
    } finally {
      setPending(false);
    }
  };

  const active = progress ?? view;
  const unavailable = view?.state === "disabled" || view?.state === "model";
  const report = active?.items ?? [];
  const flags = report.filter((r) => r.status !== "ok");
  const renderRow = (r: ComicReviewRow) => (
    <li key={r.trackId} className="screening-row" data-status={r.status}>
      <header>
        <b>{fmt(t.screenTrack, { n: r.position })}</b>
        <span>
          {r.status === "ok"
            ? t.screenMatched
            : r.status === "uncertain"
              ? t.screenUnsure
              : t.screenFlag}
        </span>
      </header>
      <p>{r.observation}</p>
      {r.correction && <p>{r.correction}</p>}
      <small>
        {t.screenSample} {r.samples.map((n) => n / 1000).join(" · ")}
        {r.previous ? ` · ${t.screenCut}` : ""}
      </small>
      <footer>
        <Link href={productionTrackHref(projectId, id, r.trackId)}>{t.screenOpen} ↗</Link>
        {view?.previews && r.position > 1 && r.status !== "ok" && (
          <button
            type="button"
            className="btn-ghost"
            disabled={busy || pending}
            onClick={() => setComparison({ scope, index: r.position - 1 })}
          >
            {t.screenCompare}
          </button>
        )}
        {queued.includes(r.trackId) ? (
          <span>{t.screenQueued}</span>
        ) : (
          r.retake &&
          view?.state === "attention" && (
            <button
              type="button"
              disabled={busy || pending}
              className="btn btn-outline"
              onClick={() => void retake(r)}
            >
              {t.screenRetake}
            </button>
          )
        )}
      </footer>
    </li>
  );
  const panel = (
    <section className="comic-screening" aria-label={t.screenTitle}>
      <header>
        <strong>
          <ScanEye size={16} aria-hidden />
          {t.screenTitle}
        </strong>
        {!film && (!unavailable || enabled) && (
          <label>
            <input
              type="checkbox"
              checked={enabled}
              disabled={busy || pending}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            {t.screenSwitch}
          </label>
        )}
      </header>
      <p>
        {view?.state === "disabled"
          ? t.screenDisabled
          : view?.state === "model"
            ? t.screenNoModel
            : t.screenHint}
      </p>
      {id && query.isError && (
        <button type="button" className="btn-ghost" onClick={() => void query.refetch()}>
          {t.retry}
        </button>
      )}
      {view?.state === "waiting" && !busy && <small>{t.screenWaiting}</small>}
      {view?.previews && !busy && !pending && !flags.some((r) => r.position > 1) && (
        <button
          type="button"
          className="btn-ghost screening-compare-open"
          onClick={() => setComparison({ scope, index: 1 })}
        >
          <Columns2 size={15} aria-hidden />
          {t.screenCompare}
        </button>
      )}
      {active && !unavailable && active.count > 0 && active.state !== "waiting" && (
        <div className="screening-controls">
          <span aria-live="polite">
            {progress && report.length === active.count
              ? t.screenSummary
              : fmt(t.screenProgress, { done: report.length, count: active.count })}
          </span>
          {controller.current && pending ? (
            <button type="button" className="btn-ghost" onClick={() => controller.current?.abort()}>
              {t.production_control_pause}
            </button>
          ) : (
            !busy &&
            !!active.remaining && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={pending}
                onClick={() => void manual()}
              >
                {report.length ? t.screenResume : t.screenStart}
              </button>
            )
          )}
        </div>
      )}
      {(active?.state === "complete" || active?.state === "attention") && (
        <p className="screening-verdict" data-ok={active.state === "complete"}>
          {active.state === "complete" ? t.screenComplete : t.screenAttention}
        </p>
      )}
      {active?.audience && (
        <div className="screening-summary">
          <strong>{t.screenAudience}</strong>
          <p>{active.audience.summary}</p>
          {!!active.audience.focus && report[active.audience.focus - 1] && (
            <a
              href={productionTrackHref(
                projectId,
                id,
                report[active.audience.focus - 1]?.trackId ?? "",
              )}
            >
              {fmt(t.screenTrack, { n: active.audience.focus })} ↗
            </a>
          )}
        </div>
      )}
      {message && <p role="alert">{message}</p>}
      {!!flags.length && <ol>{flags.map(renderRow)}</ol>}
      {report.length > flags.length && (
        <details>
          <summary>
            {t.screenMatched} · {report.length - flags.length}
          </summary>
          <ol>{report.filter((r) => r.status === "ok").map(renderRow)}</ol>
        </details>
      )}
      {view?.previews && comparison?.scope === scope && (
        <CutComparison
          projectId={projectId}
          clips={view.previews}
          index={comparison.index}
          onClose={() => setComparison(undefined)}
        />
      )}
      {dialog}
    </section>
  );
  return { panel, pending, inspect: enabled ? inspect : undefined };
}

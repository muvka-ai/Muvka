"use client";

import { useConfirm } from "@/components/ConfirmDialog";
import { EpisodeSelect, type EpisodeSelectOption } from "@/components/EpisodeSelect";
import { resolveMediaSrc } from "@/components/MediaPreview";
import { api } from "@/lib/api";
import {
  type FinishStep,
  finishComicEpisode,
  finishSteps,
  finishedFilm,
} from "@/lib/client/comicFinish";
import { useEpisodeReadiness } from "@/lib/client/deliveryAssembly";
import { diagnosticReasonText } from "@/lib/client/diagnosticCodeText";
import { interpolateMessage } from "@/lib/i18n/interpolate";
import { useI18n } from "@/lib/i18n/provider";
import { storyboardDialogueLines } from "@muvka/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Check,
  Clapperboard,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  Plus,
  Subtitles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useComicScreening } from "./useComicScreening";
import { useStoryboardBatch } from "./useStoryboardBatch";
import "./comicFinish.css";

const tabs: Record<FinishStep, string> = {
  script: "",
  assetList: "asset_list",
  shootingPlan: "shooting_plan",
  productionMaterialImages: "material_images",
  storyboardTable: "storyboard_table",
  audio: "audio",
  videoTracks: "video_tracks",
  delivery: "video_tracks",
};
interface Shot {
  id: string;
  videoDesc: unknown;
  imagePath: string | null;
  audioPath: string | null;
  dialogueAudioStale: boolean;
}
type Progress = { stage: FinishStep; done?: number; total?: number };

export function ComicFinish({
  projectId,
  requested,
  aspect,
  models,
}: {
  projectId: string;
  requested: string | null;
  aspect: string;
  models: () => { imageModel: string | null; videoModel: string | null };
}) {
  const { t, locale } = useI18n();
  const client = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const quote = useStoryboardBatch(projectId, confirm);
  const controller = useRef<AbortController | null>(null);
  const [running, setRunning] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [progress, setProgress] = useState<Progress>();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [newScript, setNewScript] = useState(false);
  const [broken, setBroken] = useState(false);
  const root = `/p/${projectId}`;
  const base = `/api/projects/${projectId}`;
  const episodes = useQuery({
    queryKey: ["episodes", projectId],
    queryFn: () => api<{ episodes: EpisodeSelectOption[] }>(`${base}/episodes`),
  });
  const rows = episodes.data?.episodes ?? [];
  const selected = requested ? rows.find((row) => row.id === requested) : rows[0];
  const creating = newScript || (!requested && !rows.length);
  const id = creating ? "" : (selected?.id ?? "");
  const validAspect = aspect === "9:16" || aspect === "16:9";
  const readiness = useEpisodeReadiness({
    projectId,
    episodeId: id,
    aspect,
    locale,
    draft: false,
    enabled: !!id && validAspect,
  });
  const shots = useQuery({
    queryKey: ["finish-shots", projectId, id],
    queryFn: () =>
      api<{ storyboards: Shot[] }>(
        `${base}/storyboards?scriptEpisodeId=${encodeURIComponent(id)}&view=summary`,
      ),
    enabled: !!id,
  });
  const boards = id ? (shots.data?.storyboards ?? []) : [];
  const spoken = boards.filter((shot) => storyboardDialogueLines(shot.videoDesc).length);
  const timeline = !running && !readiness.isError && id ? finishedFilm(readiness.data) : undefined;
  const film = resolveMediaSrc(projectId, timeline?.outputPath);
  const screening = useComicScreening({
    projectId,
    id,
    busy: running || repairing,
    film: !!film,
    model: () => models().videoModel,
  });
  const subtitles = resolveMediaSrc(projectId, timeline?.srtPath);
  const [captions, setCaptions] = useState<{ source: string; url: string }>();
  useEffect(() => {
    if (!subtitles) return;
    // Delivery writes SRT sidecars. Browser text tracks require WebVTT timestamps.
    const abort = new AbortController();
    let url: string | undefined;
    void fetch(subtitles, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const srt = await response.text();
        if (abort.signal.aborted || !srt.trim()) return;
        const cues = srt.replace(
          /^(\d+:\d\d:\d\d),(\d{3}) --> (\d+:\d\d:\d\d),(\d{3})/gm,
          "$1.$2 --> $3.$4",
        );
        url = URL.createObjectURL(new Blob([`WEBVTT\n\n${cues}`], { type: "text/vtt" }));
        setCaptions({ source: subtitles, url });
      })
      .catch(() => {
        // An unavailable sidecar should not prevent MP4 playback or its separate download.
      });
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [subtitles]);
  const manual = (step?: FinishStep) => {
    if (step === "script") return `${root}/script`;
    if (step === "delivery") return `${root}/delivery`;
    const query = new URLSearchParams();
    if (id) query.set("scriptEpisodeId", id);
    if (step) query.set("tab", tabs[step]);
    return `${root}/production?${query}`;
  };
  const change = (episodeId: string, creating = false) => {
    setNewScript(creating);
    setError("");
    setProgress(undefined);
    setBroken(false);
    const query = episodeId ? `?${new URLSearchParams({ scriptEpisodeId: episodeId })}` : "";
    window.history.replaceState(null, "", `${root}/production/finish${query}`);
  };
  useEffect(() => () => controller.current?.abort(), []);
  const refresh = () =>
    client.invalidateQueries({ predicate: (query) => query.queryKey.includes(projectId) });
  const run = async () => {
    if (controller.current || !validAspect || (creating ? !content.trim() : !id)) return;
    const abort = new AbortController();
    controller.current = abort;
    const signal = abort.signal;
    setRunning(true);
    setError("");
    setBroken(false);
    setProgress({ stage: "script" });
    const start = async () => {
      signal.throwIfAborted();
      let episodeId = id;
      if (creating) {
        const { episode } = await api<{ episode: EpisodeSelectOption }>(`${base}/episodes`, {
          json: { name: name.trim(), content: content.trim() },
          signal,
        });
        signal.throwIfAborted();
        client.setQueryData<{ episodes: EpisodeSelectOption[] }>(
          ["episodes", projectId],
          (data) => ({
            episodes: [...(data?.episodes ?? []).filter((row) => row.id !== episode.id), episode],
          }),
        );
        episodeId = episode.id;
        change(episodeId);
        setName("");
        setContent("");
      }
      const settings = models();
      return finishComicEpisode({
        projectId,
        episodeId,
        screen: screening.inspect,
        aspect,
        locale,
        ...settings,
        signal,
        progress: (stage, done, total) => {
          if (signal.aborted) return;
          setProgress({ stage, done, total });
          if (stage === "audio" || stage === "videoTracks") {
            void client.invalidateQueries({ queryKey: ["finish-shots", projectId, episodeId] });
          }
        },
        approve: async (kind, ids) => {
          signal.throwIfAborted();
          if (kind === "image" || kind === "tts") {
            return quote(kind, ids, kind === "image" ? settings.imageModel : null, false);
          }
          const batch = interpolateMessage(t.finishBatch, {
            action: kind === "video" ? t.generateVideo : t.generateImage,
            count: ids.length,
            model:
              (kind === "video" ? settings.videoModel : settings.imageModel) || t.batchDefaultModel,
          });
          return confirm({
            title: t.batchGenerationTitle,
            message: kind === "video" ? `${batch} ${t.finishKeyframes}` : batch,
          });
        },
      });
    };
    try {
      const result = navigator.locks
        ? await navigator.locks.request(
            `muvka:finish:${projectId}`,
            { ifAvailable: true },
            async (lock) => {
              if (!lock) throw new Error("finishActive");
              return start();
            },
          )
        : await start();
      if (!result) setError("finishPaused");
    } catch (e) {
      setError(
        signal.aborted ? "finishPaused" : e instanceof Error ? e.message : t.operationFailed,
      );
    } finally {
      controller.current = null;
      setRunning(false);
      void refresh();
    }
  };

  if (episodes.isLoading) return <output>{t.loading}</output>;
  if (episodes.isError || (!creating && !selected))
    return (
      <div className="panel p-4 space-y-3">
        <p role="alert">{episodes.isError ? t.errNetwork : t.finishFrom}</p>
        <button
          type="button"
          className="btn"
          onClick={() => (episodes.isError ? void episodes.refetch() : change(""))}
        >
          {episodes.isError ? t.retry : t.selectEpisode}
        </button>
      </div>
    );
  const story = !running && id && !readiness.isError ? readiness.data?.storyIssue : undefined;
  const restoreOrder = async () => {
    if (repairing || !story?.repairKey || !id) return;
    setRepairing(true);
    setError("");
    try {
      await api(`${base}/tracks`, {
        method: "PATCH",
        json: { scriptEpisodeId: id, repairKey: story.repairKey },
      });
      setProgress(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "operation_failed");
    } finally {
      await refresh();
      setRepairing(false);
    }
  };
  const message = story
    ? [
        interpolateMessage(t.storyShotPosition, { shot: story.shot }),
        story.beat ? interpolateMessage(t.storyBeatPosition, { beat: story.beat }) : "",
        diagnosticReasonText(story.code, t, { locale }),
        error && error !== story.code ? diagnosticReasonText(error, t, { locale }) : "",
      ]
        .filter(Boolean)
        .join(" ")
    : error === "screenChanged" ||
        error === "screenBilling" ||
        error === "screenFailed" ||
        error === "screenManual" ||
        error === "finishReview" ||
        error === "finishPaused" ||
        error === "finishActive" ||
        error === "finishUnavailable"
      ? t[error]
      : error
        ? diagnosticReasonText(error, t, { locale })
        : "";
  const stage = story
    ? ["story_missing_shot", "story_repeat_shot", "story_shot_order"].includes(story.code)
      ? "videoTracks"
      : "storyboardTable"
    : progress?.stage;
  const current = stage ? finishSteps.indexOf(stage) : -1;
  const preview = boards.filter((shot) => shot.imagePath).slice(0, 6);
  const failed = !!story || (error && error !== "finishPaused");
  return (
    <div className="finish-studio" data-testid="comic-finish">
      <header className="finish-head">
        <div>
          <h1>{t.finishTitle}</h1>
          <p>{t.finishIntro}</p>
        </div>
        <Link className="btn btn-outline" href={manual()}>
          {t.finishManual}
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      </header>
      <div className="finish-layout">
        <section className="finish-console panel" aria-label={t.finishStages}>
          {rows.length > 0 && (
            <div className="finish-source">
              {!creating && (
                <EpisodeSelect
                  episodes={rows}
                  value={id}
                  ariaLabel={t.selectEpisode}
                  disabled={running || repairing || screening.pending}
                  onChange={(next) => change(next)}
                />
              )}
              <button
                type="button"
                disabled={running || repairing || screening.pending}
                className="btn-ghost"
                onClick={() => change(selected?.id ?? "", !creating)}
              >
                {!creating && <Plus size={14} aria-hidden />}
                {creating ? t.finishFrom : t.finishNew}
              </button>
            </div>
          )}
          {creating && (
            <div className="finish-script">
              <input
                className="input"
                aria-label={t.finishName}
                placeholder={t.finishName}
                value={name}
                disabled={running}
                onChange={(e) => setName(e.target.value)}
              />
              <label htmlFor="finish-script">{t.finishPaste}</label>
              <textarea
                id="finish-script"
                className="textarea"
                rows={5}
                placeholder={t.finishHint}
                value={content}
                disabled={running}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
          )}
          <div className="finish-actions">
            {running ? (
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => controller.current?.abort()}
              >
                <Pause size={16} aria-hidden />
                {t.production_control_pause}
              </button>
            ) : story?.repairKey ? (
              <button
                className="btn"
                type="button"
                disabled={repairing || screening.pending}
                onClick={() => void restoreOrder()}
              >
                {repairing && <Loader2 size={16} aria-hidden />}
                {t.finishRestoreOrder}
              </button>
            ) : film && !broken ? (
              <a className="btn" href={film} download={`EP${selected?.episode}.mp4`}>
                <Download size={16} aria-hidden />
                {t.finishVideo}
              </a>
            ) : (
              <button
                className="btn"
                type="button"
                disabled={
                  repairing ||
                  screening.pending ||
                  !validAspect ||
                  (creating ? !content.trim() : !id || readiness.isLoading)
                }
                onClick={() => void run()}
              >
                <Play size={16} aria-hidden />
                {creating ? t.finishSaveStart : progress ? t.finishResume : t.finishStart}
              </button>
            )}
            {film && !broken && subtitles && (
              <a
                className="btn btn-outline"
                href={subtitles}
                download={`EP${selected?.episode}.srt`}
              >
                <Subtitles size={16} aria-hidden />
                {t.finishSrt}
              </a>
            )}
            <Link href={`${root}/tasks`} className="btn-ghost">
              {t.tasks}
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
          <div aria-live="polite" className="finish-status">
            {!validAspect || message || broken || readiness.isError || shots.isError ? (
              <div role={failed || broken ? "alert" : "status"} className="finish-problem">
                <p>
                  {!validAspect
                    ? diagnosticReasonText("aspect_not_deliverable", t, { locale })
                    : broken
                      ? t.finishUnavailable
                      : message || t.errNetwork}
                </p>
                {(failed || broken) && !error.startsWith("screen") ? (
                  <Link href={manual(broken ? "delivery" : stage)}>{t.finishOpenStep} ↗</Link>
                ) : null}
                {(readiness.isError || shots.isError) && (
                  <button className="btn-ghost" type="button" onClick={() => void refresh()}>
                    {t.retry}
                  </button>
                )}
              </div>
            ) : film ? (
              <strong>{t.finishReady}</strong>
            ) : running && stage ? (
              <strong>
                {t[stage]} {progress?.total ? `${progress.done}/${progress.total}` : "…"}
              </strong>
            ) : (
              <p>{t.finishNotice}</p>
            )}
          </div>
          <ol className="finish-steps" aria-label={t.finishStages}>
            {finishSteps.map((step, i) => {
              const done = !!film || (i < current && !creating);
              const active = !film && i === current;
              return (
                <li key={step} aria-current={active ? "step" : undefined} data-done={done}>
                  <span>
                    {done ? (
                      <Check size={14} aria-hidden />
                    ) : active && running ? (
                      <Loader2 className="animate-spin" size={14} aria-hidden />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  {step === "delivery" ? t.taskType_delivery_assembly : t[step]}
                </li>
              );
            })}
          </ol>
          {screening.panel}
        </section>
        <section className="finish-viewer panel" aria-label={t.finishPreview}>
          <header>
            <span>
              <Film size={16} aria-hidden />
              {t.finishPreview}
            </span>
            <span>{aspect} · MP4</span>
          </header>
          <div className="finish-screen">
            {film && !broken ? (
              <video
                controls
                preload="metadata"
                playsInline
                aria-label={t.finishPreview}
                src={film}
                onError={() => setBroken(true)}
              >
                <track
                  kind="captions"
                  src={captions && captions.source === subtitles ? captions.url : undefined}
                  srcLang={locale}
                />
              </video>
            ) : preview.length ? (
              <img
                src={resolveMediaSrc(projectId, preview[0]?.imagePath) ?? undefined}
                alt={t.trackSource}
              />
            ) : (
              <div className="finish-standby">
                <Clapperboard size={32} aria-hidden />
                <p>{t.finishEmpty}</p>
              </div>
            )}
          </div>
          {preview.length > 1 && (
            <div className="finish-strip">
              {preview.map((shot) => (
                <img
                  key={shot.id}
                  src={resolveMediaSrc(projectId, shot.imagePath) ?? undefined}
                  alt=""
                />
              ))}
            </div>
          )}
          <footer>
            <span>
              {interpolateMessage(spoken.length ? t.finishSummary : t.finishShots, {
                shots: boards.length,
                voices: spoken.filter((row) => row.audioPath && !row.dialogueAudioStale).length,
                lines: spoken.length,
              })}
            </span>
            <Link href={`${root}/delivery`}>{t.delivery} ↗</Link>
          </footer>
        </section>
      </div>
      {dialog}
    </div>
  );
}

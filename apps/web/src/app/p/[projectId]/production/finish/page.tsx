"use client";

import { ComicFinish } from "@/components/production/ComicFinish";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n/provider";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { readProductionImageModel, readProductionVideoModel } from "../productionImageModel";

export default function FinishPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const episodeId = useSearchParams().get("scriptEpisodeId");
  const { t } = useI18n();
  const project = useQuery({
    queryKey: ["project", projectId],
    queryFn: () =>
      api<{
        project: { projectType: string; videoRatio: string };
        scenario?: { stages: { id: string }[] };
      }>(`/api/projects/${projectId}`),
  });
  if (project.isError)
    return (
      <button type="button" className="btn" onClick={() => void project.refetch()}>
        {t.retry}
      </button>
    );
  if (!project.data) return <output>{t.loading}</output>;
  if (
    project.data.project.projectType !== "comic_drama" ||
    !project.data.scenario?.stages.some((stage) => stage.id === "production")
  ) {
    return (
      <Link href="/projects" className="btn btn-outline">
        {t.projects}
      </Link>
    );
  }
  return (
    <ComicFinish
      key={projectId}
      projectId={projectId}
      requested={episodeId}
      aspect={project.data.project.videoRatio}
      models={() => ({
        imageModel: readProductionImageModel(window.localStorage, projectId),
        videoModel: readProductionVideoModel(window.localStorage, projectId),
      })}
    />
  );
}

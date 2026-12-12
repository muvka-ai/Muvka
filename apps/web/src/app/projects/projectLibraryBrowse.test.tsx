/**
 * 项目库浏览契约（muvka-library-1212）。
 *
 * 守护三件用户可见的事：
 *   1. 项目卡只用 `/api/projects` 里真实存在的字段（简介、题材、集数、单集时长、画幅、分辨率、
 *      `updatedAt`）建立信息层次，不画进度条、不编完成度；
 *   2. 搜索匹配项目名之外的简介 / 题材 / 场景类型，无命中与无项目分开，清空即恢复；
 *      「继续创作」入口指向既有场景落地阶段，导入中/失败仍去任务页；
 *   3. 列表按最近更新排序；窄屏重排由 `projectLibrary.css` 的容器查询承载（桌面/窄屏同一份 DOM），
 *      两套主题只消费既有 token。
 *
 * 为什么纯函数与渲染各测一半：筛选、排序、时长与日期格式是纯逻辑，直接断言最稳；卡片接线
 * （href、状态、入口的位置）只有渲染能证明。形状类事实（容器查询、token、快捷键）按源码扫，
 * 因为 jsdom 不做布局与主题计算。
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/AdminPreview", () => ({ AdminPreview: () => null }));
vi.mock("@/components/settings/SettingsModal", () => ({ SettingsModal: () => null }));

import { api } from "@/lib/api";
import type { ProjectSummaryDto } from "@/lib/client/projects";
import ProjectsPage from "./page";

// 桌面视口：统一侧栏在 1280px 以下会收成图标列（此时筛选框移进工作区）。
window.innerWidth = 1440;

const apiMock = vi.mocked(api);
const t = DICTIONARIES.en;
const {
  formatEpisodeDuration,
  formatProjectUpdatedAt,
  matchesProjectQuery,
  sortProjectsByRecency,
} = ProjectsPage;

/** 项目摘要工厂：默认值来自 DTO，单个用例只覆盖自己关心的字段。 */
function project(
  overrides: Partial<ProjectSummaryDto> & { id: string; name: string },
): ProjectSummaryDto {
  const { id, name, ...rest } = overrides;
  return {
    id,
    name,
    intro: "",
    projectType: "comic_drama",
    genre: "",
    artStyle: "",
    episodeCount: 1,
    episodeDurationSec: 8,
    videoRatio: "16:9",
    imageQuality: "768P",
    importState: "ready",
    deletedAt: 0,
    updatedAt: 1,
    ...rest,
  };
}

function serveProjects(projects: ProjectSummaryDto[], trashed: ProjectSummaryDto[] = []) {
  apiMock.mockImplementation(async (input: string) => {
    if (input === "/api/projects") return { projects, trashedProjects: trashed };
    if (input === "/api/scenarios") return { scenarios: [] };
    return {};
  });
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProjectsPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  apiMock.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ user: { id: "usr_1", name: "U", locale: "en", role: "user" } }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("project card information hierarchy", () => {
  it("shows only real rows: intro, genre, episodes, duration, ratio, resolution and last activity", async () => {
    serveProjects([
      project({
        id: "prj_alpha",
        name: "Alpha",
        intro: "A courier finds a sealed letter.",
        genre: "urban_workplace_drama",
        episodeCount: 60,
        episodeDurationSec: 90,
        videoRatio: "9:16",
        imageQuality: "720P",
        updatedAt: Date.UTC(2026, 5, 15, 4, 0),
      }),
    ]);
    const { container } = renderPage();

    await screen.findByText("Alpha");
    expect(screen.getByText("A courier finds a sealed letter.")).toBeDefined();
    expect(screen.getByText("Urban Workplace Drama")).toBeDefined();
    expect(screen.getByText("60 episodes")).toBeDefined();
    expect(screen.getByText("1:30")).toBeDefined();
    expect(screen.getByText("9:16")).toBeDefined();
    expect(screen.getByText("720P")).toBeDefined();

    const updated = container.querySelector(".library-card-updated");
    expect(updated?.textContent).toContain("Last active");
    expect(updated?.textContent).toContain("2026");

    // 不虚构进度：卡片里没有进度条，也没有百分比。
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(container.textContent ?? "").not.toMatch(/\d+\s*%/);
    // D-043：卡片标题用 UI 字族，展示字族只留给登记的页面/空态标题。
    expect(container.querySelector(".library-card-name")?.className ?? "").not.toContain(
      "font-display",
    );
  });

  it("opens the project at its scenario entry stage and offers an explicit continue link", async () => {
    serveProjects([project({ id: "prj_alpha", name: "Alpha" })]);
    const { container } = renderPage();

    await screen.findByText("Alpha");
    const card = container.querySelector("article.library-card") as HTMLElement;
    const entry = card.querySelector(".library-card-entry") as HTMLAnchorElement;
    const resume = card.querySelector(".library-resume") as HTMLAnchorElement;

    expect(entry.getAttribute("href")).toBe("/p/prj_alpha/novel");
    expect(entry.getAttribute("aria-label")).toBe("Open project Alpha");
    expect(resume.getAttribute("href")).toBe("/p/prj_alpha/novel");
    expect(resume.getAttribute("aria-label")).toBe("Open project Alpha");
    expect(resume.textContent).toContain(t.creationScopeOpenProject);
  });

  it("keeps import failures on the task page and hides the continue/package actions", async () => {
    serveProjects([
      project({ id: "prj_importing", name: "Pending import", importState: "importing" }),
      project({ id: "prj_failed", name: "Broken import", importState: "failed" }),
    ]);
    const { container } = renderPage();

    await screen.findByText("Pending import");
    const cards = Array.from(container.querySelectorAll("article.library-card"));
    const hrefs = cards.map(
      (card) => (card.querySelector(".library-card-entry") as HTMLAnchorElement).href,
    );

    expect(hrefs.some((href) => href.endsWith("/p/prj_importing/tasks"))).toBe(true);
    expect(hrefs.some((href) => href.endsWith("/p/prj_failed/tasks"))).toBe(true);
    expect(container.querySelectorAll(".library-resume").length).toBe(0);
    expect(screen.queryByRole("button", { name: t.projectDuplicate })).toBeNull();
    expect(screen.getByText(t.projectImportFailed)).toBeDefined();
  });
});

describe("project search", () => {
  const rows = [
    project({ id: "prj_alpha", name: "Alpha", intro: "A courier in the rain." }),
    project({
      id: "prj_beta",
      name: "Beta",
      genre: "urban_workplace_drama",
      projectType: "game_promo",
    }),
  ];

  it("matches intro, genre and scenario type, not just the name", async () => {
    serveProjects(rows);
    renderPage();
    await screen.findByText("Alpha");
    const search = screen.getByTestId("projects-search") as HTMLInputElement;

    fireEvent.change(search, { target: { value: "courier" } });
    await waitFor(() => expect(screen.queryByText("Beta")).toBeNull());
    expect(screen.getByText("Alpha")).toBeDefined();

    fireEvent.change(search, { target: { value: "urban workplace" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(screen.getByText("Beta")).toBeDefined();

    fireEvent.change(search, { target: { value: "game promotion" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(screen.getByText("Beta")).toBeDefined();
  });

  it("clears from the search field and restores the full list", async () => {
    serveProjects(rows);
    renderPage();
    await screen.findByText("Alpha");
    const search = screen.getByTestId("projects-search") as HTMLInputElement;

    fireEvent.change(search, { target: { value: "beta" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());

    fireEvent.click(document.querySelector(".library-search-clear") as HTMLElement);
    await waitFor(() => expect(screen.getByText("Alpha")).toBeDefined());
    expect(search.value).toBe("");
    expect(screen.getByText("Beta")).toBeDefined();
  });

  it("treats no match as a search state (not an empty account) and offers Clear", async () => {
    serveProjects(rows);
    renderPage();
    await screen.findByText("Alpha");

    fireEvent.change(screen.getByTestId("projects-search"), { target: { value: "zzz" } });
    const empty = await screen.findByTestId("projects-search-empty");
    expect(within(empty).getByText(t.projectsSearchEmpty)).toBeDefined();
    expect(screen.queryByText(t.empty)).toBeNull();

    fireEvent.click(within(empty).getByRole("button", { name: t.clear }));
    await waitFor(() => expect(screen.queryByTestId("projects-search-empty")).toBeNull());
    expect(screen.getByText("Alpha")).toBeDefined();
  });

  it("focuses the filter with `/` outside text fields", async () => {
    serveProjects(rows);
    renderPage();
    await screen.findByText("Alpha");

    fireEvent.keyDown(window, { key: "/" });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId("projects-search")));
  });
});

describe("project ordering", () => {
  it("lists the most recently updated project first", async () => {
    serveProjects([
      project({ id: "prj_old", name: "Older", updatedAt: 1_000 }),
      project({ id: "prj_new", name: "Newer", updatedAt: 5_000 }),
    ]);
    const { container } = renderPage();

    await screen.findByText("Older");
    const names = Array.from(container.querySelectorAll(".library-card-name")).map(
      (node) => node.textContent,
    );
    expect(names).toEqual(["Newer", "Older"]);
  });

  it("does not mutate the shared query list while sorting", () => {
    const input = [
      project({ id: "a", name: "A", updatedAt: 1 }),
      project({ id: "b", name: "B", updatedAt: 9 }),
    ];
    const sorted = sortProjectsByRecency(input);

    expect(sorted.map((row) => row.id)).toEqual(["b", "a"]);
    expect(input.map((row) => row.id)).toEqual(["a", "b"]);
    expect(sorted).not.toBe(input);
  });
});

describe("browsing helpers", () => {
  it("formats episode duration as m:ss and h:mm:ss", () => {
    expect(formatEpisodeDuration(8)).toBe("0:08");
    expect(formatEpisodeDuration(90)).toBe("1:30");
    expect(formatEpisodeDuration(3_600)).toBe("1:00:00");
    expect(formatEpisodeDuration(3_665)).toBe("1:01:05");
    expect(formatEpisodeDuration(0)).toBe("0:00");
    expect(formatEpisodeDuration(Number.NaN)).toBe("0:00");
  });

  it("leaves missing timestamps blank instead of inventing a date", () => {
    expect(formatProjectUpdatedAt(0, "en")).toBe("");
    expect(formatProjectUpdatedAt(Number.NaN, "en")).toBe("");
    expect(formatProjectUpdatedAt(Date.UTC(2026, 5, 15, 4, 0), "en")).toContain("2026");
  });

  it("matches project fields case-insensitively and ignores an empty query", () => {
    const row = project({ id: "p", name: "Alpha", intro: "A sealed letter", genre: "drama" });

    expect(matchesProjectQuery(row, "", t)).toBe(true);
    expect(matchesProjectQuery(row, "  ", t)).toBe(true);
    expect(matchesProjectQuery(row, "SEALED", t)).toBe(true);
    expect(matchesProjectQuery(row, "Comic Drama", t)).toBe(true);
    // 卡片用接口解析出的场景名（自定义 / 管理端覆盖）时，搜索也读同一份投影。
    expect(matchesProjectQuery(row, "Vertical Noir", t, "Vertical Noir")).toBe(true);
    expect(matchesProjectQuery(row, "missing", t)).toBe(false);
  });

  it("keeps the reused copy present in every dictionary (zh / en / ja)", () => {
    for (const dictionary of Object.values(DICTIONARIES)) {
      expect(dictionary.creationScopeOpenProject).toBeTruthy();
      expect(dictionary.creationScopeOpenProjectAria).toContain("{name}");
      expect(dictionary.creationScopeLastActivity).toContain("{date}");
      expect(dictionary.projectsSearchEmpty).toBeTruthy();
      expect(dictionary.clear).toBeTruthy();
    }
  });
});

describe("library reflow and themes", () => {
  const css = readFileSync(
    join(__dirname, "..", "..", "components", "projects", "projectLibrary.css"),
    "utf8",
  );
  const pageSource = readFileSync(join(__dirname, "page.tsx"), "utf8");

  it("moves the filter into the workspace when the sidebar is compact", () => {
    expect(pageSource).toContain("{compactSearch && filter}");
  });

  it("reflows card footers and touch targets below 30rem without shrinking the desktop grid", () => {
    expect(css).toContain("container-type: inline-size");
    expect(css).toContain("minmax(min(100%, 19rem), 1fr)");

    const narrowStart = css.indexOf("@container (max-width: 30rem)");
    expect(narrowStart).toBeGreaterThan(-1);
    const narrow = css.slice(narrowStart, css.indexOf("@media (max-width: 63.99rem)"));
    expect(narrow).toContain(".library-card-footer");
    expect(narrow).toContain(".library-card-tools");
    expect(narrow).toContain(".library-resume");
    expect(css).toContain("@media (pointer: coarse)");
  });

  it("consumes existing theme tokens only (no literal colors or shadows)", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(\s*\d/);
    expect(css).not.toMatch(/box-shadow\s*:/);
    expect(css).toContain("var(--studio-glass");
    expect(css).toContain("var(--studio-edge");
    expect(css).toContain("var(--mal-focus-ring)");
  });
});

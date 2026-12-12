import { readFileSync } from "node:fs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CreationHomeShell } from "./CreationHomeShell";
import { CreationWorkspace } from "./CreationWorkspace";

/**
 * 20261212 首页信息层级收尾：
 *  - 时间线顶部多一行「会话标题 + 锁定作用域」，composer 只留在底部停靠区；
 *  - 左栏有可见的会话分组标题与数量，顶栏在 ≥768 露出当前会话名；
 *  - 空态标题/输入卡/项目架共用 1040px 创作列，窄屏项目架横滑、检查器变底部面板；
 *  - 新建会话后焦点直接进入提示词。
 *
 * 这里不做像素测量：几何由 `homeCreation.e2e.test.tsx` 在真实浏览器里量，
 * 本文件只锁 DOM 顺序、可访问名与 CSS owner 的声明。
 */

const css = readFileSync(new URL("./creationHome.css", import.meta.url), "utf8");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
// Shell 的中央槽在静态断言里不是重点；DOM 焦点用例只需要一枚带真实 class 的 textarea。
vi.mock("@/components/generation/GenerationComposer", () => ({
  GenerationComposer: () => (
    <textarea className="generation-composer-prompt-input" aria-label="Prompt" />
  ),
}));

function node(marker: string): ReactNode {
  return <p data-testid={marker}>{marker}</p>;
}

function renderShell(initialActiveThreadId?: string): string {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <CreationHomeShell initialActiveThreadId={initialActiveThreadId} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("session context hierarchy", () => {
  it("puts the session title and locked scope above the timeline, not above the composer", () => {
    const html = renderToStaticMarkup(
      <CreationWorkspace
        restorePhase="ready"
        activeThreadId="thr_hierarchy"
        sessionTitle="Mountain lake"
        composer={node("composer-stub")}
        scopeChip={node("scope-chip-stub")}
        timeline={node("timeline-stub")}
      />,
    );

    expect(html).toContain('class="creation-session-head"');
    expect(html).toContain('class="creation-session-title"');
    expect(html).toContain("Mountain lake");
    // 标题与锁定 chip 都在时间线之前；停靠区里只剩 composer。
    expect(html.indexOf("Mountain lake")).toBeLessThan(html.indexOf("timeline-stub"));
    expect(html.indexOf("scope-chip-stub")).toBeLessThan(html.indexOf("timeline-stub"));
    const dock = html.slice(html.indexOf('class="creation-composer-dock"'));
    expect(dock).not.toContain("scope-chip-stub");
  });

  it("omits the session head in the empty state", () => {
    const html = renderToStaticMarkup(
      <CreationWorkspace
        restorePhase="ready"
        activeThreadId={null}
        composer={node("composer-stub")}
        scopeChip={node("scope-chip-stub")}
      />,
    );

    expect(html).not.toContain("creation-session-head");
    expect(html).toContain('data-workspace-view="empty"');
  });

  it("renders a visible session group label, its count, and the current session name", () => {
    const html = renderShell("thr_hierarchy");

    expect(html).toContain('class="creation-rail-nav-head"');
    expect(html).toContain("Creation sessions");
    expect(html).toContain('data-rail-count="true"');
    expect(html).toContain('class="creation-topbar-context"');
    // 会话列表尚未加载时用「无标题会话」占位，而不是留一条空上下文。
    expect(html).toContain("Untitled session");
    // 视图 tab 有本地化可访问名，文字节点包在可隐藏的 .creation-view-label 里。
    expect(html).toContain('aria-label="Create"');
    expect(html).toContain('aria-label="My space"');
    expect(html).toContain('class="creation-view-label"');
  });
});

describe("composer focus on a new session", () => {
  it("moves focus into the prompt after New session", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const body = url.includes("auth/me")
          ? { user: null }
          : url.includes("status/connections")
            ? { connections: {} }
            : url.includes("/projects")
              ? { projects: [] }
              : { items: [], nextCursor: null };
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <CreationHomeShell />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "New session" }));

    const prompt = screen.getByLabelText("Prompt");
    await waitFor(() => expect(document.activeElement).toBe(prompt));
  });
});

describe("creationHome.css hierarchy owners", () => {
  it("keeps the hero and the composer card on the same 1040px creation column", () => {
    expect(css).toMatch(/\.creation-hero\s*{[^}]*max-width: 1040px;/s);
    expect(css).toMatch(
      /\.creation-empty-composer-card,\s*\.creation-composer-dock-card\s*{[^}]*max-width: 1040px;/s,
    );
  });

  it("turns the mobile asset inspector into a bottom sheet", () => {
    expect(css).toMatch(
      /@media \(max-width: 767px\) \{[\s\S]*?\.creation-inspector\s*{[^}]*inset: auto 0 0;[^}]*transform: translateY\(105%\);/,
    );
    expect(css).toMatch(/\.creation-inspector::before\s*{[^}]*height: 4px;/s);
  });

  it("lets the session rail and the narrow top bar keep their hierarchy", () => {
    expect(css).toMatch(
      /@media \(max-width: 767px\) \{[\s\S]*?\.creation-view-label\s*{\s*display: none;/,
    );
    expect(css).toMatch(
      /@media \(min-width: 768px\) \{\s*\.creation-topbar-context\s*{\s*display: inline-block;/,
    );
    expect(css).toMatch(/\.creation-rail-nav-head\s*{[^}]*justify-content: space-between;/s);
  });

  it("turns the mobile project shelf into a single horizontal strip", () => {
    expect(css).toMatch(/\.creation-scope-cards\s*{[^}]*display: flex;[^}]*overflow-x: auto;/s);
  });

  it("ranks the inspected asset above the library when a version is selected", () => {
    expect(css).toMatch(
      /\.creation-inspector-panel:has\(\[data-inspector-metadata="true"\]\) \.creation-inspector-picker\s*{[^}]*order: 2;/s,
    );
  });
});

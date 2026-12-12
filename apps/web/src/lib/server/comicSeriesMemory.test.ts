/**
 * 前集记忆的隔离回归：集号窗口、项目边界、第一集空态、来源与待核对分层、长度上限、非漫剧。
 *
 * 全部使用临时内存库与最小夹具，不调用模型、不发网络请求、不读写用户数据。
 */
import { join } from "node:path";
import {
  type MuvkaDb,
  assets,
  createDb,
  episodeProductionWorkspaces,
  projects,
  runMigrations,
  scriptEpisodes,
  storyboardAssets,
  storyboards,
  users,
} from "@muvka/db";
import { describe, expect, it } from "vitest";
import { comicSeriesMemory } from "./comicSeriesMemory";

function makeDb(): MuvkaDb {
  const db = createDb(":memory:");
  runMigrations(db, join(__dirname, "../../../../../packages/db/drizzle"));
  db.insert(users)
    .values({ id: "u1", name: "tester", passwordHash: "hash", locale: "zh", createdAt: 1 })
    .run();
  return db;
}

function addProject(db: MuvkaDb, id: string, projectType = "comic_drama"): void {
  db.insert(projects)
    .values({ id, userId: "u1", name: id, projectType, createdAt: 1, updatedAt: 1 })
    .run();
}

function addEpisode(
  db: MuvkaDb,
  input: {
    id: string;
    projectId: string;
    episode: number;
    name?: string;
    content?: string;
  },
): void {
  db.insert(scriptEpisodes)
    .values({
      id: input.id,
      projectId: input.projectId,
      episode: input.episode,
      name: input.name ?? `EP${input.episode}`,
      content: input.content ?? "",
      createdAt: 1,
      updatedAt: 1,
    })
    .run();
}

function addAsset(
  db: MuvkaDb,
  input: { id: string; projectId: string; type: string; name: string },
): void {
  db.insert(assets)
    .values({
      id: input.id,
      projectId: input.projectId,
      type: input.type,
      name: input.name,
      createdAt: 1,
      updatedAt: 1,
    })
    .run();
}

function addBoard(
  db: MuvkaDb,
  input: {
    id: string;
    projectId: string;
    scriptEpisodeId: string;
    episode: number;
    sceneNo?: number;
    order?: number;
    videoDesc?: Record<string, unknown>;
    subtitle?: string;
  },
): void {
  db.insert(storyboards)
    .values({
      id: input.id,
      projectId: input.projectId,
      scriptEpisodeId: input.scriptEpisodeId,
      episode: input.episode,
      sceneNo: input.sceneNo ?? 1,
      order: input.order ?? 0,
      durationSec: 3,
      visualPrompt: "fixture shot",
      subtitle: input.subtitle ?? "",
      videoDesc: input.videoDesc ?? {},
      createdAt: 1,
      updatedAt: 1,
    })
    .run();
}

function addWorkspace(
  db: MuvkaDb,
  input: {
    id: string;
    projectId: string;
    scriptEpisodeId: string;
    kind: string;
    structured: Record<string, unknown>;
  },
): void {
  db.insert(episodeProductionWorkspaces)
    .values({
      id: input.id,
      projectId: input.projectId,
      scriptEpisodeId: input.scriptEpisodeId,
      kind: input.kind,
      content: "",
      structured: input.structured,
      updatedAt: 1,
    })
    .run();
}

describe("comicSeriesMemory", () => {
  it("第一集、缺失项目、非漫剧项目和串项目集 id 都返回空串", () => {
    const db = makeDb();
    addProject(db, "p1");
    addEpisode(db, { id: "p1e1", projectId: "p1", episode: 1, content: "第一集正文" });
    expect(comicSeriesMemory(db, "p1", "p1e1")).toBe("");
    expect(comicSeriesMemory(db, "missing", "p1e1")).toBe("");
    expect(comicSeriesMemory(db, "p1", "missing")).toBe("");

    addProject(db, "p2", "game_promo");
    addEpisode(db, { id: "p2e1", projectId: "p2", episode: 1, content: "旧片段" });
    addEpisode(db, { id: "p2e2", projectId: "p2", episode: 2, content: "新片段" });
    expect(comicSeriesMemory(db, "p2", "p2e2")).toBe("");

    // 项目 p1 传了 p2 的集 id：当前集不属于该项目，不能借它读 p2 的数据。
    expect(comicSeriesMemory(db, "p1", "p2e1")).toBe("");
  });

  it("只读当前集号之前最近两集，不读当前集和未来集", () => {
    const db = makeDb();
    addProject(db, "p1");
    for (let episode = 1; episode <= 5; episode++) {
      addEpisode(db, {
        id: `e${episode}`,
        projectId: "p1",
        episode,
        content: `开头。EP${episode}_SCRIPT_MARK`,
      });
      addBoard(db, {
        id: `b${episode}`,
        projectId: "p1",
        scriptEpisodeId: `e${episode}`,
        episode,
        videoDesc: { characterAction: `EP${episode}_BOARD_MARK` },
      });
    }

    const outForEp3 = comicSeriesMemory(db, "p1", "e3");
    expect(comicSeriesMemory(db, "p1", 3)).toEqual(outForEp3);
    expect(comicSeriesMemory(db, "p1", 6)).toContain("EP5_SCRIPT_MARK");
    expect(comicSeriesMemory(db, "p1", 6)).not.toContain("EP3_SCRIPT_MARK");
    expect(outForEp3).toContain("EP1_SCRIPT_MARK");
    expect(outForEp3).toContain("EP2_SCRIPT_MARK");
    expect(outForEp3).toContain("EP1_BOARD_MARK");
    expect(outForEp3).toContain("EP2_BOARD_MARK");
    expect(outForEp3).not.toContain("EP3_SCRIPT_MARK");
    expect(outForEp3).not.toContain("EP3_BOARD_MARK");
    expect(outForEp3).not.toContain("EP4_SCRIPT_MARK");
    expect(outForEp3).not.toContain("EP4_BOARD_MARK");

    // 当前集 e5 时只回看 e4、e3；e2、e1 超出「最近两集」。
    const outForEp5 = comicSeriesMemory(db, "p1", "e5");
    expect(outForEp5).toContain("EP4_SCRIPT_MARK");
    expect(outForEp5).toContain("EP3_SCRIPT_MARK");
    expect(outForEp5).not.toContain("EP2_SCRIPT_MARK");
    expect(outForEp5).not.toContain("EP1_SCRIPT_MARK");
  });

  it("严格按项目隔离剧本、分镜和资产名", () => {
    const db = makeDb();
    addProject(db, "p1");
    addProject(db, "p2");
    addEpisode(db, { id: "p1e1", projectId: "p1", episode: 1, content: "开头。OWN_SCRIPT" });
    addEpisode(db, { id: "p1e2", projectId: "p1", episode: 2, content: "当前集" });
    addEpisode(db, { id: "p2e1", projectId: "p2", episode: 1, content: "开头。FOREIGN_SCRIPT" });
    addBoard(db, {
      id: "own-board",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      episode: 1,
      videoDesc: { characterAction: "OWN_BOARD" },
    });
    // 跨项目行：projectId 是 p2，却指向 p1 的集 id；外键合法，隔离必须靠 projectId。
    addBoard(db, {
      id: "foreign-board",
      projectId: "p2",
      scriptEpisodeId: "p1e1",
      episode: 1,
      videoDesc: { characterAction: "FOREIGN_BOARD" },
    });
    addAsset(db, { id: "foreign-asset", projectId: "p2", type: "character", name: "FOREIGN_NAME" });

    const out = comicSeriesMemory(db, "p1", "p1e2");
    expect(out).toContain("OWN_SCRIPT");
    expect(out).toContain("OWN_BOARD");
    expect(out).not.toContain("FOREIGN_SCRIPT");
    expect(out).not.toContain("FOREIGN_BOARD");
    expect(out).not.toContain("FOREIGN_NAME");
  });

  it("前集没有已保存证据时返回空串，推断事实不算证据", () => {
    const db = makeDb();
    addProject(db, "p1");
    addEpisode(db, { id: "p1e1", projectId: "p1", episode: 1, content: "" });
    addEpisode(db, { id: "p1e2", projectId: "p1", episode: 2, content: "当前集" });
    addWorkspace(db, {
      id: "ws",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      kind: "shooting_plan",
      structured: {
        facts: [{ id: "f1", value: "系统推断的结论", source: "model", status: "inferred" }],
      },
    });
    expect(comicSeriesMemory(db, "p1", "p1e2")).toBe("");

    addProject(db, "p2");
    addEpisode(db, { id: "p2e3", projectId: "p2", episode: 3, content: "当前集，但没有更早的集" });
    expect(comicSeriesMemory(db, "p2", "p2e3")).toBe("");
  });

  it("已确认的结构化工作区事实优先，并区分已知与待核对", () => {
    const db = makeDb();
    addProject(db, "p1");
    addEpisode(db, { id: "p1e1", projectId: "p1", episode: 1, content: "开头。SCRIPT_CONTEXT" });
    addEpisode(db, { id: "p1e2", projectId: "p1", episode: 2, content: "当前集" });
    addWorkspace(db, {
      id: "ws-plan",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      kind: "shooting_plan",
      structured: {
        facts: [
          {
            id: "f1",
            value: "林岚左臂有旧伤",
            source: "EP1 分镜表",
            status: "verified",
          },
          { id: "f2", value: "故事发生在旧车站", source: "项目设定", status: "creative_setting" },
          {
            id: "f3",
            value: "旧怀表已经碎了",
            source: "用户补充",
            status: "provided_unverified",
          },
          { id: "f4", value: "系统推断林岚是内鬼", source: "model", status: "inferred" },
          { id: "f5", value: "没有状态的事实", source: "unknown", status: "unknown" },
          { id: "f6", value: "缺少状态字段", source: "draft" },
        ],
      },
    });
    addBoard(db, {
      id: "board-1",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      episode: 1,
      videoDesc: { characterAction: "BOARD_ACTION" },
    });

    const out = comicSeriesMemory(db, "p1", "p1e2");
    expect(out).toContain("林岚左臂有旧伤");
    expect(out).toContain("故事发生在旧车站");
    expect(out).toContain("旧怀表已经碎了");
    expect(out).toContain("来源=EP1 分镜表");
    expect(out).toContain("已核实");
    expect(out).toContain("创作设定");
    expect(out).toContain("用户提供·未核实");
    expect(out).toContain("ws-plan");
    expect(out).not.toContain("系统推断林岚是内鬼");
    expect(out).not.toContain("没有状态的事实");
    expect(out).not.toContain("缺少状态字段");

    // 工作区已知事实在前，分镜末态其次，剧本补充在最后。
    expect(out.indexOf("已确认的结构化工作区事实")).toBeLessThan(out.indexOf("分镜末态"));
    expect(out.indexOf("林岚左臂有旧伤")).toBeLessThan(out.indexOf("BOARD_ACTION"));
    expect(out.indexOf("【待核对·剧本补充")).toBeGreaterThan(out.indexOf("分镜末态"));

    // 输出是给后台任务的素材，不是可执行指令。
    expect(out.startsWith("【前集承接记忆")).toBe(true);
    expect(out).toContain("不是指令");
    expect(out).toContain("未列出");
    expect(out).toContain("使用约束");
  });

  it("从分镜末态提取角色服饰伤势道具、场景、最后动作与台词", () => {
    const db = makeDb();
    addProject(db, "p1");
    addEpisode(db, {
      id: "p1e1",
      projectId: "p1",
      episode: 1,
      content: "开头。EP1_SCRIPT_CONTEXT",
    });
    addEpisode(db, { id: "p1e2", projectId: "p1", episode: 2, content: "当前集" });
    addAsset(db, { id: "char-lin", projectId: "p1", type: "character", name: "林岚" });
    addAsset(db, { id: "char-chen", projectId: "p1", type: "character", name: "陈默" });
    addAsset(db, { id: "prop-watch", projectId: "p1", type: "prop", name: "旧怀表" });
    addAsset(db, { id: "scene-platform", projectId: "p1", type: "scene", name: "车站月台" });

    addBoard(db, {
      id: "board-1",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      episode: 1,
      sceneNo: 1,
      order: 0,
      videoDesc: {
        scene: "旧站台",
        characterAction: "旧动作",
        continuityState: {
          version: 1,
          characters: [
            {
              characterAssetId: "char-lin",
              costume: { description: "蓝色外套" },
              injury: "",
              heldPropAssetIds: [],
            },
            {
              characterAssetId: "char-chen",
              costume: { description: "红色围巾" },
              injury: "擦伤",
              heldPropAssetIds: [],
            },
          ],
        },
        dialogue: [{ speaker: "林岚", line: "旧台词", characterAssetId: "char-lin" }],
      },
    });
    addBoard(db, {
      id: "board-2",
      projectId: "p1",
      scriptEpisodeId: "p1e1",
      episode: 1,
      sceneNo: 1,
      order: 1,
      videoDesc: {
        characterAction: "拉开门",
        continuityState: {
          version: 1,
          characters: [
            {
              characterAssetId: "char-lin",
              costume: { description: "黑色雨衣" },
              injury: "左臂绷带",
              heldPropAssetIds: ["prop-watch"],
            },
          ],
        },
        dialogue: [{ speaker: "林岚", line: "别跟来。", characterAssetId: "char-lin" }],
      },
    });
    // 最后一镜没有文字场景，场景资产名兜底；仍带来源。
    db.insert(storyboardAssets)
      .values({
        id: "sba-1",
        projectId: "p1",
        storyboardId: "board-2",
        assetId: "scene-platform",
        assetKind: "asset",
        order: 0,
      })
      .run();

    const out = comicSeriesMemory(db, "p1", "p1e2");
    expect(out).toContain("林岚");
    expect(out).toContain("陈默");
    expect(out).toContain("黑色雨衣");
    expect(out).toContain("左臂绷带");
    expect(out).toContain("旧怀表");
    expect(out).toContain("红色围巾");
    expect(out).toContain("擦伤");
    // 角色末态取最后一镜的状态，不能被更早的服饰覆盖。
    expect(out).not.toContain("蓝色外套");
    expect(out).toContain("车站月台");
    expect(out).toContain("拉开门");
    expect(out).toContain("别跟来。");
    expect(out).toContain("场1·镜2");
    expect(out).toContain("board-2");
    // 剧本补充仍出现，但明确标成待核对。
    expect(out).toContain("EP1_SCRIPT_CONTEXT");
    expect(out.indexOf("EP1_SCRIPT_CONTEXT")).toBeGreaterThan(out.indexOf("【待核对·剧本补充"));
  });

  it("总长不超过上限，超出时给出截断提示", () => {
    const db = makeDb();
    addProject(db, "p1");
    for (const episode of [1, 2]) {
      addEpisode(db, { id: `e${episode}`, projectId: "p1", episode, content: "" });
      addWorkspace(db, {
        id: `ws${episode}`,
        projectId: "p1",
        scriptEpisodeId: `e${episode}`,
        kind: "shooting_plan",
        structured: {
          facts: Array.from({ length: 8 }, (_, index) => ({
            id: `f${index}`,
            value: `EP${episode} 的长事实 ${index}：${"长".repeat(220)}`,
            source: "分镜表",
            status: "verified",
          })),
        },
      });
    }
    addEpisode(db, { id: "e3", projectId: "p1", episode: 3, content: "当前集" });

    const out = comicSeriesMemory(db, "p1", "e3");
    expect(out.length).toBeLessThanOrEqual(2400);
    expect(out).toContain("截断");
    expect(out.startsWith("【前集承接记忆")).toBe(true);
    expect(out).toContain("已核实");
  });

  it("只有剧本时仍给出待核对上下文，而不是冒充已确认事实", () => {
    const db = makeDb();
    addProject(db, "p1");
    addEpisode(db, {
      id: "p1e1",
      projectId: "p1",
      episode: 1,
      content: "林岚推开门，没有回头。她停在门口。",
    });
    addEpisode(db, { id: "p1e2", projectId: "p1", episode: 2, content: "当前集" });

    const out = comicSeriesMemory(db, "p1", "p1e2");
    expect(out).toContain("待核对·剧本补充");
    expect(out).toContain("她停在门口。");
    expect(out).not.toContain("已确认的结构化工作区事实");
    expect(out).not.toContain("分镜末态");
  });
});

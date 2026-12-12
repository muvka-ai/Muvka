import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Route, expect, test } from "@playwright/test";
import Database from "better-sqlite3";
import { comicStoryBeats } from "../lib/server/comicStoryContinuity";
import { hasVideoTools } from "../lib/server/mediaToolAvailability";
import { seedComicClip, seedComicDialogue } from "./__fixtures__/comicFinishVideo";

/** Replace paid generators with fixed outputs. Reads, navigation, adoption and media serving use the real app. */
test("a creator can finish one episode using only Next and its candidate picker", async ({
  page,
}) => {
  const root = process.env.MUVKA_HOME_E2E_DATA_DIR;
  if (!root || root !== process.env.MUVKA_DATA_DIR)
    throw new Error("Isolated UI test data root required");
  await page.goto("/login");
  const { projectId, episodeId, otherEpisodeId } = await page.evaluate(async () => {
    async function post(path: string, data: object) {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.json();
    }
    await post("/api/auth/login", { name: "demo", password: "demo-password-123" });
    localStorage.setItem("mal_locale", "zh");
    const { project } = await post("/api/projects", { name: "单集制作验收" });
    const path = `/api/projects/${project.id}/episodes`;
    const other = await post(path, { name: "另一集", content: "另一份剧本" });
    const current = await post(path, { name: "竹林", content: "无名在竹林中抬头。" });
    return {
      projectId: project.id,
      episodeId: current.episode.id,
      otherEpisodeId: other.episode.id,
    };
  });
  const db = new Database(join(root, "muvka.sqlite"));
  try {
    const base = `/api/projects/${projectId}`;
    const asset = `ast_${episodeId}`;
    const variant = `variant_${episodeId}`;
    const shot = `shot_${episodeId}`;
    const poster = `storage/images/${asset}.png`;
    const clip = `storage/videos/${shot}.webm`;
    mkdirSync(dirname(join(root, poster)), { recursive: true });
    mkdirSync(dirname(join(root, clip)), { recursive: true });
    copyFileSync(join(process.cwd(), "public", "favicon.png"), join(root, poster));
    copyFileSync(
      join(process.cwd(), "src/app/__fixtures__/production-preview.webm"),
      join(root, clip),
    );
    const submitted: string[] = [];
    async function complete(route: Route, key: string) {
      submitted.push(key);
      await route.fulfill({ json: { taskIds: [key], createdTaskIds: [key], failures: [] } });
    }
    await page.route(`**${base}/episodes/${episodeId}/extract`, async (route) => {
      db.prepare(
        "INSERT INTO assets(id,project_id,type,name,created_at,updated_at) VALUES(?,?,'character','无名',1,1)",
      ).run(asset, projectId);
      db.prepare(
        "INSERT INTO script_episode_assets(id,project_id,script_episode_id,asset_id,created_at) VALUES(?,?,?,?,1)",
      ).run(asset, projectId, episodeId, asset);
      await complete(route, "extract");
    });
    await page.route(`**${base}/creative-documents/generate`, async (route) => {
      const { target, episodeId: targetId } = route.request().postDataJSON();
      expect(targetId).toBe(episodeId);
      if (target === "shooting_plan") {
        db.prepare(
          "INSERT INTO episode_production_workspaces(id,project_id,script_episode_id,kind,content,updated_at) VALUES(?,?,?,'shooting_plan','竹林近景。⑦ 衍生资产预划清单：无名夜行装',1)",
        ).run(`plan_${episodeId}`, projectId, episodeId);
      } else if (target === "derived_assets") {
        db.prepare(
          "INSERT INTO derived_assets(id,project_id,base_asset_id,kind,name,prompt,created_at) VALUES(?,?,?,'outfit','夜行装','黑色外袍',1)",
        ).run(variant, projectId, asset);
        db.prepare(
          "INSERT INTO script_episode_assets(id,project_id,script_episode_id,asset_kind,asset_id,created_at) VALUES(?,?,?,'derived_asset',?,1)",
        ).run(variant, projectId, episodeId, variant);
      } else {
        expect(target).toBe("storyboard_table");
        db.prepare(
          "INSERT INTO storyboards(id,project_id,script_episode_id,ord,scene_no,visual_prompt,created_at,updated_at) VALUES(?,?,?,0,1,'竹林近景',1,1)",
        ).run(shot, projectId, episodeId);
      }
      await complete(route, target);
    });
    await page.route(`**${base}/assets/generate`, async (route) => {
      const { assetIds, derivedAssetIds } = route.request().postDataJSON();
      if (derivedAssetIds.length) {
        expect(derivedAssetIds).toEqual([variant]);
        db.prepare(
          "UPDATE derived_assets SET generated_image_path=?, generation_state='succeeded' WHERE id=?",
        ).run(poster, variant);
        return complete(route, "variant-image");
      }
      expect(assetIds).toEqual([asset]);
      db.prepare(
        "UPDATE assets SET generated_image_path=?, generation_state='succeeded' WHERE id=?",
      ).run(poster, asset);
      await complete(route, "asset-image");
    });
    await page.route(`**${base}/storyboards/generate`, async (route) => {
      expect(route.request().postDataJSON().storyboardIds).toEqual([shot]);
      db.prepare(
        "UPDATE storyboards SET image_path=?, generation_state='succeeded' WHERE id=?",
      ).run(poster, shot);
      await complete(route, "frame");
    });
    await page.route(`**${base}/prompts/generate`, async (route) => {
      const { target } = route.request().postDataJSON();
      expect(target.kind).toBe("video_track");
      db.prepare("UPDATE video_tracks SET prompt='镜头推近' WHERE id=? AND storyboard_id=?").run(
        target.id,
        shot,
      );
      await complete(route, "video-prompt");
    });
    await page.route(`**${base}/tracks/generate`, async (route) => {
      const [trackId] = route.request().postDataJSON().trackIds;
      db.prepare(
        "INSERT INTO video_candidates(id,track_id,project_id,file_path,state,created_at) VALUES(?,?,?,?,'succeeded',1)",
      ).run(`take_${shot}`, trackId, projectId, clip);
      await complete(route, "video");
    });

    await page.goto(`/p/${projectId}/production?scriptEpisodeId=${episodeId}`);
    const guide = page.getByTestId("production-next-step");
    const next = (label: string) =>
      guide.getByRole("button", { name: `下一步 · ${label}`, exact: true }).click();
    await next("提取资产");
    await next("拍摄计划");
    await next("生成拍摄计划");
    await next("素材补图");
    await expect(page).toHaveURL(/tab=material_images/);
    await page.reload();
    await expect(page.getByRole("combobox", { name: "剧集" })).toHaveValue(episodeId);
    await next("生成缺少的图片（1）");
    await next("分析衍生资产");
    await next("生成「夜行装」的图片");
    await next("分镜表");
    await next("生成分镜表");
    await test.step("the shot preview and two-row image key have independent surfaces", async () => {
      const card = page.locator(".production-shot-card").first();
      const keys = card.locator(".production-card-rack > button");
      await expect(keys).toHaveCount(5);
      const original = page.viewportSize();
      try {
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 820 });
          const [image, edit, , basis] = await keys.evaluateAll((buttons) =>
            buttons.map((button) => {
              const { top, bottom, left, right, height } = button.getBoundingClientRect();
              return { top, bottom, left, right, height };
            }),
          );
          if (!image || !edit || !basis) throw new Error("Missing storyboard controls");
          expect(image.top).toBeCloseTo(edit.top, 0);
          expect(image.bottom).toBeCloseTo(basis.bottom, 0);
          expect(image.right).toBeLessThan(edit.left);
          if (width === 390) expect(edit.height).toBeGreaterThanOrEqual(44);
          const media = card.locator(".production-card-media");
          await expect(media.locator(".production-monitor-frame")).toHaveCSS(
            "pointer-events",
            "none",
          );
          const housing = await media.boundingBox();
          const deck = await card.locator(".production-card-footer").boundingBox();
          if (!housing || !deck) throw new Error("Missing storyboard preview or controls");
          if (width === 1280) expect(housing.x + housing.width).toBeLessThan(deck.x);
          else expect(housing.y + housing.height).toBeLessThan(deck.y);
        }
      } finally {
        if (original) await page.setViewportSize(original);
      }
    });
    await next("补齐分镜图（1 镜）");
    const quote = page.getByRole("dialog", { name: "确认批量生成" });
    await expect(quote).toContainText("1 张分镜图");
    expect(submitted).not.toContain("frame");
    await quote.getByRole("button", { name: "确认", exact: true }).click();
    await next("视频轨道");
    await next("生成缺少的视频提示词（1 条）");
    await next("生成缺少的视频（1 条）");
    await next("选用「#1」的版本");
    await guide.getByRole("button", { name: "采用", exact: true }).click();
    await page.getByRole("dialog").getByRole("button").last().click();
    await expect(guide.getByText("本集 1 条视频轨道均已采用片段")).toBeVisible();
    await guide.getByRole("button", { name: "预览 #1", exact: true }).click();
    const preview = page.getByRole("dialog", { name: "#1", exact: true });
    await preview.getByRole("button", { name: "播放", exact: true }).click();
    const player = preview.locator("video");
    await expect
      .poll(() => player.evaluate((video) => (video as HTMLVideoElement).videoWidth))
      .toBe(96);
    await expect
      .poll(() => player.evaluate((video) => (video as HTMLVideoElement).currentTime))
      .toBeGreaterThan(0);
    await preview.getByRole("button", { name: "关闭", exact: true }).click();
    expect(submitted).toEqual([
      "extract",
      "shooting_plan",
      "asset-image",
      "derived_assets",
      "variant-image",
      "storyboard_table",
      "frame",
      "video-prompt",
      "video",
    ]);
    await page.getByRole("combobox", { name: "剧集" }).selectOption(otherEpisodeId);
    await expect(guide.getByRole("button", { name: /前往分镜表/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("combobox", { name: "剧集" })).toHaveValue(otherEpisodeId);
    await expect(guide.getByText("本集 1 条视频轨道均已采用片段")).toHaveCount(0);
  } finally {
    db.close();
  }
});

test("comic finish produces a playable MP4 from a pasted script and reuses it after reload", async ({
  page,
}) => {
  const root = process.env.MUVKA_HOME_E2E_DATA_DIR;
  if (!root || root !== process.env.MUVKA_DATA_DIR) throw new Error("Isolated data root required");
  test.skip(!hasVideoTools(), "Video tools required");
  await page.goto("/login");
  const projectId = await page.evaluate(async () => {
    const post = async (url: string, json: object) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      if (!response.ok) throw new Error(`${url} ${response.status}`);
      return response.json();
    };
    await post("/api/auth/login", { name: "demo", password: "demo-password-123" });
    localStorage.setItem("mal_locale", "zh");
    return (
      await post("/api/projects", {
        name: "漫剧成片验收",
        projectType: "comic_drama",
        videoRatio: "9:16",
      })
    ).project.id as string;
  });
  const base = `/api/projects/${projectId}`;
  const db = new Database(join(root, "muvka.sqlite"));
  const asset = `ast_${projectId}`;
  const shot = `sb_${projectId}`;
  const line = "天亮了。";
  const image = `storage/images/${shot}.png`;
  mkdirSync(dirname(join(root, image)), { recursive: true });
  copyFileSync(join(process.cwd(), "public/favicon.png"), join(root, image));
  const requests: string[] = [];
  const stubTask = async (route: Route, label: string) => {
    requests.push(label);
    const task = { id: `fixed_${label}`, state: "succeeded" };
    await page.route(`**${base}/tasks/${task.id}`, (r) => r.fulfill({ json: { task } }));
    return route.fulfill({ json: { taskIds: [task.id], failures: [] } });
  };
  try {
    await page.route(`**${base}/episodes/*/extract`, async (route) => {
      const ep = route.request().url().split("/").at(-2);
      db.prepare(
        "INSERT INTO assets(id,project_id,type,name,created_at,updated_at) VALUES(?,?,'character','小舟',1,1)",
      ).run(asset, projectId);
      db.prepare(
        "INSERT INTO script_episode_assets(id,project_id,script_episode_id,asset_id,created_at) VALUES(?,?,?,?,1)",
      ).run(asset, projectId, ep, asset);
      await stubTask(route, "extract");
    });
    await page.route(`**${base}/creative-documents/generate`, async (route) => {
      const { episodeId, target } = route.request().postDataJSON();
      if (target === "shooting_plan") {
        db.prepare(
          "INSERT INTO episode_production_workspaces(id,project_id,script_episode_id,kind,content,updated_at) VALUES(?,?,?,'shooting_plan',?,1)",
        ).run(shot, projectId, episodeId, "窗边全景\n无需衍生资产");
      } else {
        expect(target).toBe("storyboard_table");
        db.prepare(
          "INSERT INTO storyboards(id,project_id,script_episode_id,ord,scene_no,visual_prompt,video_desc,created_at,updated_at) VALUES(?,?,?,0,1,'窗边全景',?,1,1)",
        ).run(
          shot,
          projectId,
          episodeId,
          JSON.stringify({ dialogue: [{ characterAssetId: asset, speaker: "小舟", line }] }),
        );
      }
      await stubTask(route, target);
    });
    await page.route(`**${base}/assets/generate`, async (route) => {
      expect(route.request().postDataJSON().assetIds).toEqual([asset]);
      db.prepare(
        "UPDATE assets SET generated_image_path=?,generation_state='succeeded' WHERE id=?",
      ).run(image, asset);
      await stubTask(route, "cast");
    });
    await page.route(`**${base}/storyboards/generate`, async (route) => {
      expect(route.request().postDataJSON().storyboardIds).toEqual([shot]);
      db.prepare("UPDATE storyboards SET image_path=?,generation_state='succeeded' WHERE id=?").run(
        image,
        shot,
      );
      await stubTask(route, "frame");
    });
    await page.route(`**${base}/storyboards/tts`, async (route) => {
      expect(route.request().postDataJSON()).toEqual({ storyboardIds: [shot], onlyMissing: true });
      seedComicDialogue(projectId, shot, line);
      await stubTask(route, "tts");
    });
    await page.route(`**${base}/tracks/prompt`, async (route) => {
      const [id] = route.request().postDataJSON().trackIds;
      db.prepare("UPDATE video_tracks SET prompt='镜头推近' WHERE id=?").run(id);
      await stubTask(route, "prompt");
    });
    await page.route(`**${base}/tracks/generate`, async (route) => {
      seedComicClip(projectId, route.request().postDataJSON().trackIds[0]);
      await stubTask(route, "clip");
    });
    page.on("request", (req) => {
      if (req.url().endsWith("/assemble")) {
        expect(req.postDataJSON().draft).toBe(false);
        requests.push("assemble");
      }
    });
    await page.goto(`/p/${projectId}/production`);
    await page.locator(".project-finish-link").click();
    await page.getByLabel("粘贴一集剧本").fill(`小舟推开窗，望见清晨的湖。\n小舟说「${line}」`);
    await page.getByRole("button", { name: "保存剧本并生成成片" }).click();
    const dialog = page.getByRole("dialog", { name: "确认批量生成" });
    await dialog.getByText("取消", { exact: true }).click();
    expect(requests).toEqual(["extract", "shooting_plan"]);
    await page.getByRole("button", { name: "继续制作", exact: true }).click();
    for (let i = 0; i < 4; i++) {
      await dialog.getByRole("button", { name: "确认", exact: true }).click();
    }
    const player = page.locator(".finish-screen video");
    await expect(player).toBeVisible({ timeout: 60000 });
    await expect
      .poll(() => player.evaluate((v) => (v as HTMLVideoElement).videoWidth))
      .toBeGreaterThanOrEqual(720);
    await player.evaluate(async (element) => {
      const video = element as HTMLVideoElement;
      video.muted = true;
      await video.play();
      video.textTracks[0]!.mode = "showing";
    });
    await expect
      .poll(() => player.evaluate((v) => (v as HTMLVideoElement).currentTime))
      .toBeGreaterThan(0);
    await expect
      .poll(() =>
        player.evaluate(
          (v) => ((v as HTMLVideoElement).textTracks[0]?.cues?.[0] as VTTCue | undefined)?.text,
        ),
      )
      .toBe(line);
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载 MP4" }).click();
    expect(await (await download).failure()).toBeNull();
    const subtitle = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载字幕" }).click();
    expect(readFileSync(await (await subtitle).path(), "utf8")).toContain(line);
    await page.reload();
    await expect(player).toBeVisible();
    await page.getByRole("button", { name: "新剧本" }).click();
    await expect(player).toHaveCount(0);
    await page.getByRole("button", { name: "选择已有剧集" }).click();
    await expect(player).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        player.evaluate((video) => {
          const screen = video.parentElement!.getBoundingClientRect();
          const bounds = video.getBoundingClientRect();
          return (
            bounds.top >= screen.top - 1 &&
            bounds.bottom <= screen.bottom + 1 &&
            bounds.left >= screen.left - 1 &&
            bounds.right <= screen.right + 1
          );
        }),
      )
      .toBe(true);
    expect(requests).toEqual([
      "extract",
      "shooting_plan",
      "cast",
      "storyboard_table",
      "frame",
      "tts",
      "prompt",
      "clip",
      "assemble",
    ]);
    expect(
      db.prepare("SELECT count(*) as n FROM script_episodes WHERE project_id=?").get(projectId),
    ).toEqual({ n: 1 });
  } finally {
    db.close();
  }
});

test("comic finish blocks a reordered cut and exports all three shots in script order after correction", async ({
  page,
}, info) => {
  const root = process.env.MUVKA_HOME_E2E_DATA_DIR;
  if (!root || root !== process.env.MUVKA_DATA_DIR) throw new Error("Isolated data root required");
  test.skip(!hasVideoTools(), "Video tools required");
  const lastLine = "最后一班车，我赶上了！";
  const script = `阿青把车票交给小竹。\n小竹用车票过闸。\n小竹登上夜班车。\n小竹：${lastLine}`;
  await page.goto("/login");
  const { projectId, episodeId } = await page.evaluate(async (content) => {
    const post = async (url: string, data: object) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`${url} ${res.status}`);
      return res.json();
    };
    await post("/api/auth/login", { name: "demo", password: "demo-password-123" });
    localStorage.setItem("mal_locale", "zh");
    const { project } = await post("/api/projects", {
      name: "车站的三镜接续",
      projectType: "comic_drama",
      videoRatio: "9:16",
    });
    const { episode } = await post(`/api/projects/${project.id}/episodes`, {
      name: "夜班车",
      content,
    });
    return { projectId: project.id as string, episodeId: episode.id as string };
  }, script);
  const base = `/api/projects/${projectId}`;
  const db = new Database(join(root, "muvka.sqlite"));
  try {
    // Scene 2 starts at shot 0 again. The file colors represent the three different actions.
    const beats = comicStoryBeats(script);
    expect(beats).toHaveLength(4);
    const ids = beats.slice(0, 3).map((beat, i) => {
      const id = `shot_${i}_${projectId}`;
      const image = `storage/images/${id}.png`;
      mkdirSync(dirname(join(root, image)), { recursive: true });
      copyFileSync(join(process.cwd(), "public/favicon.png"), join(root, image));
      const desc = {
        visual: beat.text,
        continuityState: {
          version: 1,
          storyBeatIds: i === 2 ? [beat.id, beats[3]!.id] : [beat.id],
        },
        dialogue: i === 2 ? [{ speaker: "小竹", line: lastLine }] : [],
      };
      db.prepare(
        "INSERT INTO storyboards(id,project_id,script_episode_id,ord,scene_no,visual_prompt,video_desc,image_path,generation_state,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,'succeeded',1,1)",
      ).run(
        id,
        projectId,
        episodeId,
        i === 2 ? 0 : i,
        i === 2 ? 2 : 1,
        beat.text,
        JSON.stringify(desc),
        image,
      );
      return id;
    });
    seedComicDialogue(projectId, ids[2]!, lastLine, "小竹", 3);
    await page.evaluate(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`tracks ${response.status} ${await response.text()}`);
    }, `${base}/tracks?scriptEpisodeId=${episodeId}`);
    const tracks = db
      .prepare("SELECT id,storyboard_id AS shot FROM video_tracks WHERE project_id=? ORDER BY ord")
      .all(projectId) as { id: string; shot: string }[];
    expect(tracks.map((t) => t.shot)).toEqual(ids);
    db.prepare("UPDATE video_tracks SET prompt='镜头推近' WHERE project_id=?").run(projectId);
    const colors = ["red", "lime", "blue"] as const;
    for (const [i, track] of tracks.entries()) seedComicClip(projectId, track.id, colors[i]);
    const move = db.prepare("UPDATE video_tracks SET ord=? WHERE id=?");
    move.run(3, tracks[0]!.id);
    await page.goto(`/p/${projectId}/production/finish?scriptEpisodeId=${episodeId}`);
    const notice = page.locator(".finish-problem");
    await expect(notice).toContainText("剧情顺序对不上");
    await expect(notice.getByRole("link")).toBeVisible();
    await info.attach("story-order", { body: await page.screenshot(), contentType: "image/png" });
    const blocked = await page.evaluate(async (url) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aspect: "9:16", locale: "zh", draft: false }),
      });
      return { status: res.status, ...(await res.json()) };
    }, `${base}/delivery/episodes/${episodeId}/assemble`);
    expect(blocked).toMatchObject({
      status: 409,
      error: "assembly_blocked",
      episodeBlockers: ["story_shot_order"],
    });
    await page.getByRole("button", { name: "按分镜顺序恢复" }).click();
    await expect(notice).toHaveCount(0);
    expect(
      db
        .prepare(
          "SELECT id,storyboard_id AS shot FROM video_tracks WHERE project_id=? ORDER BY ord",
        )
        .all(projectId),
    ).toEqual(tracks);
    // The real endpoint never starts a review on GET or without consent. Use a fixed
    // model transcript for the interaction below so this test cannot incur provider fees.
    const reviewUrl = `${base}/episodes/${episodeId}/comic-review`;
    const source = await page.evaluate(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`review ${res.status} ${await res.text()}`);
      return res.json();
    }, reviewUrl);
    expect(source.count).toBe(3);
    expect(source.previews).toHaveLength(3);
    await page.getByRole("button", { name: "对比前后镜头" }).click();
    const pair = page.getByRole("dialog", { name: "对比前后镜头" });
    await expect(pair.locator("video")).toHaveCount(2);
    await expect
      .poll(() =>
        pair
          .locator("video")
          .evaluateAll((nodes) =>
            nodes.map((node) => node instanceof HTMLVideoElement && node.readyState >= 2),
          ),
      )
      .toEqual([true, true]);
    await expect
      .poll(() =>
        pair
          .locator("video")
          .first()
          .evaluate((v) => (v as HTMLVideoElement).currentTime),
      )
      .toBeGreaterThan(2.7);
    await pair.getByRole("combobox").selectOption("2");
    await expect(pair).toContainText("下一镜开头 · 第 3 轨");
    await pair.getByRole("button", { name: "回到切点" }).click();
    await pair.getByRole("button", { name: "关闭" }).click();
    const postReview = (url: string, data: object) =>
      page.evaluate(
        async ({ url, data }) => {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
          return { status: res.status, ...(await res.json()) };
        },
        { url, data },
      );
    const denied = await postReview(reviewUrl, { key: source.key, step: 0, locale: "zh" });
    expect(denied.status).toBe(400);
    const stale = await postReview(`${base}/delivery/episodes/${episodeId}/assemble`, {
      aspect: "9:16",
      locale: "zh",
      draft: false,
      reviewKey: "a".repeat(64),
    });
    expect(stale).toMatchObject({ status: 409, error: "version_conflict" });
    const reshoot = await postReview(`${base}/tracks/generate`, {
      trackIds: [tracks[1]!.id],
      model: null,
      comicRetake: { episodeId, key: source.key, confirmed: true },
    });
    expect(reshoot).toMatchObject({ status: 409, error: "version_conflict" });
    const key = "b".repeat(64);
    const steps: number[] = [];
    let interrupted = false;
    const retakes: unknown[] = [];
    const assemblies: string[] = [];
    page.on("request", (req) => {
      if (req.url().endsWith("/assemble")) assemblies.push(req.url());
    });
    await page.route(`**${reviewUrl}`, async (route) => {
      if (route.request().method() === "POST") {
        const data = route.request().postDataJSON();
        expect(data).toMatchObject({ key, confirmed: true, step: steps.length });
        if (data.step === 1 && !interrupted) {
          interrupted = true;
          await route.fulfill({ status: 402, json: { error: "review_billing_unavailable" } });
          return;
        }
        steps.push(data.step);
      }
      const items = tracks.slice(0, steps.length).map(({ id }, i) => ({
        trackId: id,
        candidateId: `clip_${i}`,
        position: i + 1,
        previous: i > 0,
        samples: [0, 1200],
        status: i === 1 ? "issue" : "ok",
        aspect: i === 1 ? "handoff" : "clear",
        observation: i === 1 ? "小竹接票时手的位置跳变。" : "抽查帧的动作与分镜相符。",
        correction: i === 1 ? "过闸前保持右手持票。" : "",
        retake: i === 1,
      }));
      const done = steps.length === 4;
      await route.fulfill({
        json: {
          key,
          count: 3,
          remaining: 4 - steps.length,
          model: "test-vision",
          previews: source.previews,
          items,
          handoff: true,
          state: done ? "attention" : steps.length ? "partial" : "ready",
          audience: done
            ? { status: "issue", summary: "过闸镜头的接票动作需要复核。", focus: 2 }
            : undefined,
        },
      });
    });
    await page.route(`**${base}/tracks/generate`, async (route) => {
      retakes.push(route.request().postDataJSON());
      await route.fulfill({ json: { taskIds: ["retake"], failures: [] } });
    });
    await page.reload();
    const review = page.getByRole("region", { name: "AI 逐镜审片" });
    await expect(review.getByText("开始审片")).toBeVisible();
    const option = review.getByRole("checkbox", { name: "合成前审片" });
    await option.check();
    const dialogue = page.getByRole("dialog");
    const confirm = dialogue.getByRole("button", { name: "确认", exact: true });
    await page.getByRole("button", { name: /生成本集成片|继续制作/ }).click();
    await expect(dialogue).toContainText("最多调用 4 次");
    await expect(dialogue).toContainText("test-vision");
    expect(steps).toEqual([]);
    await confirm.click();
    await expect(page.getByText(/请检查模型连接、平台定价和可用积分/)).toBeVisible();
    expect(steps).toEqual([0]);
    expect(assemblies).toEqual([]);
    await page.getByRole("button", { name: /生成本集成片|继续制作/ }).click();
    await expect(dialogue).toContainText("最多调用 3 次");
    await confirm.click();
    await expect(review).toContainText("过闸镜头的接票动作需要复核");
    expect(steps).toEqual([0, 1, 2, 3]);
    expect(assemblies).toEqual([]);
    const retake = review.getByRole("button", { name: "仅重拍这一轨" });
    await expect(retake).toBeEnabled();
    await retake.scrollIntoViewIfNeeded();
    await info.attach("comic-review", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(retake).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    await info.attach("comic-review-mobile", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
    await review.getByRole("button", { name: "对比前后镜头" }).click();
    await expect(pair).toContainText("上一镜结尾 · 第 1 轨");
    await expect
      .poll(() =>
        pair
          .locator("video")
          .evaluateAll((nodes) =>
            nodes.map(
              (node) => node instanceof HTMLVideoElement && node.readyState >= 2 && !node.seeking,
            ),
          ),
      )
      .toEqual([true, true]);
    expect(await pair.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await info.attach("compare-mobile", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
    await page.keyboard.press("Escape");
    await expect(pair).toHaveCount(0);
    await retake.click();
    await expect(dialogue).toContainText("保留已采用版本");
    await expect(dialogue).toContainText("过闸前保持右手持票");
    await page.keyboard.press("Escape");
    await expect(dialogue).toHaveCount(0);
    expect(retakes).toEqual([]);
    await retake.click();
    await confirm.click();
    await expect(review).toContainText("重拍已提交");
    expect(retakes).toEqual([
      expect.objectContaining({
        trackIds: [tracks[1]!.id],
        comicRetake: { episodeId, key, confirmed: true },
      }),
    ]);
    expect(assemblies).toEqual([]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await option.uncheck();
    await page.getByRole("button", { name: /生成本集成片|继续制作/ }).click();
    const player = page.locator(".finish-screen video");
    await expect(player).toBeVisible({ timeout: 60000 });
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载 MP4" }).click();
    const file = await (await pending).path();
    const probe = JSON.parse(
      execFileSync(
        "ffprobe",
        ["-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "json", file],
        { encoding: "utf8" },
      ),
    ) as { streams: { codec_type: string; duration: string }[] };
    for (const type of ["video", "audio"]) {
      const duration = Number(probe.streams.find((s) => s.codec_type === type)?.duration);
      expect(Math.abs(duration - 9)).toBeLessThan(0.04);
    }
    // A 120 ms overlap on each hard cut used to trim 240 ms off the last line.
    const tail = execFileSync("ffmpeg", [
      "-v",
      "error",
      "-ss",
      "8.85",
      "-t",
      "0.08",
      "-i",
      file,
      "-map",
      "0:a:0",
      "-ac",
      "1",
      "-ar",
      "8000",
      "-f",
      "s16le",
      "pipe:1",
    ]);
    expect(tail.length).toBeGreaterThan(800);
    let peak = 0;
    for (let i = 0; i < tail.length; i += 2) peak = Math.max(peak, Math.abs(tail.readInt16LE(i)));
    expect(peak).toBeGreaterThan(100);
    const subtitle = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载字幕" }).click();
    const transcript = readFileSync(await (await subtitle).path(), "utf8");
    expect(transcript).toContain(lastLine);
    expect(transcript).toContain("00:00:06,000 --> 00:00:09,000");
    for (const [i, second] of [1, 4, 7].entries()) {
      const rgb = execFileSync("ffmpeg", [
        "-v",
        "error",
        "-ss",
        String(second),
        "-i",
        file,
        "-frames:v",
        "1",
        "-vf",
        "scale=1:1",
        "-pix_fmt",
        "rgb24",
        "-f",
        "rawvideo",
        "pipe:1",
      ]);
      expect(rgb[i]).toBeGreaterThan(185);
      expect(rgb[(i + 1) % 3]).toBeLessThan(60);
      expect(rgb[(i + 2) % 3]).toBeLessThan(60);
    }
  } finally {
    db.close();
  }
});

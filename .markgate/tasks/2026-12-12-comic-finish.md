记录标识：2026-12-12-comic-finish
任务形态：开发

# 幕咔工作台与漫剧成片

## 入口闸门
保留现有项目库、创作会话、手动六步制作、权限与费用确认、自动采用和交付。链路从项目选择、输入和已有集数，经技能、镜头与声音、合成进入可播放文件。中断、旧项目及其他场景不得被动改写。

## 任务图与认领
工作目录 D:/3.开发/Muvka，基线 af14073e。无在途认领。CC 本项目 controller_binding=False，discover_project_controller=None，未派发。DSH v4 desktop_ready。以下是本次独占文件和验证边界，记录由组长更新。

|任务|依赖|执行者与文件|验收|进度|
|---|---|---|---|---|
|muvka-library-1212|无|DSH，apps/web/src/app/projects/page.tsx、components/projects/projectLibrary.css 与相邻独立新测试|新建、搜索、继续项目，窄屏和双主题|DONE|
|muvka-home-1212|无|DSH，apps/web/src/components/home/CreationHomeShell.tsx、CreationWorkspace.tsx、creationHome.css 与相邻独立新测试|首页空态、会话和创作控件，窄屏和双主题|DONE|
|muvka-route-1212|无|DSH，只读梳理现有整集生成工具与断点，禁止写入|入口和真实工具证据|DONE|
|finish|无|Codex，项目内导航、制作、技能、合成、相邻测试和文档，排除上列文件|完整单集、失败恢复、人工门|DONE|
|accept|全部前项|Codex，集成和验证|隔离数据实跑、构建、界面审查|DONE|

DSH 新会话分别为 muvka-library-1212 / faa8b122-9a21-48f4-a108-07533f166f50，muvka-home-1212 / 9c76cdaf-9a41-4ed0-806c-f1da47a0f533，muvka-route-1212 / acb3e593-d742-49c9-a987-b69636c673cf。均已核对原生会话中的本次任务与最终答复，三者状态均为 native_turn_ended。项目与基线见上。
设计见 docs/designs/2026-12-12-comic-finish.md。预测为原手动路径仍通过，成片路径能在同一集从剧本连续走到正式输出，阻断时不提交合成，已完成的同源成片再次打开无写入。不得用受理回执作为成片证据。
## 开发说明
改动范围（目录/文件清单）：.markgate/tasks/2026-12-12-comic-finish.md,CHANGELOG.md,apps/web/playwright.production.config.ts,apps/web/src/app/__fixtures__/comicFinishVideo.ts,apps/web/src/app/p/[projectId]/layout.tsx,apps/web/src/app/p/[projectId]/production/finish/page.tsx,apps/web/src/app/p/[projectId]/production/page.tsx,apps/web/src/app/p/[projectId]/production/productionWorkbench.css,apps/web/src/app/p/[projectId]/projectControls.css,apps/web/src/app/p/[projectId]/skills/skillDisplay.ts,apps/web/src/app/productionFlow.e2e.test.tsx,apps/web/src/app/projects/page.tsx,apps/web/src/app/projects/projectLibraryBrowse.test.tsx,apps/web/src/components/AssetCardProcessing.tsx,apps/web/src/components/home/CreationHomeShell.tsx,apps/web/src/components/home/CreationWorkspace.tsx,apps/web/src/components/home/creationHome.css,apps/web/src/components/home/creationHomeHierarchy.test.tsx,apps/web/src/components/production/ComicFinish.tsx,apps/web/src/components/production/comicFinish.css,apps/web/src/components/production/useStoryboardBatch.ts,apps/web/src/components/projects/projectLibrary.css,apps/web/src/lib/client/comicFinish.test.ts,apps/web/src/lib/client/comicFinish.ts,apps/web/src/lib/client/deliveryAssembly.ts,apps/web/src/lib/i18n/dictionaries.ts,apps/web/src/lib/server/creativeDocumentTasks.test.ts,apps/web/src/lib/server/creativeDocumentTasks.ts,apps/web/src/lib/server/deliveryAssemblyEntry.ts,docs/designs/2026-12-12-comic-finish.md,docs/designs/_map.md,packages/skills/library/production-skills/SKILL.md,packages/skills/library/production-skills/comic-episode-finishing/SKILL.md,packages/skills/src/__tests__/loader.test.ts

首页、项目库支线完成并交回写入权，组长合入手机工具栏、制作页、技能与成片流程。DSH 只读核查确认生产计划快速路径止于片段，缺少正式交付需要的镜头与证据，故新入口接入现有分集制作接口与交付工作线程。没有数据库迁移或外部技能安装。

## 决策记录
- 代答采用本集剧本作为输入。已有集可直接选择，空项目粘贴剧本会先保存分集。页面离开即停后续提交，后台已提交任务不取消。
- 代答复用用户已采用的画面、音频和剪辑，不自动重选版本或把草稿当成成品。沿用现有分镜报价、项目模型、权限和正式交付门。用户确认生成视频会按原入口批准首尾帧，弹窗提前说明。
- 对照本机 novel-to-manju 与 storyboard-continuity-guard，结合现有制作技法，编写可停用的漫剧专用检查。只给读项目状态的权限，保留执行技能原有写入范围。
- 实测预览容器在窄屏沿用横屏比例时会裁掉竖屏播放器下沿，改为仅空态使用固定比例，加入播放器四边均在框内的浏览器断言。

## 设计符合性对照

| 编号 | 设计条目 | 实现位置 | 测试/证据 | 状态 |
|---|---|---|---|---|
| D1 | 会话、项目查找与手机操作 | CreationHomeShell、projects、projectControls | 首页浏览器用例、projectLibraryBrowse、双主题实拍 | 通过 |
| D2 | 选集或新剧本 | production/finish、ComicFinish | 单集输入、取消后续做仅一行、刷新后切换 | 通过 |
| D3 | 按当前素材续做 | comicFinish、useStoryboardBatch | 缺失与过期配音、待审候选、版本变化和中断 | 通过 |
| D4 | 正式成片 | deliveryAssemblyEntry、ComicFinish | 实际 FFmpeg 合成，媒体流检查和播放、字幕下载 | 通过 |
| D5 | 按需加载 | creativeDocumentTasks、comic-episode-finishing | 内置加载器及计划、分镜正例和其他文档反例 | 通过 |

## 测试层级
证据在 .markgate/logs/2026-12-12-comic-finish/。技能库 7 文件共 100 项通过。工作台 40 文件 447 项通过，1 项因仓库无 AGENTS.md 而按原条件跳过。类型和生产构建通过。隔离 Chromium 使用固定画面和音频替代收费服务，真实读取、保存剧集、复核候选、排队合成、预览和下载。ffprobe 核对 3 秒 1080×1920 H.264、AAC 和 mov_text，SRT 与提交文本一致。
第一次重复使用测试库时，旧有重名会话和已注册账户导致 6 项失败。使用全新隔离库，未修改这些断言，freshFinal.log 16/16。visualRelease.log 在 320、390、768 与 1440 像素下实测首页、项目库、手动制作、成片预览和剧本输入，按 / 搜索并打开项目，主区没有横向滚动。修订后 releaseBuild.log、releaseTestsLog.log、releaseBrowser.log、visualRelease.log 均退出码 0。最终 16 个浏览器用例包含播放进度、字幕轨原句、下载、重入与手机四边界。技能在技能包页面启用且可打开，证据为 skill.png。视频流见 streams.json。

## 逐文件审查

| 文件 | 裁决 | 依据 |
|---|---|---|
| .markgate/tasks/2026-12-12-comic-finish.md | PASS | D1–D5 目录、任务归属和验证结果 |
| CHANGELOG.md | PASS | 新增成片用法与技能说明 |
| apps/web/playwright.production.config.ts | PASS | Playwright 外置工作区 ESM，原手动流程与成片流程同跑 |
| apps/web/src/app/__fixtures__/comicFinishVideo.ts | PASS | 隔离根校验，画面和声音使用固定样本 |
| apps/web/src/app/p/[projectId]/layout.tsx | PASS | 按项目类型及制作阶段显示成片入口并携带本集 |
| apps/web/src/app/p/[projectId]/production/finish/page.tsx | PASS | 路由复核项目类型、阶段和项目模型 |
| apps/web/src/app/p/[projectId]/production/page.tsx | PASS | 手动六步保留，空项目和视频完成后有成片入口 |
| apps/web/src/app/p/[projectId]/production/productionWorkbench.css | PASS | 步骤条响应式换行和当前步层次 |
| apps/web/src/app/p/[projectId]/projectControls.css | PASS | 顶栏及手机入口复用工作台颜色与尺寸 |
| apps/web/src/app/p/[projectId]/skills/skillDisplay.ts | PASS | 补齐内置技能显示名和说明 |
| apps/web/src/app/productionFlow.e2e.test.tsx | PASS | 浏览器覆盖取消、续做、真实装配、播放、字幕与重入 |
| apps/web/src/app/projects/page.tsx | PASS | 按真实字段筛选，稳定排序，导入失败保留任务链接 |
| apps/web/src/app/projects/projectLibraryBrowse.test.tsx | PASS | 筛选、格式、排序、跳转与快捷键契约 |
| apps/web/src/components/AssetCardProcessing.tsx | PASS | 缩小时允许按钮折行，避免操作区被裁切 |
| apps/web/src/components/home/CreationHomeShell.tsx | PASS | 会话标题、输入焦点与会话计数 |
| apps/web/src/components/home/CreationWorkspace.tsx | PASS | 会话与最近项目摘要使用真实数据 |
| apps/web/src/components/home/creationHome.css | PASS | 沿用主题令牌与原响应式断点 |
| apps/web/src/components/home/creationHomeHierarchy.test.tsx | PASS | 覆盖首页层级与可访问名称 |
| apps/web/src/components/production/ComicFinish.tsx | PASS | 中止信号、按项目锁、审批、预览与字幕资源回收 |
| apps/web/src/components/production/comicFinish.css | PASS | 窄屏单列，播放器优先，尊重减少动效 |
| apps/web/src/components/production/useStoryboardBatch.ts | PASS | 复用报价，调用方可先确认再核对待生成项 |
| apps/web/src/components/projects/projectLibrary.css | PASS | 卡片自适应、窄屏触控和栏位间距 |
| apps/web/src/lib/client/comicFinish.test.ts | PASS | 覆盖无声、已有配音、审阅、拒绝、剧本冲突和缺失成品 |
| apps/web/src/lib/client/comicFinish.ts | PASS | 按集只补缺口，写前重读，正式预检绑定选片 |
| apps/web/src/lib/client/deliveryAssembly.ts | PASS | 无有效集时禁用预检，原交付页默认保持查询 |
| apps/web/src/lib/i18n/dictionaries.ts | PASS | 补齐中英日文案和视频确认说明 |
| apps/web/src/lib/server/creativeDocumentTasks.test.ts | PASS | 正反用例验证两种目标和非目标指令 |
| apps/web/src/lib/server/creativeDocumentTasks.ts | PASS | 仅指定工作流按启用状态注入，写入仍由原技能控制 |
| apps/web/src/lib/server/deliveryAssemblyEntry.ts | PASS | 不存在的媒体文件不回传可用路径 |
| docs/designs/2026-12-12-comic-finish.md | PASS | 说明范围、用户操作与中断恢复 |
| docs/designs/_map.md | PASS | 补充成片路由和真实数据归属 |
| packages/skills/library/production-skills/SKILL.md | PASS | 登记制作类技能与正确数量 |
| packages/skills/library/production-skills/comic-episode-finishing/SKILL.md | PASS | 只读约束涵盖身份、接镜和声画时长 |
| packages/skills/src/__tests__/loader.test.ts | PASS | 技能总量、目录和索引契约同步 |

## 反向回归对冲
项目库原套件改前 5 文件 40 项退出码 0，改后 6 文件 56 项退出码 0。新增技能时 loader.test.ts 因库计数和索引契约变更退出码 1，更新计数并明确校验成员归属后，node node_modules/vitest/vitest.mjs run 退出码 0。原手动下一步和候选选择与新成片路径并行保留，Playwright 的两条制作测试均退出码 0。

## 内部自检
状态：DONE
任务、范围、逐文件审查和记录检查均通过。28 个前端与技能测试源码文件的 Biome 静态检查通过，git diff --check 通过。浏览器使用隔离数据，已查证真实媒体、字幕和手机控件，未使用真实付费生成服务或用户数据。真机软键盘、模型的创作质量与实际收费未验收。构建时 PDF 模块提示缺少可选 canvas 支持，未影响本次构建及漫剧流程。
复跑命令在 apps/web 下为 node node_modules/vitest/vitest.mjs run creativeDocumentTasks.test deliveryAssembly deliveryTimelineWorkerAudio deliveryTrackMaster productionStep useStoryboardBatch productionStoryboardPanelLayout productionVideoTracksPanel productionCameraControl episodeSelectLayout projectLayoutWorkflow layout.integration projectHomeSettings projectListIntent projectLibraryBrowse creationHomeHierarchy CreationHomeShell.test CreationWorkspace.test skillDisplay.test designSystemDiscipline themeTokens dictionaries.test comicFinish AssetCardProcessing diagnosticCodeRegistry productionFlowLayout projectControls productionStoryboardGenerate projectLibrary storyboardDialogueAudio shotDialogueTimeline assemblyCell projectControls creationHome projectLibrary smoke --maxWorkers=3。技能测试在 packages/skills 下用 node node_modules/vitest/vitest.mjs run。生产制作测试入口为 apps/web/playwright.production.config.ts，验收用本地隔离配置加载构建产物，并合跑首页浏览器测试。

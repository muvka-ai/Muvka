记录标识：2026-12-12-muvka-main
任务形态：开发

# 幕咔漫剧改动并入 main
## 入口闸门
用户已要求把工作分支成果合并到远端 main。D:/3.开发/Muvka，主分支 0772bf0a，源分支 3910d809。先核实重复提交，保留主分支授权、文档、依赖及安全边界。仅通过正常 GitHub PR 合并流程。不得强推或绕过保护。
## 任务图与认领
|任务|写入边界|状态|
|---|---|---|
|muvka-main-audit-1212|DSH 独立新会话，仅只读核查指定提交范围的差异与冲突。无写文件权限|DONE|
|main-integration|组长独占整合分支全部文件，处理冲突与合并前验证。原工作分支原样保留|DONE|
## 检查点
预演直接合并有 18 处文件冲突。range-diff 显示前三个提交在主分支已有对应提交。Claude Code 未发现本项目中转，按规则跳过。
## 桌面复核
DSH 在 D:/3.开发/Muvka 为 muvka-main-audit-1212 新建 5dfbb083-291e-4698-a20c-30925a4cbe1d。已核对本轮原生回执 native_turn_ended、completed 与回复。采用其移植范围建议，复核制作页、变更日志、middleware 字体检查，登记共享工作区背景的渐变范围。原始分支保留，未引入重复的旧版机制。

## 开发说明
改动范围（目录/文件清单）：.gitignore,.markgate/tasks/2026-11-29-drama3-tts.md,.markgate/tasks/2026-12-01-studio-interface.md,.markgate/tasks/2026-12-02-compact-storyboard.md,.markgate/tasks/2026-12-02-project-controls.md,.markgate/tasks/2026-12-02-project-workspaces.md,.markgate/tasks/2026-12-02-storyboard-instruments.md,.markgate/tasks/2026-12-12-comic-crew.md,.markgate/tasks/2026-12-12-comic-finish.md,.markgate/tasks/2026-12-12-muvka-main.md,.markgate/tasks/2026-12-12-story-continuity.md,CHANGELOG.md,apps/web/playwright.production.config.ts,apps/web/public/studio/amber-film.webp,apps/web/public/studio/orbital-station.mp4,apps/web/src/app/__fixtures__/comicFinishVideo.ts,apps/web/src/app/api/projects/[projectId]/delivery/compilations/[compilationId]/route.test.ts,apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/assemble/route.ts,apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/readiness/route.test.ts,apps/web/src/app/api/projects/[projectId]/episodes/[episodeId]/comic-review/route.ts,apps/web/src/app/api/projects/[projectId]/tracks/generate/route.ts,apps/web/src/app/api/projects/[projectId]/tracks/route.ts,apps/web/src/app/designSystemDiscipline.test.ts,apps/web/src/app/globals.css,apps/web/src/app/homeCreation.e2e.test.tsx,apps/web/src/app/homeParity.contract.test.tsx,apps/web/src/app/layout.tsx,apps/web/src/app/login/page.test.tsx,apps/web/src/app/login/page.tsx,apps/web/src/app/p/[projectId]/agent/page.tsx,apps/web/src/app/p/[projectId]/assets/assetCatalog.dom.test.tsx,apps/web/src/app/p/[projectId]/assets/assetLibrary.css,apps/web/src/app/p/[projectId]/assets/assetPreviewConsistency.test.ts,apps/web/src/app/p/[projectId]/assets/assetTaggingUi.test.ts,apps/web/src/app/p/[projectId]/assets/crossProjectImportUi.test.ts,apps/web/src/app/p/[projectId]/assets/page.tsx,apps/web/src/app/p/[projectId]/assets/visualConsistencyAssets.test.ts,apps/web/src/app/p/[projectId]/branch_map/page.tsx,apps/web/src/app/p/[projectId]/breakdowns/[breakdownId]/page.tsx,apps/web/src/app/p/[projectId]/breakdowns/page.tsx,apps/web/src/app/p/[projectId]/canvas/page.tsx,apps/web/src/app/p/[projectId]/create/page.test.tsx,apps/web/src/app/p/[projectId]/create/page.tsx,apps/web/src/app/p/[projectId]/delivery/deliveryWorkbench.css,apps/web/src/app/p/[projectId]/delivery/page.test.tsx,apps/web/src/app/p/[projectId]/delivery/page.tsx,apps/web/src/app/p/[projectId]/episodeSelectLayout.test.ts,apps/web/src/app/p/[projectId]/layout.integration.test.tsx,apps/web/src/app/p/[projectId]/layout.tsx,apps/web/src/app/p/[projectId]/novel/novelWorkbench.css,apps/web/src/app/p/[projectId]/novel/page.dom.test.tsx,apps/web/src/app/p/[projectId]/novel/page.tsx,apps/web/src/app/p/[projectId]/production/finish/page.tsx,apps/web/src/app/p/[projectId]/production/page.tsx,apps/web/src/app/p/[projectId]/production/productionStoryboardGenerate.test.tsx,apps/web/src/app/p/[projectId]/production/productionWorkbench.css,apps/web/src/app/p/[projectId]/productionAssetsPanel.test.ts,apps/web/src/app/p/[projectId]/productionStoryboardPanelLayout.test.ts,apps/web/src/app/p/[projectId]/productionVideoTracksPanel.test.ts,apps/web/src/app/p/[projectId]/projectControls.css,apps/web/src/app/p/[projectId]/projectDesks.css,apps/web/src/app/p/[projectId]/projectWorkspace.css,apps/web/src/app/p/[projectId]/promo_batch/page.test.ts,apps/web/src/app/p/[projectId]/promo_batch/page.tsx,apps/web/src/app/p/[projectId]/promo_batch/promoBatchWorkbench.css,apps/web/src/app/p/[projectId]/promo_batch/workspace.test.tsx,apps/web/src/app/p/[projectId]/script/page.tsx,apps/web/src/app/p/[projectId]/script/scriptPlanningScope.test.ts,apps/web/src/app/p/[projectId]/script/scriptWorkbench.css,apps/web/src/app/p/[projectId]/skills/page.tsx,apps/web/src/app/p/[projectId]/skills/skillDisplay.test.ts,apps/web/src/app/p/[projectId]/skills/skillDisplay.ts,apps/web/src/app/p/[projectId]/sound-library/page.tsx,apps/web/src/app/p/[projectId]/sound-library/soundLibrary.css,apps/web/src/app/p/[projectId]/tasks/page.tsx,apps/web/src/app/p/[projectId]/tasksLayout.test.ts,apps/web/src/app/productionFlow.e2e.test.tsx,apps/web/src/app/projectHomeSettings.test.ts,apps/web/src/app/projects/page.tsx,apps/web/src/app/projects/projectLibraryBrowse.test.tsx,apps/web/src/app/resultVisualSystem.test.ts,apps/web/src/app/stageWorkspaces.css,apps/web/src/app/studio.css,apps/web/src/app/themeTokens.test.ts,apps/web/src/app/tokens.css,apps/web/src/components/AdminPreview.tsx,apps/web/src/components/AppProviders.tsx,apps/web/src/components/AssetCardProcessing.tsx,apps/web/src/components/EpisodeScriptsPanel.dom.test.tsx,apps/web/src/components/EpisodeScriptsPanel.logic.ts,apps/web/src/components/EpisodeScriptsPanel.test.ts,apps/web/src/components/EpisodeScriptsPanel.tsx,apps/web/src/components/MediaCandidateStrip.tsx,apps/web/src/components/MediaPreview.tsx,apps/web/src/components/StateChip.tsx,apps/web/src/components/agent/AgentChatPanel.test.tsx,apps/web/src/components/agent/AgentChatPanel.tsx,apps/web/src/components/agent/AgentConversation.tsx,apps/web/src/components/assets/AssetTagPanel.tsx,apps/web/src/components/branch/BranchGraphEditor.tsx,apps/web/src/components/breakdown/BreakdownReport.tsx,apps/web/src/components/breakdown/BreakdownShotTable.tsx,apps/web/src/components/canvas/CanvasToolbar.tsx,apps/web/src/components/delivery/Assembly.dom.test.tsx,apps/web/src/components/delivery/AssemblyCell.tsx,apps/web/src/components/delivery/SeriesCompilationPanel.tsx,apps/web/src/components/generation/GenerationComposer.tsx,apps/web/src/components/home/CreationHome.a11y.test.tsx,apps/web/src/components/home/CreationHomeShell.test.tsx,apps/web/src/components/home/CreationHomeShell.tsx,apps/web/src/components/home/CreationScopeShelf.tsx,apps/web/src/components/home/CreationSpace.tsx,apps/web/src/components/home/CreationWorkspace.tsx,apps/web/src/components/home/creationHome.css,apps/web/src/components/home/creationHomeHierarchy.test.tsx,apps/web/src/components/home/creationHomeProtected.tokens.test.tsx,apps/web/src/components/novel/ManuscriptImportPanel.tsx,apps/web/src/components/novel/ManuscriptImportPreview.tsx,apps/web/src/components/production/ComicFinish.tsx,apps/web/src/components/production/ProductionPagination.tsx,apps/web/src/components/production/ProductionRunWorkspace.tsx,apps/web/src/components/production/ProductionStep.tsx,apps/web/src/components/production/ProductionWorkspace.tsx,apps/web/src/components/production/StoryboardShotEditor.tsx,apps/web/src/components/production/comicFinish.css,apps/web/src/components/production/productionSurface.tokens.test.ts,apps/web/src/components/production/useComicScreening.tsx,apps/web/src/components/production/useStoryboardBatch.ts,apps/web/src/components/projects/projectLibrary.css,apps/web/src/components/promo/PromoPlanningFlow.tsx,apps/web/src/components/queue/QueueTaskCard.tsx,apps/web/src/components/settings/GeneralSection.tsx,apps/web/src/components/settings/SettingsModal.tsx,apps/web/src/components/settings/SettingsVisualContract.test.tsx,apps/web/src/components/settings/apiConnectionsModel.test.ts,apps/web/src/components/shell/AccountDock.test.tsx,apps/web/src/components/shell/AccountDock.tsx,apps/web/src/components/shell/PageToolbar.tsx,apps/web/src/components/shell/ProjectNavigation.test.tsx,apps/web/src/components/shell/ProjectNavigation.tsx,apps/web/src/components/shell/SidebarDrawer.tsx,apps/web/src/components/shell/StudioMark.tsx,apps/web/src/components/shell/StudioMotion.tsx,apps/web/src/components/shell/sidebarCollapse.test.tsx,apps/web/src/components/sound/SoundLibrary.dom.test.tsx,apps/web/src/components/sound/SoundLibraryPanel.tsx,apps/web/src/components/sound/SoundUploadDialog.tsx,apps/web/src/components/workflow/CommandPalette.tsx,apps/web/src/components/workflow/WorkspaceSupport.tsx,apps/web/src/lib/client/comicFinish.test.ts,apps/web/src/lib/client/comicFinish.ts,apps/web/src/lib/client/comicScreening.ts,apps/web/src/lib/client/deliveryAssembly.ts,apps/web/src/lib/client/diagnosticCodeText.ts,apps/web/src/lib/client/openSettings.ts,apps/web/src/lib/client/trackPreviewMedia.test.ts,apps/web/src/lib/comicReview.ts,apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts,apps/web/src/lib/i18n/dictionaries.ts,apps/web/src/lib/scenarios/icons.ts,apps/web/src/lib/server/__tests__/gameVideoLegacyCompat.test.ts,apps/web/src/lib/server/agent.ts,apps/web/src/lib/server/comfyClient.ts,apps/web/src/lib/server/comfySubmissionError.ts,apps/web/src/lib/server/comicCrew.ts,apps/web/src/lib/server/comicReviewSource.ts,apps/web/src/lib/server/comicScreening.test.ts,apps/web/src/lib/server/comicScreening.ts,apps/web/src/lib/server/comicSeriesMemory.test.ts,apps/web/src/lib/server/comicSeriesMemory.ts,apps/web/src/lib/server/comicStoryContinuity.test.ts,apps/web/src/lib/server/comicStoryContinuity.ts,apps/web/src/lib/server/comicTrackOrder.ts,apps/web/src/lib/server/continuityQualityEvaluator.test.ts,apps/web/src/lib/server/continuityQualityEvaluator.ts,apps/web/src/lib/server/creativeDocumentTasks.test.ts,apps/web/src/lib/server/creativeDocumentTasks.ts,apps/web/src/lib/server/defaultModels.ts,apps/web/src/lib/server/deliveryAssemblyEntry.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.test.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.ts,apps/web/src/lib/server/deliveryReframe.integration.test.ts,apps/web/src/lib/server/ffmpeg.test.ts,apps/web/src/lib/server/ffmpeg.ts,apps/web/src/lib/server/mediaCandidates.ts,apps/web/src/lib/server/promptGeneration.test.ts,apps/web/src/lib/server/promptGeneration.ts,apps/web/src/lib/server/skeletonGeneration.ts,apps/web/src/lib/server/storyboardDialogueAudio.ts,apps/web/src/lib/server/storyboardGenerationSelfReview.integration.test.ts,apps/web/src/lib/server/trackBuild.test.ts,apps/web/src/lib/server/trackBuild.ts,apps/web/src/lib/server/workerLipsyncRoute.test.ts,apps/web/src/lib/server/workerVideoContinuity.test.ts,apps/web/src/lib/server/workerVoiceTts.test.ts,apps/web/src/lib/server/workers.ts,docs/design-rules/DESIGN.md,docs/designs/2026-12-12-comic-crew.md,docs/designs/2026-12-12-comic-finish.md,docs/designs/2026-12-12-story-continuity.md,docs/designs/_map.md,packages/db/src/__tests__/slice.test.ts,packages/providers/src/builtin.ts,packages/shared/src/provider.ts,packages/shared/src/providerConnections.ts,packages/shared/src/storyboard.ts,packages/skills/library/production-skills/SKILL.md,packages/skills/library/production-skills/comic-audience-review/SKILL.md,packages/skills/library/production-skills/comic-dialogue-sync/SKILL.md,packages/skills/library/production-skills/comic-edit-rhythm/SKILL.md,packages/skills/library/production-skills/comic-episode-finishing/SKILL.md,packages/skills/library/production-skills/comic-performance/SKILL.md,packages/skills/library/production-skills/comic-series-memory/SKILL.md,packages/skills/library/production-skills/comic-shot-handoff/SKILL.md,packages/skills/library/production-skills/comic-shot-review/SKILL.md,packages/skills/library/production-skills/comic-story-continuity/NOTICE.txt,packages/skills/library/production-skills/comic-story-continuity/SKILL.md,packages/skills/library/production-skills/comic-targeted-retake/SKILL.md,packages/skills/src/__tests__/loader.test.ts,scripts/skill-tool-contracts.test.mjs
移植 abe1d412..3910d809 的 209 个文件，同步主分支脚本的技能数量、七份测试、两份后台技能接口和本记录。保留 main 的授权说明、依赖与安全边界。主分支已有的 41a4126c、d036c024、c6e250f7 不重放。
## 决策记录
- 代答将 mian 解释为远端默认分支 main。使用基于 0772bf0a 的独立整合分支，经 GitHub PR 压缩合并，不直接改写 main。
- 分别应用 a12f0943、af14073e、3910d809。按内容处理冲突，清理本次变更的格式与无障碍问题。更新脚本对新增十个技能的精确计数，其余工具检查保留。
- 避免将本地生成文件及冻结的数据库快照格式化带入业务提交。数据库迁移、依赖清单、锁文件无变更。
## 设计符合性对照
| 编号 | 设计条目 | 实现位置 | 测试/证据 | 状态 |
|---|---|---|---|---|
| D1 | 仅移植缺失部分 | 工作区与项目模式 | range-diff、主分支与待合并路径对比 | DONE |
| D2 | 保留设计约束 | DESIGN.md、designSystemDiscipline.test.ts | 指定品牌面范围与中间件检查 | DONE |
| D3 | 业务技能与工具一致 | packages/skills、scripts/skill-tool-contracts.test.mjs | 109 个内置技能及脚本契约 | DONE |
后台技能集成回归曾返回 forbidden_tool，新增参考说明使分镜写入不再可用。将原始工作流判断文本和包含剧情的创作请求分开，技能权限、写入守卫及修复模式保留。修订中日术语，不抬高术语基线。
## 测试层级
本机日志目录 .markgate/logs/2026-12-12-muvka-main/。整合前核对基线与已存在提交，整合后检查 git diff --check、变更文件 Biome、类型、脚本、包测试、生产构建及浏览器流程。远端单独核验 PR 目标与提交树。
## 逐文件审查
| 文件 | 裁决 | 依据 |
|---|---|---|
| .gitignore | PASS | 仅忽略本地 MarkGate 运行产物，沿用主分支已有排除项 |
| .markgate/tasks/2026-11-29-drama3-tts.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-01-studio-interface.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-02-compact-storyboard.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-02-project-controls.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-02-project-workspaces.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-02-storyboard-instruments.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-12-comic-crew.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-12-comic-finish.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| .markgate/tasks/2026-12-12-muvka-main.md | PASS | 整合依据、分工与验证状态限定本次合入 |
| .markgate/tasks/2026-12-12-story-continuity.md | PASS | 保留已提交的实现与测试依据，不载入运行时 |
| CHANGELOG.md | PASS | 保留主分支发布记录，新增工作区、配音和连续成片记录 |
| apps/web/playwright.production.config.ts | PASS | Playwright 外置工作区 ESM，原手动流程与成片流程同跑 |
| apps/web/public/studio/amber-film.webp | PASS | 核对 1024×576 静态封面，与 H3 输出首帧一致。 |
| apps/web/public/studio/orbital-station.mp4 | PASS | ffprobe 验证 H.264、8.92 秒、仅视频轨。浏览器实际解码播放。 |
| apps/web/src/app/__fixtures__/comicFinishVideo.ts | PASS | 隔离测试库，以内容散列登记首帧，生成真实三色 MP4 与对话样本 |
| apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/assemble/route.ts | PASS | 选择审片后再次核验通过结论和版本，保留常规装配检查 |
| apps/web/src/app/api/projects/[projectId]/episodes/[episodeId]/comic-review/route.ts | PASS | 读无模型调用，写需要确认、身份、步骤和版本，超时退出 |
| apps/web/src/app/api/projects/[projectId]/tracks/generate/route.ts | PASS | 重拍限制单轨并核对已保存建议，沿用准入、费用和任务中心 |
| apps/web/src/app/api/projects/[projectId]/tracks/route.ts | PASS | PATCH 保护项目边界，校验请求和过期预览，禁止传入任意排序 |
| apps/web/src/app/designSystemDiscipline.test.ts | PASS | 主分支 middleware 字体检查保留。背景渐变仅豁免已登记的伪元素 |
| apps/web/src/app/globals.css | PASS | 明暗主题分别提供可读的冰蓝与深蓝强调色。 |
| apps/web/src/app/homeCreation.e2e.test.tsx | PASS | 按四档实测几何、三语言和媒体生命周期，使用真实账户和文件选择器。 |
| apps/web/src/app/homeParity.contract.test.tsx | PASS | 覆盖四档静态结构、实体操作、封面首屏。 |
| apps/web/src/app/layout.tsx | PASS | 在基础样式之后装入全站样式。 |
| apps/web/src/app/login/page.test.tsx | PASS | login/page.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/login/page.tsx | PASS | DSH 独立完成表单和身份切换，保留登录与注册请求。 |
| apps/web/src/app/p/[projectId]/agent/page.tsx | PASS | agent/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/assets/assetCatalog.dom.test.tsx | PASS | assets/assetCatalog.dom.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/assets/assetLibrary.css | PASS | assets/assetLibrary.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/assets/assetPreviewConsistency.test.ts | PASS | assets/assetPreviewConsistency.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/assets/assetTaggingUi.test.ts | PASS | assets/assetTaggingUi.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/assets/crossProjectImportUi.test.ts | PASS | assets/crossProjectImportUi.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/assets/page.tsx | PASS | 标签筛选与资产预览保留，筛选状态与依赖配对 |
| apps/web/src/app/p/[projectId]/assets/visualConsistencyAssets.test.ts | PASS | assets/visualConsistencyAssets.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/branch_map/page.tsx | PASS | branch_map/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/breakdowns/[breakdownId]/page.tsx | PASS | [breakdownId]/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/breakdowns/page.tsx | PASS | breakdowns/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/canvas/page.tsx | PASS | canvas/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/create/page.test.tsx | PASS | create/page.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/create/page.tsx | PASS | create/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/delivery/deliveryWorkbench.css | PASS | delivery/deliveryWorkbench.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/delivery/page.test.tsx | PASS | delivery/page.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/delivery/page.tsx | PASS | delivery/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/episodeSelectLayout.test.ts | PASS | [projectId]/episodeSelectLayout.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/layout.integration.test.tsx | PASS | [projectId]/layout.integration.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/layout.tsx | PASS | 按项目类型及制作阶段显示成片入口并携带本集 |
| apps/web/src/app/p/[projectId]/novel/novelWorkbench.css | PASS | novel/novelWorkbench.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/novel/page.dom.test.tsx | PASS | novel/page.dom.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/novel/page.tsx | PASS | novel/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/production/finish/page.tsx | PASS | 路由复核项目类型、阶段和项目模型 |
| apps/web/src/app/p/[projectId]/production/page.tsx | PASS | 整合主分支与工作分支的制作入口，核对分镜、标签过滤与连续成片入口并存 |
| apps/web/src/app/p/[projectId]/production/productionStoryboardGenerate.test.tsx | PASS | production/productionStoryboardGenerate.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/production/productionWorkbench.css | PASS | 步骤条响应式换行和当前步层次 |
| apps/web/src/app/p/[projectId]/productionAssetsPanel.test.ts | PASS | [projectId]/productionAssetsPanel.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/productionStoryboardPanelLayout.test.ts | PASS | [projectId]/productionStoryboardPanelLayout.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/productionVideoTracksPanel.test.ts | PASS | [projectId]/productionVideoTracksPanel.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/projectControls.css | PASS | 顶栏及手机入口复用工作台颜色与尺寸 |
| apps/web/src/app/p/[projectId]/projectDesks.css | PASS | [projectId]/projectDesks.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/projectWorkspace.css | PASS | [projectId]/projectWorkspace.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/promo_batch/page.test.ts | PASS | promo_batch/page.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/promo_batch/page.tsx | PASS | promo_batch/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/promo_batch/promoBatchWorkbench.css | PASS | promo_batch/promoBatchWorkbench.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/promo_batch/workspace.test.tsx | PASS | promo_batch/workspace.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/script/page.tsx | PASS | script/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/script/scriptPlanningScope.test.ts | PASS | script/scriptPlanningScope.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/script/scriptWorkbench.css | PASS | script/scriptWorkbench.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/skills/page.tsx | PASS | skills/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/skills/skillDisplay.test.ts | PASS | skills/skillDisplay.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/p/[projectId]/skills/skillDisplay.ts | PASS | 三种界面语言下显示技能名及用途 |
| apps/web/src/app/p/[projectId]/sound-library/page.tsx | PASS | sound-library/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/sound-library/soundLibrary.css | PASS | sound-library/soundLibrary.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/p/[projectId]/tasks/page.tsx | PASS | tasks/page.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/app/p/[projectId]/tasksLayout.test.ts | PASS | [projectId]/tasksLayout.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/productionFlow.e2e.test.tsx | PASS | 真实合成拦截、恢复和抽帧，保留旧的首集和手动制作覆盖 |
| apps/web/src/app/projectHomeSettings.test.ts | PASS | app/projectHomeSettings.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/projects/page.tsx | PASS | 按真实字段筛选，稳定排序，导入失败保留任务链接 |
| apps/web/src/app/projects/projectLibraryBrowse.test.tsx | PASS | 筛选、格式、排序、跳转与快捷键契约 |
| apps/web/src/app/resultVisualSystem.test.ts | PASS | app/resultVisualSystem.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/stageWorkspaces.css | PASS | app/stageWorkspaces.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/app/studio.css | PASS | 共享舞台、页头、表单、状态、设置和抽屉共用颜色与焦点。 |
| apps/web/src/app/themeTokens.test.ts | PASS | app/themeTokens.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/app/tokens.css | PASS | app/tokens.css 样式与所属页面一并移植，不触及全局构建配置 |
| apps/web/src/components/AdminPreview.tsx | PASS | 账户预览提示使用完整的状态前景色。 |
| apps/web/src/components/AppProviders.tsx | PASS | 动态偏好包裹现有界面，沿用身份和查询 Provider。 |
| apps/web/src/components/AssetCardProcessing.tsx | PASS | 缩小时允许按钮折行，避免操作区被裁切 |
| apps/web/src/components/EpisodeScriptsPanel.dom.test.tsx | PASS | components/EpisodeScriptsPanel.dom.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/EpisodeScriptsPanel.logic.ts | PASS | components/EpisodeScriptsPanel.logic.ts 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/EpisodeScriptsPanel.test.ts | PASS | components/EpisodeScriptsPanel.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/EpisodeScriptsPanel.tsx | PASS | components/EpisodeScriptsPanel.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/MediaCandidateStrip.tsx | PASS | components/MediaCandidateStrip.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/MediaPreview.tsx | PASS | components/MediaPreview.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/StateChip.tsx | PASS | components/StateChip.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/agent/AgentChatPanel.test.tsx | PASS | agent/AgentChatPanel.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/agent/AgentChatPanel.tsx | PASS | agent/AgentChatPanel.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/agent/AgentConversation.tsx | PASS | agent/AgentConversation.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/assets/AssetTagPanel.tsx | PASS | assets/AssetTagPanel.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/branch/BranchGraphEditor.tsx | PASS | branch/BranchGraphEditor.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/breakdown/BreakdownReport.tsx | PASS | breakdown/BreakdownReport.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/breakdown/BreakdownShotTable.tsx | PASS | breakdown/BreakdownShotTable.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/canvas/CanvasToolbar.tsx | PASS | canvas/CanvasToolbar.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/delivery/Assembly.dom.test.tsx | PASS | delivery/Assembly.dom.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/delivery/AssemblyCell.tsx | PASS | delivery/AssemblyCell.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/delivery/SeriesCompilationPanel.tsx | PASS | delivery/SeriesCompilationPanel.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/generation/GenerationComposer.tsx | PASS | 高级设置支持 Escape 返回焦点，离开后自动收起。 |
| apps/web/src/components/home/CreationHome.a11y.test.tsx | PASS | 覆盖按键、真实控件与可聚焦状态。 |
| apps/web/src/components/home/CreationHomeShell.test.tsx | PASS | 核对窄屏和桌面导航、焦点与主题结构。 |
| apps/web/src/components/home/CreationHomeShell.tsx | PASS | 会话标题、输入焦点与会话计数 |
| apps/web/src/components/home/CreationScopeShelf.tsx | PASS | 项目选择按钮与打开项目链接独立。 |
| apps/web/src/components/home/CreationSpace.tsx | PASS | home/CreationSpace.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/home/CreationWorkspace.tsx | PASS | 会话与最近项目摘要使用真实数据 |
| apps/web/src/components/home/creationHome.css | PASS | 沿用主题令牌与原响应式断点 |
| apps/web/src/components/home/creationHomeHierarchy.test.tsx | PASS | 覆盖首页层级与可访问名称 |
| apps/web/src/components/home/creationHomeProtected.tokens.test.tsx | PASS | 检查媒体叠层、玻璃输入框、对比色及点击热区。 |
| apps/web/src/components/novel/ManuscriptImportPanel.tsx | PASS | novel/ManuscriptImportPanel.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/novel/ManuscriptImportPreview.tsx | PASS | novel/ManuscriptImportPreview.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/ComicFinish.tsx | PASS | 显示出错镜号、剧本段落、恢复按钮和精修入口，保留原费用确认 |
| apps/web/src/components/production/ProductionPagination.tsx | PASS | production/ProductionPagination.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/ProductionRunWorkspace.tsx | PASS | production/ProductionRunWorkspace.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/ProductionStep.tsx | PASS | production/ProductionStep.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/ProductionWorkspace.tsx | PASS | production/ProductionWorkspace.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/StoryboardShotEditor.tsx | PASS | production/StoryboardShotEditor.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/production/comicFinish.css | PASS | 窄屏单列，播放器优先，尊重减少动效 |
| apps/web/src/components/production/productionSurface.tokens.test.ts | PASS | production/productionSurface.tokens.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/production/useComicScreening.tsx | PASS | 费用确认、可恢复报告、切点对比、精修和二次重拍确认，按版本记录已提交 |
| apps/web/src/components/production/useStoryboardBatch.ts | PASS | 复用报价，调用方可先确认再核对待生成项 |
| apps/web/src/components/projects/projectLibrary.css | PASS | 卡片自适应、窄屏触控和栏位间距 |
| apps/web/src/components/promo/PromoPlanningFlow.tsx | PASS | promo/PromoPlanningFlow.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/queue/QueueTaskCard.tsx | PASS | queue/QueueTaskCard.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/settings/GeneralSection.tsx | PASS | 动态开关读写共享设置，尊重系统减少动态偏好。 |
| apps/web/src/components/settings/SettingsModal.tsx | PASS | 当前栏目供辅助技术识别，并适配窄屏表单。 |
| apps/web/src/components/settings/SettingsVisualContract.test.tsx | PASS | settings/SettingsVisualContract.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/settings/apiConnectionsModel.test.ts | PASS | 连接能力断言包含新增的语音和原有图像、视频，53 项测试通过。 |
| apps/web/src/components/shell/AccountDock.test.tsx | PASS | shell/AccountDock.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/shell/AccountDock.tsx | PASS | 管理员和成员的身份说明采用次级文字色，供玻璃菜单上阅读。 |
| apps/web/src/components/shell/PageToolbar.tsx | PASS | 工具动作与标题分组，自适应重排。 |
| apps/web/src/components/shell/ProjectNavigation.test.tsx | PASS | shell/ProjectNavigation.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/shell/ProjectNavigation.tsx | PASS | 核对导航依赖及当前入口，既有项目链接可达 |
| apps/web/src/components/shell/SidebarDrawer.tsx | PASS | 窄屏导航使用原生 dialog，退出回到触发按钮。 |
| apps/web/src/components/shell/StudioMark.tsx | PASS | 光圈图标装饰隐藏，品牌名由相邻文字朗读。 |
| apps/web/src/components/shell/StudioMotion.tsx | PASS | 全站共用一个背景播放器。系统偏好、手动选择、页面可见性与静帧回退在同一处处理。 |
| apps/web/src/components/shell/sidebarCollapse.test.tsx | PASS | 覆盖原生抽屉关闭与侧栏状态复原。 |
| apps/web/src/components/sound/SoundLibrary.dom.test.tsx | PASS | sound/SoundLibrary.dom.test.tsx 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/components/sound/SoundLibraryPanel.tsx | PASS | 音效类别与表单控件语义一致，保留试听与上传 |
| apps/web/src/components/sound/SoundUploadDialog.tsx | PASS | sound/SoundUploadDialog.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/workflow/CommandPalette.tsx | PASS | workflow/CommandPalette.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/components/workflow/WorkspaceSupport.tsx | PASS | workflow/WorkspaceSupport.tsx 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/lib/client/comicFinish.test.ts | PASS | 剧情冲突时不提交补帧、声音或视频请求 |
| apps/web/src/lib/client/comicFinish.ts | PASS | 建轨后和合成前复核来源，不带冲突发起批量制作 |
| apps/web/src/lib/client/comicScreening.ts | PASS | 绑定一次确认的模型与剩余调用次数，取消退出，版本变化停止 |
| apps/web/src/lib/client/deliveryAssembly.ts | PASS | 新阻断优先于旧成功状态，返回问题和有条件的修复标识 |
| apps/web/src/lib/client/diagnosticCodeText.ts | PASS | 登记七项可给用户看的剧情问题代码 |
| apps/web/src/lib/client/openSettings.ts | PASS | client/openSettings.ts 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/lib/client/trackPreviewMedia.test.ts | PASS | client/trackPreviewMedia.test.ts 对应工作台回归随实现合入，保持主分支约束 |
| apps/web/src/lib/comicReview.ts | PASS | 逐镜及观众结论的枚举、状态、文字长度和重拍范围有界 |
| apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts | PASS | 随诊断类型增加三语覆盖断言 |
| apps/web/src/lib/i18n/dictionaries.ts | PASS | 中英日三种界面语言覆盖位置、诊断和恢复 |
| apps/web/src/lib/scenarios/icons.ts | PASS | scenarios/icons.ts 沿用来源分支界面改动，保留主分支的上游修订 |
| apps/web/src/lib/server/comfyClient.ts | PASS | D-002、D-003 定位本次上传与输出，复用提交、轮询、取消和字节上限。 |
| apps/web/src/lib/server/comfySubmissionError.ts | PASS | D-003 共用已有送达分类与重试规则。 |
| apps/web/src/lib/server/comicCrew.ts | PASS | 按工序选择已启用技法，同场前镜动作不得跨项目、跨集或错用跳时镜头 |
| apps/web/src/lib/server/comicReviewSource.ts | PASS | 读取单集已选素材、候选状态、台词与变更，验证文件边界并隔离旧结果 |
| apps/web/src/lib/server/comicScreening.test.ts | PASS | 两条真实竖屏视频验证抽帧和工作区保存。模拟越界、冲突、取消和续跑 |
| apps/web/src/lib/server/comicScreening.ts | PASS | 真实抽帧和结构化研判分步执行，输入有上限，清理临时文件，提交前校验版本 |
| apps/web/src/lib/server/comicSeriesMemory.test.ts | PASS | 覆盖已有与新建集、跨项目隔离、证据可信度与截断 |
| apps/web/src/lib/server/comicSeriesMemory.ts | PASS | 只读本项目之前两集，限定证据与长度，新建集允许有集号尚无 ID |
| apps/web/src/lib/server/comicStoryContinuity.test.ts | PASS | 对白分段和顺序、漏拍重拍、过期、同槽冲突、闪回、结构化工具正反例 |
| apps/web/src/lib/server/comicStoryContinuity.ts | PASS | 剧本顺序与内容摘要、来源映射、台词和同场状态，兼容无来源旧行 |
| apps/web/src/lib/server/comicTrackOrder.ts | PASS | 从真实轨道成员计算顺序，在事务中复查后只改轨序，不改变候选 |
| apps/web/src/lib/server/continuityQualityEvaluator.test.ts | PASS | 真实抽帧三次，核验附件类型与预算 |
| apps/web/src/lib/server/continuityQualityEvaluator.ts | PASS | 本地 storage 引用按数据根解析，视频缩小为 JPEG 供视觉检查 |
| apps/web/src/lib/server/creativeDocumentTasks.test.ts | PASS | 验证技能随正确任务生效，模拟原剧本被改或漏拍时拒绝 |
| apps/web/src/lib/server/creativeDocumentTasks.ts | PASS | 按场景与启用状态附加约束与索引，写入前维持已有边界并核对剧本 |
| apps/web/src/lib/server/defaultModels.ts | PASS | D-001 仅隐式回退排除需要显式选择的模型。 |
| apps/web/src/lib/server/deliveryAssemblyEntry.ts | PASS | 不存在的媒体文件不回传可用路径 |
| apps/web/src/lib/server/deliveryAssemblyReadiness.test.ts | PASS | 旧稿、其他类型、漏镜、改词与过期修复请求正反例 |
| apps/web/src/lib/server/deliveryAssemblyReadiness.ts | PASS | 按实际合成成员和整集分镜比对，错误阻断草稿和正式输出 |
| apps/web/src/lib/server/ffmpeg.test.ts | PASS | 有无分层对白的硬切及明确淡化对照 |
| apps/web/src/lib/server/ffmpeg.ts | PASS | 仅无声底轨硬切按完整长度拼接，其他转场不变 |
| apps/web/src/lib/server/mediaCandidates.ts | PASS | 回填只覆盖同项目、同路径、选中且无旧指纹的对白 |
| apps/web/src/lib/server/promptGeneration.test.ts | PASS | 断言分镜图有接镜、表演和指纹节点，排除返工工具 |
| apps/web/src/lib/server/promptGeneration.ts | PASS | 分镜图按项目类型加载接镜与表演约束，依赖清单记录技法变更 |
| apps/web/src/lib/server/storyboardDialogueAudio.ts | PASS | 过期校验后通过候选管理模块回填原对白指纹 |
| apps/web/src/lib/server/trackBuild.test.ts | PASS | 多场重复镜号的回归用例从失败转为通过 |
| apps/web/src/lib/server/trackBuild.ts | PASS | 只对新建漫剧轨按场次、镜号和 id 排序，不移动既有轨道 |
| apps/web/src/lib/server/workerVideoContinuity.test.ts | PASS | 改动过的重拍指令在出站前拒绝，通过评审的新候选也不抢选中状态 |
| apps/web/src/lib/server/workerVoiceTts.test.ts | PASS | D-001 至 D-003 通过真实模型解析和 worker 检查保存、回退与失败行为。 |
| apps/web/src/lib/server/workers.ts | PASS | 影像叙事取同场上下文，重拍核实上一版和已审建议，只产生候选并继续登记质量证据 |
| docs/design-rules/DESIGN.md | PASS | 保留 UI 约束和品牌面，补录共享背景渐变范围 |
| docs/designs/2026-12-12-comic-crew.md | PASS | 八项技能与业务交付范围，审片费用和恢复证据 |
| docs/designs/2026-12-12-comic-finish.md | PASS | 说明范围、用户操作与中断恢复 |
| docs/designs/2026-12-12-story-continuity.md | PASS | 候选脚本与原始版本、实测差异、功能边界和修复用法 |
| docs/designs/_map.md | PASS | 补充剧情检查和恢复轨道的定位 |
| packages/providers/src/builtin.ts | PASS | D-001 保留既有模型顺序，Drama3 使用参考克隆。 |
| packages/shared/src/provider.ts | PASS | D-001 可选字段，旧模型解析不增加必填项。 |
| packages/shared/src/providerConnections.ts | PASS | D-001 已声明的 ComfyUI 模型能进入语音分类。 |
| packages/shared/src/storyboard.ts | PASS | 可选来源字段与格式约束，无数据迁移 |
| packages/skills/library/production-skills/SKILL.md | PASS | 列出开关和启用场合 |
| packages/skills/library/production-skills/comic-audience-review/SKILL.md | PASS | 整集观众评审 |
| packages/skills/library/production-skills/comic-dialogue-sync/SKILL.md | PASS | 对白与口型质检 |
| packages/skills/library/production-skills/comic-edit-rhythm/SKILL.md | PASS | 剪辑节奏指导 |
| packages/skills/library/production-skills/comic-episode-finishing/SKILL.md | PASS | 只读约束涵盖身份、接镜和声画时长 |
| packages/skills/library/production-skills/comic-performance/SKILL.md | PASS | 角色表演导演 |
| packages/skills/library/production-skills/comic-series-memory/SKILL.md | PASS | 跨集剧情记忆 |
| packages/skills/library/production-skills/comic-shot-handoff/SKILL.md | PASS | 镜头动作交接 |
| packages/skills/library/production-skills/comic-shot-review/SKILL.md | PASS | AI 逐镜审片 |
| packages/skills/library/production-skills/comic-story-continuity/NOTICE.txt | PASS | 保留两项目 MIT 许可和署名 |
| packages/skills/library/production-skills/comic-story-continuity/SKILL.md | PASS | 交代因果、角色所知、物品和台词，写入遵循宿主权限及标识 |
| packages/skills/library/production-skills/comic-targeted-retake/SKILL.md | PASS | 问题镜头返工 |
| packages/skills/src/__tests__/loader.test.ts | PASS | 校验两个新成员的归属和加载数量 |
| scripts/skill-tool-contracts.test.mjs | PASS | 技能清单从 99 增至 109，与 loader 契约及实际目录一致，工具校验保留 |
| apps/web/src/app/api/projects/[projectId]/delivery/compilations/[compilationId]/route.test.ts | PASS | 补测合集产物缺失与实际存在，列表和详情一致 |
| apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/readiness/route.test.ts | PASS | 时间线物理文件缺失返回空，文件存在显示相对地址 |
| apps/web/src/lib/server/__tests__/gameVideoLegacyCompat.test.ts | PASS | 仅将新增技能计入总数 109 与可见数 52，保留场景和提示哈希 |
| apps/web/src/lib/server/deliveryReframe.integration.test.ts | PASS | 无片段的旧项目同时显示制作引导与已有构图安全区 |
| apps/web/src/lib/server/storyboardGenerationSelfReview.integration.test.ts | PASS | 让模型夹具返回本集剧本编号，保留首稿拒绝和修订校验 |
| apps/web/src/lib/server/workerLipsyncRoute.test.ts | PASS | 预混夹具登记对白来源，保留错误口型时长的拒绝和零提交断言 |
| packages/db/src/__tests__/slice.test.ts | PASS | 迁移测试固定在 0019 建表之前，既有迁移及产品代码不变 |
| apps/web/src/lib/server/agent.ts | PASS | 后台任务的路由采用原始请求，修复与骨架生成的专用路由优先 |
| apps/web/src/lib/server/skeletonGeneration.ts | PASS | 后台技能输入可携带独立路由文本，普通调用保持原行为 |
## 反向回归对冲
改前 node scripts/run-script-tests.mjs 退出码 1（技能清单差十项），改后退出码 0，229 项通过。数据库测试按最新序号减一构造旧库时退出码 1，改在 0019 之前后 pnpm --filter @muvka/db test 退出码 0，117 项通过。Playwright 对齐隔离测试账号后退出码 0，17 项通过。
保留主分支现有的授权、依赖升级与修复。检查 middleware 不在字体豁免表，审核新技能工具声明、手动流程与自动流程并存、单镜返工不覆盖已选轨。浏览器使用隔离数据和测试提供方，不触发真实模型计费。
## 内部自检
状态：DONE
合并前验证记录见 .markgate/logs/2026-12-12-muvka-main/。typecheckFinal 13/13，buildFinal 48 个页面，lintActual 189 个文件，mergeScripts 229 项，dbMerge2 117 项均通过。
mergePackages2 的 Web 首轮 820 个文件中 811 个通过，7 个失败，2 个测试进程退出。recoveryWeb 覆盖全部 9 个异常文件与 4 个关联文件，135 项通过。未重新执行全套 Web 测试。
mergeUI3 浏览器 17 项通过。最终构建 browserFinal 再次通过 MP4 导出及复用、乱序拦截与三镜导出 2 项。使用测试提供方和本地视频工具，不代表真实付费模型的画面表现。
全仓校验 mergeFull 在 lint 停止。mergeLint2 剩两份未改的数据库快照元数据及两份本地 outputs 的格式问题。真实上线交付以 GitHub PR 状态和主分支树为准。

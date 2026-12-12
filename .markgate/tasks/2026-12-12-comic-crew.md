记录标识：2026-12-12-comic-crew
任务形态：开发

# 漫剧制作与审片协作

## 入口闸门
用户要求上一轮提出的八个技能与业务配合。阶段为已有真实成片路径上的增量开发。以项目的拍摄计划、分镜、视频和交付流程为入口，目标为跨集有出处、拍摄有承接、质检可解释、局部处理有预算上限、交付能复核。保留上一轮未提交的 UI 和连续性工作，基线 af14073e，详见 2026-12-12-story-continuity。项目 D:/3.开发/Muvka，DSH 桌面 v4 已就绪，CC 当前精确项目无中转，跳过。
## 任务图与认领
|任务|依赖|写入边界|验收|状态|
|---|---|---|---|---|
|muvka-memory-1212|无|DSH 独占 apps/web/src/lib/server/comicSeriesMemory.ts 及同名 test.ts|前集限定、来源、隔离|DONE|
|muvka-reshoot-audit-1212|无|DSH 只读|视频返工与费用 API 边界|DONE|
|muvka-vision-audit-1212|无|DSH 只读|视觉证据与提供方边界|DONE|
|crew|无|组长，技能包、目录、业务契约和测试，排除 DSH 文件|可执行阶段与停用|DONE|
|integration|以上|组长，业务接入、工作台、审片和修复，关联用例|从剧本到审片和交付|DONE|
|verify|全部|组长，完工记录与验收|构建、实际入口和故障恢复|DONE|
## 桌面回执与接手
D:/3.开发/Muvka 的 DSH 三条不同原生会话均已核对本轮任务与完成回复，状态 native_turn_ended。muvka-memory-1212 对应 c99810e1-7f3e-4e6e-8f92-94175413b974，隔离测试 8 项通过，现由组长接手扩展新集号入口。muvka-reshoot-audit-1212 对应 abe10755-6340-4222-9b32-58906a8fc79f，避免重拍触发自动采用。muvka-vision-audit-1212 对应 509465f0-a485-4d9c-ba4f-fd4a2f90003c，复核相对路径与图像预算。CC 无同项目中转，未投递。
## 检查点
技能库 100 项通过，Web 第一批 158 项通过，类型检查通过。下一步用真实文件做跨轨取证、重拍与合成前暂停回归。
真实 MP4 的旧路径先失败后通过。通过 Web 首轮 780 项与技能包 100 项。回归中的静态写入检查发现旧对白指纹写入在登记的候选管理模块外，已在接入边界内迁回该模块。类型检查与首次生产构建已通过。浏览器用例在不带页面上下文的 GET 被拒绝，切换为本页同源请求，继续验证。
覆盖配音管理模块的 alltests2.log 共 808 通过、1 项按原条件跳过。第二版成片界面支持无模型的并排对照和问题行定位，browserCrew.log 浏览器 17 项通过。对真实 SDK 在网络边界固定响应，证明系统连接缺少平台定价时原有费用检查会拦截。改用测试库自有连接后出站含图像且无本地路径。补齐费用提示和中断续跑回归，等待最终构建与浏览器验收。
最终检查点已完成。crewRelease.log 正式构建、crewFinalUI.log 浏览器 17 项、visualCrew.log 多尺寸与八项技能开关、moviesCrew.log 音视频与字幕流、final-scope.log 及 final-review.log 均通过，无遗留实施步骤。未连接真实生成模型，不据模拟证据认定实际作品质量。
## 开发说明
改动范围（目录/文件清单）：.markgate/tasks/2026-12-12-comic-crew.md,.markgate/tasks/2026-12-12-comic-finish.md,.markgate/tasks/2026-12-12-story-continuity.md,CHANGELOG.md,apps/web/playwright.production.config.ts,apps/web/src/app/__fixtures__/comicFinishVideo.ts,apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/assemble/route.ts,apps/web/src/app/api/projects/[projectId]/episodes/[episodeId]/comic-review/route.ts,apps/web/src/app/api/projects/[projectId]/tracks/generate/route.ts,apps/web/src/app/api/projects/[projectId]/tracks/route.ts,apps/web/src/app/p/[projectId]/layout.tsx,apps/web/src/app/p/[projectId]/production/finish/page.tsx,apps/web/src/app/p/[projectId]/production/page.tsx,apps/web/src/app/p/[projectId]/production/productionWorkbench.css,apps/web/src/app/p/[projectId]/projectControls.css,apps/web/src/app/p/[projectId]/skills/skillDisplay.ts,apps/web/src/app/productionFlow.e2e.test.tsx,apps/web/src/app/projects/page.tsx,apps/web/src/app/projects/projectLibraryBrowse.test.tsx,apps/web/src/components/AssetCardProcessing.tsx,apps/web/src/components/home/CreationHomeShell.tsx,apps/web/src/components/home/CreationWorkspace.tsx,apps/web/src/components/home/creationHome.css,apps/web/src/components/home/creationHomeHierarchy.test.tsx,apps/web/src/components/production/ComicFinish.tsx,apps/web/src/components/production/comicFinish.css,apps/web/src/components/production/useComicScreening.tsx,apps/web/src/components/production/useStoryboardBatch.ts,apps/web/src/components/projects/projectLibrary.css,apps/web/src/lib/client/comicFinish.test.ts,apps/web/src/lib/client/comicFinish.ts,apps/web/src/lib/client/comicScreening.ts,apps/web/src/lib/client/deliveryAssembly.ts,apps/web/src/lib/client/diagnosticCodeText.ts,apps/web/src/lib/comicReview.ts,apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts,apps/web/src/lib/i18n/dictionaries.ts,apps/web/src/lib/server/comicCrew.ts,apps/web/src/lib/server/comicReviewSource.ts,apps/web/src/lib/server/comicScreening.test.ts,apps/web/src/lib/server/comicScreening.ts,apps/web/src/lib/server/comicSeriesMemory.test.ts,apps/web/src/lib/server/comicSeriesMemory.ts,apps/web/src/lib/server/comicStoryContinuity.test.ts,apps/web/src/lib/server/comicStoryContinuity.ts,apps/web/src/lib/server/comicTrackOrder.ts,apps/web/src/lib/server/continuityQualityEvaluator.test.ts,apps/web/src/lib/server/continuityQualityEvaluator.ts,apps/web/src/lib/server/creativeDocumentTasks.test.ts,apps/web/src/lib/server/creativeDocumentTasks.ts,apps/web/src/lib/server/deliveryAssemblyEntry.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.test.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.ts,apps/web/src/lib/server/ffmpeg.test.ts,apps/web/src/lib/server/ffmpeg.ts,apps/web/src/lib/server/mediaCandidates.ts,apps/web/src/lib/server/promptGeneration.test.ts,apps/web/src/lib/server/promptGeneration.ts,apps/web/src/lib/server/storyboardDialogueAudio.ts,apps/web/src/lib/server/trackBuild.test.ts,apps/web/src/lib/server/trackBuild.ts,apps/web/src/lib/server/workerVideoContinuity.test.ts,apps/web/src/lib/server/workers.ts,docs/designs/2026-12-12-comic-crew.md,docs/designs/2026-12-12-comic-finish.md,docs/designs/2026-12-12-story-continuity.md,docs/designs/_map.md,packages/shared/src/storyboard.ts,packages/skills/library/production-skills/SKILL.md,packages/skills/library/production-skills/comic-audience-review/SKILL.md,packages/skills/library/production-skills/comic-dialogue-sync/SKILL.md,packages/skills/library/production-skills/comic-edit-rhythm/SKILL.md,packages/skills/library/production-skills/comic-episode-finishing/SKILL.md,packages/skills/library/production-skills/comic-performance/SKILL.md,packages/skills/library/production-skills/comic-series-memory/SKILL.md,packages/skills/library/production-skills/comic-shot-handoff/SKILL.md,packages/skills/library/production-skills/comic-shot-review/SKILL.md,packages/skills/library/production-skills/comic-story-continuity/NOTICE.txt,packages/skills/library/production-skills/comic-story-continuity/SKILL.md,packages/skills/library/production-skills/comic-targeted-retake/SKILL.md,packages/skills/src/__tests__/loader.test.ts
保留本工作区 2026-12-12-comic-finish 和 2026-12-12-story-continuity 已审改动。本次由组长负责前集入口、接镜、拍摄技法、抽帧、审片、返工、交付控制和配音回填归属。边界与验收见 docs/designs/2026-12-12-comic-crew.md。
## 决策记录
- 代答使用幕咔内置技能，按阶段和开关选择，不安装外部运行时。沿用前一轮已验证的 GitHub 来源与许可。
- 代答前集最多两集，已有记录按项目和集 ID 限定，新分集用任务给定集号。剧本摘要只能是待核对信息，不能覆盖已核实的事实。
- 代答额外审片默认关闭，用户明确确认模型和调用数后逐轨处理。每轨最多三张样帧，口型仅可初步检查，整集结论另用一次文本请求。
- 代答仅明确画面问题允许单镜单轨重拍，一次确认提交一个候选，避免自动替换或无限付费重试。人工审片也须通过原交付检查。
## 设计符合性对照
| 编号 | 设计条目 | 实现位置 | 测试/证据 | 状态 |
|---|---|---|---|---|
| D1 | 分阶段注入、接镜和记忆 | comicCrew、comicSeriesMemory、creativeDocumentTasks、promptGeneration、workers | crewSkills、flow1、alltests2 | 通过 |
| D2 | 取证、可用性与预算 | comicReviewSource、comicScreening、continuityQualityEvaluator | beforeFrames、frames2 | 通过 |
| D3 | 整集与中断恢复 | comicScreening、reviewRecord、episodeProductionWorkspaces | frames2 | 通过 |
| D4 | 单轨返工且不替换 | tracks/generate、workers | workerReshoot、alltests2 | 通过 |
| D5 | 用户确认、播放和导出 | ComicFinish、useComicScreening、assemble | browserCrew，17 项 | 通过 |
## 测试层级
日志目录 .markgate/logs/2026-12-12-comic-crew/。隔离库验证版本、同集顺序、取消与异常。真实 FFmpeg 和 FFprobe 核对读写。模型用固定回包和出站拦截，未调用计费服务。
自检补测 sdkCrew2.log 89 通过。最终接线、视觉能力解析、设计系统、候选写入归属和中英日字典回归见 crewSmoke.log，102 项通过，和全量回归计数有重叠。crewLintRelease.log 检查 56 个 TS/TSX 文件，无需修改。type6.log 和 buildCrew2.log 退出码 0。
## 逐文件审查
| 文件 | 裁决 | 依据 |
|---|---|---|
| .markgate/tasks/2026-12-12-comic-crew.md | PASS | 八项技能与业务交付范围，审片费用和恢复证据 |
| .markgate/tasks/2026-12-12-comic-finish.md | PASS | D1–D5 目录、任务归属和验证结果 |
| .markgate/tasks/2026-12-12-story-continuity.md | PASS | 各任务认领、验收依据、测试结果和不确定性 |
| CHANGELOG.md | PASS | 记录审片使用方法与费用提醒 |
| apps/web/playwright.production.config.ts | PASS | Playwright 外置工作区 ESM，原手动流程与成片流程同跑 |
| apps/web/src/app/__fixtures__/comicFinishVideo.ts | PASS | 隔离测试库，以内容散列登记首帧，生成真实三色 MP4 与对话样本 |
| apps/web/src/app/api/projects/[projectId]/delivery/episodes/[episodeId]/assemble/route.ts | PASS | 选择审片后再次核验通过结论和版本，保留常规装配检查 |
| apps/web/src/app/api/projects/[projectId]/episodes/[episodeId]/comic-review/route.ts | PASS | 读无模型调用，写需要确认、身份、步骤和版本，超时退出 |
| apps/web/src/app/api/projects/[projectId]/tracks/generate/route.ts | PASS | 重拍限制单轨并核对已保存建议，沿用准入、费用和任务中心 |
| apps/web/src/app/api/projects/[projectId]/tracks/route.ts | PASS | PATCH 保护项目边界，校验请求和过期预览，禁止传入任意排序 |
| apps/web/src/app/p/[projectId]/layout.tsx | PASS | 按项目类型及制作阶段显示成片入口并携带本集 |
| apps/web/src/app/p/[projectId]/production/finish/page.tsx | PASS | 路由复核项目类型、阶段和项目模型 |
| apps/web/src/app/p/[projectId]/production/page.tsx | PASS | 手动六步保留，空项目和视频完成后有成片入口 |
| apps/web/src/app/p/[projectId]/production/productionWorkbench.css | PASS | 步骤条响应式换行和当前步层次 |
| apps/web/src/app/p/[projectId]/projectControls.css | PASS | 顶栏及手机入口复用工作台颜色与尺寸 |
| apps/web/src/app/p/[projectId]/skills/skillDisplay.ts | PASS | 三种界面语言下显示技能名及用途 |
| apps/web/src/app/productionFlow.e2e.test.tsx | PASS | 真实拒绝无确认和无效版本，模拟中断和重拍交互，真实输出顺序、末句与字幕 |
| apps/web/src/app/projects/page.tsx | PASS | 按真实字段筛选，稳定排序，导入失败保留任务链接 |
| apps/web/src/app/projects/projectLibraryBrowse.test.tsx | PASS | 筛选、格式、排序、跳转与快捷键契约 |
| apps/web/src/components/AssetCardProcessing.tsx | PASS | 缩小时允许按钮折行，避免操作区被裁切 |
| apps/web/src/components/home/CreationHomeShell.tsx | PASS | 会话标题、输入焦点与会话计数 |
| apps/web/src/components/home/CreationWorkspace.tsx | PASS | 会话与最近项目摘要使用真实数据 |
| apps/web/src/components/home/creationHome.css | PASS | 沿用主题令牌与原响应式断点 |
| apps/web/src/components/home/creationHomeHierarchy.test.tsx | PASS | 覆盖首页层级与可访问名称 |
| apps/web/src/components/production/ComicFinish.tsx | PASS | 显示出错镜号、剧本段落、恢复按钮和精修入口，保留原费用确认 |
| apps/web/src/components/production/comicFinish.css | PASS | 窄屏单列，播放器优先，尊重减少动效 |
| apps/web/src/components/production/useComicScreening.tsx | PASS | 费用确认、可恢复报告、切点对比、精修和二次重拍确认，按版本记录已提交 |
| apps/web/src/components/production/useStoryboardBatch.ts | PASS | 复用报价，调用方可先确认再核对待生成项 |
| apps/web/src/components/projects/projectLibrary.css | PASS | 卡片自适应、窄屏触控和栏位间距 |
| apps/web/src/lib/client/comicFinish.test.ts | PASS | 剧情冲突时不提交补帧、声音或视频请求 |
| apps/web/src/lib/client/comicFinish.ts | PASS | 建轨后和合成前复核来源，不带冲突发起批量制作 |
| apps/web/src/lib/client/comicScreening.ts | PASS | 绑定一次确认的模型与剩余调用次数，取消退出，版本变化停止 |
| apps/web/src/lib/client/deliveryAssembly.ts | PASS | 新阻断优先于旧成功状态，返回问题和有条件的修复标识 |
| apps/web/src/lib/client/diagnosticCodeText.ts | PASS | 登记七项可给用户看的剧情问题代码 |
| apps/web/src/lib/comicReview.ts | PASS | 逐镜及观众结论的枚举、状态、文字长度和重拍范围有界 |
| apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts | PASS | 随诊断类型增加三语覆盖断言 |
| apps/web/src/lib/i18n/dictionaries.ts | PASS | 中英日三种界面语言覆盖位置、诊断和恢复 |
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
| apps/web/src/lib/server/workers.ts | PASS | 影像叙事取同场上下文，重拍核实上一版和已审建议，只产生候选并继续登记质量证据 |
| docs/designs/2026-12-12-comic-crew.md | PASS | 八项技能与业务交付范围，审片费用和恢复证据 |
| docs/designs/2026-12-12-comic-finish.md | PASS | 说明范围、用户操作与中断恢复 |
| docs/designs/2026-12-12-story-continuity.md | PASS | 候选脚本与原始版本、实测差异、功能边界和修复用法 |
| docs/designs/_map.md | PASS | 补入技能与审片路径 |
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
| packages/skills/src/__tests__/loader.test.ts | PASS | 技能归属、八项约束和启用数量 |
## 反向回归对冲
beforeFrames.log 退出码 1，storage 引用首帧失败，视觉调用为 0。修复后 frames2.log 退出码 0，三帧均符合预算，两轨三次请求及恢复测试通过。workerReshoot.log 退出码 0，通过质量门后也保留已选片段。
## 内部自检
状态：DONE
最终构建和类别检查均通过，git diff --check 通过，审查 73/73。新增浏览器用例走真实页面和媒体接口，页面实测未确认的审片、旧版重拍和旧版合成都被拒绝。模拟 3 轨审片在第 1 轨后遇到 402，恢复前按 3 次剩余请求确认。第 2 轨问题暂停合成，取消不发重拍请求，再次确认只请求 1 个候选。手机上检查真实相邻视频已解码，上一镜结尾约在 2.9 秒，切换镜头组合、回到切点和 Escape 可用。人工复核后实际导出 MP4 与字幕。片长 9 秒，1080×1920 H.264 共 216 帧，AAC 与字幕均为 9 秒，抽查 1、4、7 秒的三色顺序，以及 8.85 秒的非静音尾句。
最终服务使用隔离数据根。Chrome 实看 320、390、768、1440 像素与双主题，未横向溢出。技能接口返回 8 项新技能已启用。模型回包和生成调用在测试中模拟，未发外部生成请求，真实剧情表现、角色稳定、逐字口型与实际计费未验证。构建有原有 PDF 可选 canvas 警告，SDK 提示现有 image 消息格式将来弃用，当前 JPEG 序列化已通过。
复跑从 apps/web 运行 node node_modules/vitest/vitest.mjs run creativeDocumentTasks.test deliveryAssembly deliveryTimelineWorkerAudio deliveryTrackMaster productionStep useStoryboardBatch productionStoryboardPanelLayout productionVideoTracksPanel productionCameraControl episodeSelectLayout projectLayoutWorkflow layout.integration projectHomeSettings projectListIntent projectLibraryBrowse creationHomeHierarchy CreationHomeShell.test CreationWorkspace.test skillDisplay.test designSystemDiscipline themeTokens dictionaries.test comicFinish AssetCardProcessing diagnosticCodeRegistry productionFlowLayout projectControls productionStoryboardGenerate projectLibrary storyboardDialogueAudio shotDialogueTimeline assemblyCell projectControls creationHome projectLibrary smoke trackBuild.test comicStoryContinuity.test storyboardRepair shotContinuityValidator storyboardWrite deliveryAssemblyCopy.test deliveryTimeline.test mediaMutationArchitecture.test trackCommands.test tracksRoute continuityResolver.test ffmpeg.test promoDeliveryWorkers.test comicSeriesMemory comicScreening comicReview workerVideoContinuity.test /tracks/generate/ continuityQualityEvaluator.test ownershipPolicy.test automationAdoption.integration.test promptGeneration.test promptEntryPolicy.test workerVideoPrompt mediaCandidates.test --maxWorkers=3。最终相关补测 node node_modules/vitest/vitest.mjs run comicScreening.test continuityQualityEvaluator.test comicSeriesMemory.test comicFinish.test dictionaries.test designSystemDiscipline themeTokens  ownershipPolicy.test productionFlowLayout skillDisplay.test --maxWorkers=2。另在 packages/skills 运行 node node_modules/vitest/vitest.mjs run。构建在 apps/web 运行 node ../../scripts/next-build.mjs，浏览器执行 node node_modules/@playwright/test/cli.js test --config ../../.tmp/comic-external.config.cjs，使用全新隔离目录。浏览器用例已保存在 apps/web/src/app/productionFlow.e2e.test.tsx，也可使用项目的 playwright.production.config.ts。

记录标识：2026-12-12-story-continuity
任务形态：开发

# 漫剧剧情连续性

## 入口闸门
在已跑通的单集成片路径增量开发。用户要求到 GitHub 寻找、测试、筛选并接入适合的技能，保障连续叙事。保留已有成片、审批与手动编辑。参考材料只读，不执行来历不明脚本。
D:/3.开发/Muvka，基线 af14073e 加同工作区上一轮 2026-12-12-comic-finish 已验收未提交改动，逐文件审查沿用上轮证据。CC 未找到精确项目中转，不派发。DSH v4 桌面就绪。

## 任务图
|任务|依赖|认领及写入边界|验收|状态|
|---|---|---|---|---|
|muvka-story-audit-1212|无|DSH 只读，不写文件|剧情到成片的镜序与漏镜盲点、可复用工具|DONE|
|adapt|无|Codex，GitHub 候选、独立对照、内置技能、执行及测试|真实源码与正反例|DONE|
|integration|adapt|Codex，制作、交付检查、回归、文档|连续通过，破坏时拦截并可修复|DONE|
|accept|全部|Codex，最终集成验收|隔离库复跑|DONE|
## 检查点
DSH 完成只读核查，当前项目独立新原生会话 43d5501d-f5f4-4499-a2e0-8dc136dc55cd，任务和完整回复已核，native_turn_ended。复现跨场顺序错和漏轨，原版用例失败。两组 GitHub 原脚本已离线比对，技能 100 项、共享 50 项、网页 498 项通过。生产构建正常。浏览器原流程 16 项通过，新增验收在建轨请求排查中。继续沿 integration 进行。发现制作台没有直接重排按钮，补入按用户点击修正完整轨顺序。写入边界扩至轨道 API、命令和成片页，保留素材和费用确认。
增量验证发现浏览器用例中直接请求缺少页面请求上下文，改用同源页面调用。测试首帧只有文件、没有内容版本，素材检查按设计拒绝了它。补登记真实内容散列，保留原检查。浏览器实跑已证明错误剪辑被拦、改正后抽帧顺序正确。新增显式恢复按钮后继续全量浏览器回归。

## 开发说明
改动范围（目录/文件清单）：.markgate/tasks/2026-12-12-comic-finish.md,.markgate/tasks/2026-12-12-story-continuity.md,CHANGELOG.md,apps/web/playwright.production.config.ts,apps/web/src/app/__fixtures__/comicFinishVideo.ts,apps/web/src/app/api/projects/[projectId]/tracks/route.ts,apps/web/src/app/p/[projectId]/layout.tsx,apps/web/src/app/p/[projectId]/production/finish/page.tsx,apps/web/src/app/p/[projectId]/production/page.tsx,apps/web/src/app/p/[projectId]/production/productionWorkbench.css,apps/web/src/app/p/[projectId]/projectControls.css,apps/web/src/app/p/[projectId]/skills/skillDisplay.ts,apps/web/src/app/productionFlow.e2e.test.tsx,apps/web/src/app/projects/page.tsx,apps/web/src/app/projects/projectLibraryBrowse.test.tsx,apps/web/src/components/AssetCardProcessing.tsx,apps/web/src/components/home/CreationHomeShell.tsx,apps/web/src/components/home/CreationWorkspace.tsx,apps/web/src/components/home/creationHome.css,apps/web/src/components/home/creationHomeHierarchy.test.tsx,apps/web/src/components/production/ComicFinish.tsx,apps/web/src/components/production/comicFinish.css,apps/web/src/components/production/useStoryboardBatch.ts,apps/web/src/components/projects/projectLibrary.css,apps/web/src/lib/client/comicFinish.test.ts,apps/web/src/lib/client/comicFinish.ts,apps/web/src/lib/client/deliveryAssembly.ts,apps/web/src/lib/client/diagnosticCodeText.ts,apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts,apps/web/src/lib/i18n/dictionaries.ts,apps/web/src/lib/server/comicStoryContinuity.test.ts,apps/web/src/lib/server/comicStoryContinuity.ts,apps/web/src/lib/server/comicTrackOrder.ts,apps/web/src/lib/server/creativeDocumentTasks.test.ts,apps/web/src/lib/server/creativeDocumentTasks.ts,apps/web/src/lib/server/deliveryAssemblyEntry.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.test.ts,apps/web/src/lib/server/deliveryAssemblyReadiness.ts,apps/web/src/lib/server/ffmpeg.test.ts,apps/web/src/lib/server/ffmpeg.ts,apps/web/src/lib/server/trackBuild.test.ts,apps/web/src/lib/server/trackBuild.ts,docs/designs/2026-12-12-comic-finish.md,docs/designs/2026-12-12-story-continuity.md,docs/designs/_map.md,packages/shared/src/storyboard.ts,packages/skills/library/production-skills/SKILL.md,packages/skills/library/production-skills/comic-episode-finishing/SKILL.md,packages/skills/library/production-skills/comic-story-continuity/NOTICE.txt,packages/skills/library/production-skills/comic-story-continuity/SKILL.md,packages/skills/src/__tests__/loader.test.ts

范围包含同一工作区上一轮审核过的未提交界面与成片流程。本次新增或变更为内置技能、来源和台词契约、分镜写入、排序、整集预检、用户恢复动作、三语提示与对应验收。设计和 GitHub 样本指纹见 docs/designs/2026-12-12-story-continuity.md。

## 决策记录
- 代答选 MIT 的两组规则，重写为一个幕咔内置约束。第三方脚本仅在隔离对照中使用，不随软件执行，不安装用户级插件。
- 代答以剧本叙事顺序为准，允许有依据的跳时与连续拆镜。无来源旧行不强行补标。有证据的冲突阻断，同一镜头中画面和真实表演的语义仍靠审片。
- 代答对旧轨的处理仅提供按用户点击恢复纯顺序的方案，保证完整成员和正确出处。冲突时不写入。无额外付费或数据库迁移。

## 设计符合性对照
| 编号 | 设计条目 | 实现位置 | 测试/证据 | 状态 |
|---|---|---|---|---|
| D1 | 自动注入与片段追踪 | creativeDocumentTasks、shared、comicStoryContinuity | skills、typedStory、regression2 | 通过 |
| D2 | 轨道顺序检查与恢复 | trackBuild、comicTrackOrder、PATCH tracks | before、regression2 | 通过 |
| D3 | 制作前和交付检查 | comicFinish、deliveryAssemblyReadiness、ComicFinish | regression2、order3 | 通过 |
| D4 | 合成和技能开关 | 开关读取、正式装配与下载 | finalStory、visualStory | 通过 |
| D5 | 多轨片尾声音 | ffmpeg、deliveryAssemblyReadiness | shortAudio、finishTestsLog、整集抽查 | 通过 |

## 测试层级
日志目录 .markgate/logs/2026-12-12-story-continuity/。upstream.log 是 GitHub 原版脚本同题对照。skills.log 100 通过，sharedStory.log 50 通过。regression2.log 48 文件 530 通过，按原条件跳过 1 项。typedStory.log 对结构化工具的额外断言通过。typesStory2.log、releaseStory.log 和 lintStory.log 的退出码均为 0，覆盖 Web 类型、生产构建与 34 个 TS/TSX 文件。Next 构建的 PDF 模块对可选 canvas 给出警告，漫剧测试路径不依赖它。

## 逐文件审查
| 文件 | 裁决 | 依据 |
|---|---|---|
| .markgate/tasks/2026-12-12-comic-finish.md | PASS | D1–D5 目录、任务归属和验证结果 |
| .markgate/tasks/2026-12-12-story-continuity.md | PASS | 各任务认领、验收依据、测试结果和不确定性 |
| CHANGELOG.md | PASS | 新增按剧本检查和用户主动恢复顺序的说明 |
| apps/web/playwright.production.config.ts | PASS | Playwright 外置工作区 ESM，原手动流程与成片流程同跑 |
| apps/web/src/app/__fixtures__/comicFinishVideo.ts | PASS | 隔离测试库，以内容散列登记首帧，生成真实三色 MP4 与对话样本 |
| apps/web/src/app/api/projects/[projectId]/tracks/route.ts | PASS | PATCH 保护项目边界，校验请求和过期预览，禁止传入任意排序 |
| apps/web/src/app/p/[projectId]/layout.tsx | PASS | 按项目类型及制作阶段显示成片入口并携带本集 |
| apps/web/src/app/p/[projectId]/production/finish/page.tsx | PASS | 路由复核项目类型、阶段和项目模型 |
| apps/web/src/app/p/[projectId]/production/page.tsx | PASS | 手动六步保留，空项目和视频完成后有成片入口 |
| apps/web/src/app/p/[projectId]/production/productionWorkbench.css | PASS | 步骤条响应式换行和当前步层次 |
| apps/web/src/app/p/[projectId]/projectControls.css | PASS | 顶栏及手机入口复用工作台颜色与尺寸 |
| apps/web/src/app/p/[projectId]/skills/skillDisplay.ts | PASS | 三种界面语言下显示技能名及用途 |
| apps/web/src/app/productionFlow.e2e.test.tsx | PASS | 真实合成拦截、恢复和抽帧，保留旧的首集和手动制作覆盖 |
| apps/web/src/app/projects/page.tsx | PASS | 按真实字段筛选，稳定排序，导入失败保留任务链接 |
| apps/web/src/app/projects/projectLibraryBrowse.test.tsx | PASS | 筛选、格式、排序、跳转与快捷键契约 |
| apps/web/src/components/AssetCardProcessing.tsx | PASS | 缩小时允许按钮折行，避免操作区被裁切 |
| apps/web/src/components/home/CreationHomeShell.tsx | PASS | 会话标题、输入焦点与会话计数 |
| apps/web/src/components/home/CreationWorkspace.tsx | PASS | 会话与最近项目摘要使用真实数据 |
| apps/web/src/components/home/creationHome.css | PASS | 沿用主题令牌与原响应式断点 |
| apps/web/src/components/home/creationHomeHierarchy.test.tsx | PASS | 覆盖首页层级与可访问名称 |
| apps/web/src/components/production/ComicFinish.tsx | PASS | 显示出错镜号、剧本段落、恢复按钮和精修入口，保留原费用确认 |
| apps/web/src/components/production/comicFinish.css | PASS | 窄屏单列，播放器优先，尊重减少动效 |
| apps/web/src/components/production/useStoryboardBatch.ts | PASS | 复用报价，调用方可先确认再核对待生成项 |
| apps/web/src/components/projects/projectLibrary.css | PASS | 卡片自适应、窄屏触控和栏位间距 |
| apps/web/src/lib/client/comicFinish.test.ts | PASS | 剧情冲突时不提交补帧、声音或视频请求 |
| apps/web/src/lib/client/comicFinish.ts | PASS | 建轨后和合成前复核来源，不带冲突发起批量制作 |
| apps/web/src/lib/client/deliveryAssembly.ts | PASS | 新阻断优先于旧成功状态，返回问题和有条件的修复标识 |
| apps/web/src/lib/client/diagnosticCodeText.ts | PASS | 登记七项可给用户看的剧情问题代码 |
| apps/web/src/lib/i18n/deliveryAssemblyCopy.test.ts | PASS | 随诊断类型增加三语覆盖断言 |
| apps/web/src/lib/i18n/dictionaries.ts | PASS | 中英日三种界面语言覆盖位置、诊断和恢复 |
| apps/web/src/lib/server/comicStoryContinuity.test.ts | PASS | 对白分段和顺序、漏拍重拍、过期、同槽冲突、闪回、结构化工具正反例 |
| apps/web/src/lib/server/comicStoryContinuity.ts | PASS | 剧本顺序与内容摘要、来源映射、台词和同场状态，兼容无来源旧行 |
| apps/web/src/lib/server/comicTrackOrder.ts | PASS | 从真实轨道成员计算顺序，在事务中复查后只改轨序，不改变候选 |
| apps/web/src/lib/server/creativeDocumentTasks.test.ts | PASS | 验证技能随正确任务生效，模拟原剧本被改或漏拍时拒绝 |
| apps/web/src/lib/server/creativeDocumentTasks.ts | PASS | 按场景与启用状态附加约束与索引，写入前维持已有边界并核对剧本 |
| apps/web/src/lib/server/deliveryAssemblyEntry.ts | PASS | 不存在的媒体文件不回传可用路径 |
| apps/web/src/lib/server/deliveryAssemblyReadiness.test.ts | PASS | 旧稿、其他类型、漏镜、改词与过期修复请求正反例 |
| apps/web/src/lib/server/deliveryAssemblyReadiness.ts | PASS | 按实际合成成员和整集分镜比对，错误阻断草稿和正式输出 |
| apps/web/src/lib/server/trackBuild.test.ts | PASS | 多场重复镜号的回归用例从失败转为通过 |
| apps/web/src/lib/server/trackBuild.ts | PASS | 只对新建漫剧轨按场次、镜号和 id 排序，不移动既有轨道 |
| docs/designs/2026-12-12-comic-finish.md | PASS | 说明范围、用户操作与中断恢复 |
| docs/designs/2026-12-12-story-continuity.md | PASS | 候选脚本与原始版本、实测差异、功能边界和修复用法 |
| docs/designs/_map.md | PASS | 补充剧情检查和恢复轨道的定位 |
| packages/shared/src/storyboard.ts | PASS | 可选来源字段与格式约束，无数据迁移 |
| packages/skills/library/production-skills/SKILL.md | PASS | 列出开关和启用场合 |
| packages/skills/library/production-skills/comic-episode-finishing/SKILL.md | PASS | 只读约束涵盖身份、接镜和声画时长 |
| packages/skills/library/production-skills/comic-story-continuity/NOTICE.txt | PASS | 保留两项目 MIT 许可和署名 |
| packages/skills/library/production-skills/comic-story-continuity/SKILL.md | PASS | 交代因果、角色所知、物品和台词，写入遵循宿主权限及标识 |
| packages/skills/src/__tests__/loader.test.ts | PASS | 校验两个新成员的归属和加载数量 |
| apps/web/src/lib/server/ffmpeg.ts | PASS | 仅无声底轨硬切按完整长度拼接，其他转场不变 |
| apps/web/src/lib/server/ffmpeg.test.ts | PASS | 有无分层对白的硬切及明确淡化对照 |

## 反向回归对冲
修正前的建轨和验收脚本退出码 1，生成 1、3、2，错序与改词都没有阻断，见 before.log。修复后同用例退出码 0，核对交票、过闸、上车在同集跨场并从 0 重新编号。新增反例验证漏镜、重复使用、错序、改词、跨集和过期修复。保留其他项目和旧稿对照。
最后的 ffprobe 核对发现新多镜样片的 9 秒画面伴随 8.76 秒静音底轨。定位到 deliveryAssembly 采用无声轨成片加分层混音，合成模板在硬切时仍叠化底轨 120ms，混音以该短轨时长为上限。纳入 integration 的声画完整性，组长追加 ffmpeg.ts、ffmpeg.test.ts、装配源指纹、多镜浏览器用例。目标是保留真实转场和预告片原配置，修复无声底轨的硬切拼接，复核尾音、字幕和整集时长。
首轮完整浏览器 finalStory.log 共 17 项通过。visualStory.log 和 skill.png 验证技能已在项目默认启用，320、390、768、1440 宽度实测界面，story-order.png 留存错误和恢复入口。movies.log 记录修复前 9 秒影片的音轨只有 8.76 秒。shortAudio.log 中硬切等长拼接断言退出码 1，修复后 finishTestsLog.log 51 个文件 580 项通过，1 项因为仓库根无 AGENTS.md 按原条件跳过，退出码 0。lintFinal.log 36 个 TS/TSX 文件通过。
## 内部自检
状态：DONE
修复后的生产构建 storyAudioBuild.log、类型检查 endTypes.log 和最后一轮隔离浏览器 finalAudioUI.log 的退出码均为 0。17 项浏览器测试全通过。新三镜测试第三镜加完整 3 秒对白测试音，服务器在错序时拒绝合成，页面点击按分镜顺序恢复后，下载影片的第 1、4、7 秒与三镜依次匹配。8.85 秒处仍有可解码的非静音样本，SRT 末句从第 6 秒持续到第 9 秒。moviesFinal.log 为 FFprobe 实测，H.264 1080×1920 共 216 帧，声音和视频都是 9 秒。作用域和逐文件裁决通过。没有改用户项目、提交到外部或调用收费生成服务。依赖结构化证据，不对模型逐帧、自由叙事和无索引旧行作无条件保证。
复跑 Web 测试命令为 node node_modules/vitest/vitest.mjs run creativeDocumentTasks.test deliveryAssembly deliveryTimelineWorkerAudio deliveryTrackMaster productionStep useStoryboardBatch productionStoryboardPanelLayout productionVideoTracksPanel productionCameraControl episodeSelectLayout projectLayoutWorkflow layout.integration projectHomeSettings projectListIntent projectLibraryBrowse creationHomeHierarchy CreationHomeShell.test CreationWorkspace.test skillDisplay.test designSystemDiscipline themeTokens dictionaries.test comicFinish AssetCardProcessing diagnosticCodeRegistry productionFlowLayout projectControls productionStoryboardGenerate projectLibrary storyboardDialogueAudio shotDialogueTimeline assemblyCell projectControls creationHome projectLibrary smoke trackBuild.test comicStoryContinuity.test storyboardRepair shotContinuityValidator storyboardWrite deliveryAssemblyCopy.test deliveryTimeline.test mediaMutationArchitecture.test trackCommands.test tracksRoute continuityResolver.test ffmpeg.test promoDeliveryWorkers.test --maxWorkers=3。packages/skills 下运行 node node_modules/vitest/vitest.mjs run。共享包运行 node node_modules/vitest/vitest.mjs run storyboard。浏览器在 apps/web 下使用 node node_modules/@playwright/test/cli.js test --config ../../.tmp/comic-external.config.cjs，隔离数据根每次使用新目录，测试源为 productionFlow.e2e.test.tsx、homeCreation.e2e.test.tsx。项目自带制作验收入口为 playwright.production.config.ts。

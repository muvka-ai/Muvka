# 项目创作路径索引

本表补充 [系统说明](../PROJECT_SYSTEM.md)。按用户入口追到负责落盘的模块。

|入口|事实与操作|权威实现|
|---|---|---|
|首页与项目库|会话、项目摘要、创建和恢复|CreationHomeShell、app/projects、lib/client/projects|
|项目顶栏 → 漫剧成片|选集、按缺口执行、暂停、回到精修|app/p/[projectId]/layout.tsx、production/finish/page.tsx、components/production/ComicFinish.tsx、lib/client/comicFinish.ts|
|剧本、拍摄计划、分镜|scriptEpisodes、episodeProductionWorkspaces、storyboards|episodes、creativeDocumentTasks、内置 production-skills|
|[成片页 → AI 逐镜审片](2026-12-12-comic-crew.md)|前集、镜头交接、视觉抽查、观众评审与候选重拍|comicCrew、comicSeriesMemory、comicReviewSource、comicScreening、useComicScreening、tracks/generate、workers|
|[剧情接续检查](2026-12-12-story-continuity.md)|剧本片段、分镜来源、整集轨道顺序及错序恢复|comic-story-continuity、comicStoryContinuity、comicTrackOrder、trackBuild、deliveryAssemblyReadiness、PATCH tracks|
|素材、配音和视频|任务状态和采用的候选|TaskCenter、assets、storyboards、tracks、automationPolicy|
|交付|正式预检、时间线、视频与外挂字幕|deliveryAssemblyReadiness、deliveryAssemblyEntry、deliveryAssembly、lib/client/deliveryAssembly|

页面离开后仅已入队的任务继续。若以后需要无人值守跨重启推进，再引入服务端整集调度。

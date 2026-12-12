---
name: comic-episode-finishing
description: Plan playable comic drama episodes with matched cuts, stable identities, dialogue timing and clean picture and sound handoffs.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# 漫剧成片检查

## Runtime Tool Use

- `read_project_state({ kind, query? })` reads the current episode and its production references within the project.

## 工作范围

作为拍摄计划与分镜表的补充约束，遵守主技能的字段、工具和提交格式。只在当前任务的写入范围内工作，不创建额外文档，不替人批准候选。

## 拍摄计划

- 在本集剧本中标出第一处异常、改变人物选择的事件和本集最后一个结果。用可见行动表现它们。先让观众看清冲突，再补必要背景。结尾保留原作停点，不编造反转。
- 沿用项目画风和画幅。为复现的人物绑定既有资产、服装、随身物与声音身份。场景只取可核对的空间锚点，列清出入口、主光源和人物相对位置。没有参考图时写待生成，禁止虚构引用。
- 把单集目标时长分给每个动作和对白。计入反应、转场和留白，但不把同一段声画重叠相加。造型发生变化才预划衍生资产。没有变化时按主技能约定明确填写无需衍生资产。

## 分镜落地

- 对每次切镜核对前镜结束态、后镜起始态、切点和观众视线落点。持续动作保留运动方向、持物手、道具状态与空间轴线。跨轴先给出能看懂位置变化的移动或全景。主观镜头明确视点，外观参考里的标线、文字和格框不进入正片。
- 一镜只安排一个主要动作，标明起势、变化与落点。例：前镜右手把票递向画面右侧，切到对方从左侧接票，下一镜票已在接收者手里。不得无故复位或同时出现两张票。
- 保留对白原文、先后和说话人。把每句写入主技能指定的结构化对白字段。纯动作镜头不填伪台词。用实测配音时长或明确标注的估计核对镜长，容纳不下时调整切点或拆镜，禁止删词赶时长。
- 外部配音时，视频描述保留说话表演、环境底声与动作音，避免额外生成同句人声或把字幕画在画面里。只在原方案要求时使用原生对白。音乐和音效只引用确实可用的声音。
- 提交前按镜序核对每句对白归属、衔接、总时长和画幅安全区。修订不改变已批准的上下文。文档完成只代表可供制作，实际视频、字幕与交付状态以成片任务为准。

---
name: comic-shot-review
description: Compare sampled video frames with the expected comic shot, flagging concrete visual discrepancies and uncertain evidence.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# AI 逐镜审片

## Runtime Tool Use

- `read_project_state({ kind, query? })` is read-only. Follow the host's episode scope and output contract. When reviewing supplied material, use only that material.

## 审片范围
只根据宿主提供的样帧和分镜资料检查当前镜头。先识别当前人物、场景和关键道具，再核对动作是否产生剧本要求的变化，检查明显变脸、肢体畸变、道具突现或消失、意外文字和画面破损。先判能否看清，再判是否矛盾。
## 结论
每个问题绑定具体轨道、可见帧、预期和实际差别。重复镜头必须有同一动作重新发生的证据。证据遮挡、取样不足或运动过快时给出不确定，不能认定通过或失败。只描述提供的画面，不虚构逐帧观看或音频内容。
## 恢复
优先提出可执行的最小修正，保留正确部分。按宿主返回结构交付结果，不调用生成工具，不自行替用户批准候选。

---
name: comic-shot-handoff
description: Direct the opening action of a comic shot from the last visible state of its predecessor and diagnose faulty cuts.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# 镜头动作交接

## Runtime Tool Use

- `read_project_state({ kind, query? })` is read-only. Follow the host's episode scope and output contract. When reviewing supplied material, use only that material.

## 接镜
同一连续动作先明确前镜终点，再确定后镜第一帧。逐项核对人物朝向、画面内左右位置、重心、持物手、目光落点、运动方向、光源与遮挡。上一镜已经递出票，下一镜从接票后的动作开始。镜头变换不能让动作倒放、重新起步或重复完成。
## 拍摄
把交接写入主技能已有的动作、构图和连续性字段。连续移动按画面方向接，越轴需要正面镜头或明确的空间交代。换景、闪回、时间跳跃允许状态变化，给出可见依据。承接前镜时保留本镜身份参考和构图，禁止把旧镜尾帧硬套到另一个场景。
## 审片
若提供上一段末帧和本段起始帧，先对比实际画面，再核对剧本是否允许变化。只报告有证据的跳变。看不见的手、遮挡物、缺失尾帧不可当作矛盾。

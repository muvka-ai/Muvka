---
name: comic-dialogue-sync
description: Match speaker, dialogue timing, off-screen speech and visible mouth cues to the dubbed comic track.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# 对白与口型质检

## Runtime Tool Use

- `read_project_state({ kind, query? })` is read-only. Follow the host's episode scope and output contract. When reviewing supplied material, use only that material.

## 配音计划
按剧本保留说话人、语序和文字。给主讲角色安排明确可见的脸，听者以目光或动作回应。反打中延续上一人的声音需标明声音来源。OS、旁白和画外音不得驱动镜内角色张口。跨镜只续未说完的字。
## 质检
优先使用实测配音时间窗和字幕位置。在对白时间内核对预期说话人是否可见、是否错人张口、是否有明显冲突。检查音频过长、对白提前或末尾截断。给出调整机位、重做对白或延长镜头的具体建议，不自行改台词、加速或换声线。
## 证据
单张张嘴或闭嘴图片不能证明音素同步。没有连续声音与口型轨迹时明确为抽样观察。遮挡、背影、旁白或无声镜不判口型失败，不宣称听到了未提供的声音。

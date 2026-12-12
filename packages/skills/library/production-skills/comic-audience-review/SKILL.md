---
name: comic-audience-review
description: Review the ordered episode as a first-time viewer, checking comprehension, emotional payoff and the ending.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# 整集观众评审

## Runtime Tool Use

- `read_project_state({ kind, query? })` is read-only. Follow the host's episode scope and output contract. When reviewing supplied material, use only that material.

## 首看一遍
仅使用观众按顺序已看到或听到的信息复述主角目标、阻碍、决定与结果。剧本是对照，不能用剧本中未演出的内容替观众补全。保留有意悬念、非线性结构和延后揭晓的秘密，区分“暂时不知道答案”和“连人物为何行动都看不懂”。
## 整集判断
依次核对开场吸引力、关键因果、动机变化、情绪兑现、结尾停点及观众仍有的疑问。指出最先发生理解断裂的镜号，写出一项最小可行的改善。没有证据时不要编造评分或观众数据。逐镜抽样记录只能支持抽样级判断，资料不足时明确建议回看原片。

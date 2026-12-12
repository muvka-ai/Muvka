---
name: comic-targeted-retake
description: Prepare a single bounded comic retake grounded in the failed shot, preserving accepted takes and adjacent continuity.
muvka:
  stages: [production, storyboard, video]
  roles: [planner, executor, supervisor]
  skillKind: constraint
  completion: answer
allowed-tools: [read_project_state]
execution: inject
---

# 问题镜头返工

## Runtime Tool Use

- `read_project_state({ kind, query? })` is read-only. Follow the host's episode scope and output contract. When reviewing supplied material, use only that material.

## 改拍指令
先区分素材身份、运动方向、道具交接、错人开口和镜内表演问题。给当前视频轨写一条可拍的替代动作指令，明确保留的人物外观和场景、需改正的起点、动作和最终姿势。保留正确对白、画幅、机位及前后镜衔接。不生成工具命令、链接或参数，不修改资产引用。
## 范围
如果根因是漏写剧本、错误台词、时长不足、缺少参考图或整集节奏，指向相应制作步骤，禁止把它伪装成能靠重抽解决的问题。手工复核不确定结果。每次只提一条轨的修正，绝不自动连环重试，消耗和是否采用由宿主与创作者控制。

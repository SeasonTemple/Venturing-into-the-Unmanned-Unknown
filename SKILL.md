---
name: ai-native-sdlc-guidebook
description: >
  AI-Native SDLC 全书索引。Agent 主责观测与验证闭环；人主责意图对齐与有界裁决。
  基建与软件开发分开。按环节路由子技能。
---

# Venturing into the Unmanned Unknown · 索引

## 角色与瓶颈

| 项 | 约定 |
|----|------|
| Agent | 生产与执行主体；在 harness 内推进实现，并完成观测与验证闭环 |
| harness | 模型外围运行时：循环、工具与权限、上下文、对产出的检查。Agent = 模型 + harness |
| 人 | 意图对齐；在关键节点做有界裁决（HITL） |
| 系统保证 | 可执行规格、独立检查与门禁；可否决不合格变更 |
| 瓶颈 | 独立于生成者的正确性证据，而非生成速度 |
| 执行关系 | 基建与软件开发分开。全链路可观测是自主迭代的前提。意图不依赖进程已启动 |
| 基建完成 | 最简核心链路可运行；日志、行为与失败有唯一权威访问（MCP、结构化 API 或可复现命令行均可）。能跑不证明意图可判定，也不证明性质成立 |

## 路由表

| 用户意图 | 技能 |
|----------|------|
| 定义 / 角色 / harness / 两阶段 | `ai-native-sdlc-introduction` |
| 基建 / 观测入口 / 工具与 Skill | `ai-native-sdlc-tools-skills-ecosystem` |
| 意图 / 验收 / 已知未知 | `ai-native-sdlc-intent-requirements` |
| 架构 / 契约 / 可仿真边界 | `ai-native-sdlc-design-architecture` |
| 编码实现 | `ai-native-sdlc-implementation` |
| 运行时验证 / 形式化 | `ai-native-sdlc-verification` |
| 测试 / 属性 / 回归 | `ai-native-sdlc-testing-quality` |
| 门禁 / 发布 / 回滚 | `ai-native-sdlc-integration-delivery` |
| 演进 / 复盘 / HITL | `ai-native-sdlc-continuous-evolution` |
| 清单 / 术语 / 局限 | `ai-native-sdlc-appendix` |

## 默认纪律

1. 缺意图不设计；意图不依赖进程已经启动
2. 路径所经边界缺契约，不铺开实现；改动运行中系统时走已有权威访问，不另建入口
3. 缺性质级门禁不发布
4. 修缺陷必补回归
5. 绿灯须声明已查性质与未覆盖性质
6. 门禁失败则停止；风险可上升 HITL

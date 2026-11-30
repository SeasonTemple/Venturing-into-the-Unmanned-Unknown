---
name: ai-native-sdlc-guidebook
description: >
  AI-Native SDLC 全书索引。先基建、后软件开发。Agent 为生产主体；瓶颈在正确性证据。按环节路由子技能。
---

# Venturing into the Unmanned Unknown · 索引

## 角色与瓶颈

| 项 | 约定 |
|----|------|
| Agent | 生产与执行主体 |
| 人 | 意图输入；HITL 裁决源之一 |
| 系统保证 | 可执行规格、验证/测试、CI |
| 瓶颈 | 可独立检查的正确性证据，而非生成速度 |
| 执行顺序 | 先基建构建，后软件开发（第 1–7 章）。第 8 章的基建部分先于第 1 章 |
| 基建完成 | 最精炼原型或既有真实路径可运行；日志、行为与失败有唯一权威访问，优先 MCP。按次唤起的 Agent 与持久运行的 Agent 调用同一入口。能跑不证明性质成立 |

## 路由表

| 用户意图 | 技能 |
|----------|------|
| 定义 / 角色 / 两阶段 | `ai-native-sdlc-introduction` |
| 基建 / 工具链 / 观测 MCP | `ai-native-sdlc-tools-skills-ecosystem` |
| 意图 / 验收 / 已知未知 | `ai-native-sdlc-intent-requirements` |
| 架构 / 契约 / 可仿真边界 | `ai-native-sdlc-design-architecture` |
| 编码实现 | `ai-native-sdlc-implementation` |
| 形式化验证 / 模型检查 | `ai-native-sdlc-verification` |
| 测试 / 属性 / Expect / DST | `ai-native-sdlc-testing-quality` |
| 门禁 / 发布 / 回滚 | `ai-native-sdlc-integration-delivery` |
| 演进 / HITL 纪律 | `ai-native-sdlc-continuous-evolution` |
| 清单 / 术语 / 局限 | `ai-native-sdlc-appendix` |

## 默认纪律

1. 缺基建不进入软件开发：原型或既有路径须能运行，日志与行为须有权威访问（优先 MCP）
2. 缺意图不设计；路径所经边界缺契约，不铺开实现。新行为写入已有权威访问，不另建入口
3. 缺性质级门禁不发布
4. 修缺陷必补回归
5. 绿灯须声明已查性质与未覆盖性质
6. 门禁失败则停止；风险可上升 HITL

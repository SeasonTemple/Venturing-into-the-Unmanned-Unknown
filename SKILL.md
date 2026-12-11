---
name: ai-native-sdlc-guidebook
description: >
  AI-Native SDLC 全书索引。按当前研发环节路由到对应章节子技能，核心原则为人定意图与有界裁决、Agent 主责生产与验证闭环、系统门禁独立否决。
---

# Venturing into the Unmanned Unknown · 索引

## 角色与核心约定

| 项 | 约定 |
|----|------|
| **Agent** | 生产与执行主体；在 harness 内推进实现，并通过唯一观测入口完成验证闭环 |
| **harness** | 模型外围运行时：循环、工具与权限、上下文、产出检查（Agent = 模型 + harness） |
| **人（HITL）** | 提供可判定意图，并在关键节点做有界裁决 |
| **系统保证** | 可执行规格、独立检查与硬门禁，具备独立否决权 |
| **核心瓶颈** | 独立于生成者的正确性证据，而非代码生成速度 |
| **基建与开发** | 基建与第 1 章分开：写意图不等待进程启动；进入设计与编码前须完成基建 |
| **基建完成** | 最简核心链路可运行，日志、关键行为与失败现场归口到唯一观测入口（MCP、结构化 API 或可复现 CLI 均可） |

## 路由表

| 用户意图 | 技能 |
|----------|------|
| 定义 / 角色 / harness / 基建与开发边界 | `ai-native-sdlc-introduction` |
| 基建 / 唯一观测入口 / 工具与 Skill 分层 | `ai-native-sdlc-tools-skills-ecosystem` |
| 意图 / 验收 / 非目标 / 已知未知 | `ai-native-sdlc-intent-requirements` |
| 架构 / 契约 / 类型防错 / 性能预算 | `ai-native-sdlc-design-architecture` |
| 编码实现 / 观测接入 / 自动检查沉淀 | `ai-native-sdlc-implementation` |
| 运行时验证 / 性质级证据 / 形式化 D1–D6 | `ai-native-sdlc-verification` |
| 测试分层 / 属性测试 / 差异与仿真 / 预算核对 | `ai-native-sdlc-testing-quality` |
| 四级门禁 / 证据包 / 发布与回滚 | `ai-native-sdlc-integration-delivery` |
| 故障复盘 / 根因回流 / 回归与规则清理 | `ai-native-sdlc-continuous-evolution` |
| 总门禁摘要 / 增补术语 / 反模式 / 局限 | `ai-native-sdlc-appendix` |

## 默认纪律

1. 缺意图不设计；写清意图不依赖进程先启动
2. 缺基建或契约不铺开实现；改动运行中系统走既有唯一观测入口，不另建第二套日志
3. 缺性质级门禁不发布；待合入变更不得放宽拦住自己的基线门禁
4. 修缺陷必补永久回归；同类人工纠正出现两次即沉淀为自动检查
5. 每次绿灯须声明「已查性质」与「未覆盖边界」
6. 硬门禁失败或自动修复触及熔断上限时停止，升级 HITL

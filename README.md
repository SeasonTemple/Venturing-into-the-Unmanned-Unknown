<div align="center">

# Venturing into the Unmanned Unknown  
### An AI-Native Software Engineering Guidebook

**迈向无人区：AI 原生软件工程指南**  
*短名：AI-Native SDLC Guidebook*

[![License](https://img.shields.io/badge/license-BSL%201.1-blue?style=flat-square)](./LICENSE)
[![Version](https://img.shields.io/badge/version-v0.0.5-green?style=flat-square)](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown)
[![Site](https://img.shields.io/badge/site-online-brightgreen?style=flat-square)](https://seasontemple.github.io/Venturing-into-the-Unmanned-Unknown/)

</div>

<br>

<div align="center">

Agent 负责生产与执行；模型外围的 **harness** 提供循环、工具与检查。  
生成成本下降后，卡住交付的是**正确性证据**——可执行规格、独立验证、**性质级门禁**。  
人提供意图，并在关键节点做有界裁决。

基建与软件开发分开：  
最简核心链路先跑通，日志与失败有**唯一权威访问**。  
全链路可观测，是 Agent 自主迭代的前提。  
软件开发从**可判定意图**开始。进程能启动，并不等于性质已经成立。

</div>

<br>

<div align="center">

**v0.0.5** · 方法论维护于 `main` · 正式版本以 tag 为准  
在线阅读：https://seasontemple.github.io/Venturing-into-the-Unmanned-Unknown/  
顺序真源：[`book.config.json`](./book.config.json)

</div>

---

## 章节与 Skill

| 章 | 标题 | Skill |
|----|------|-------|
| 0 | 导论 | `ai-native-sdlc-introduction` |
| 1 | 意图与需求 | `ai-native-sdlc-intent-requirements` |
| 2 | 设计与架构 | `ai-native-sdlc-design-architecture` |
| 3 | 实现 | `ai-native-sdlc-implementation` |
| 4 | 验证 | `ai-native-sdlc-verification` |
| 5 | 测试与质量保障 | `ai-native-sdlc-testing-quality` |
| 6 | 集成与交付 | `ai-native-sdlc-integration-delivery` |
| 7 | 持续演进 | `ai-native-sdlc-continuous-evolution` |
| 8 | 工具与技能生态 | `ai-native-sdlc-tools-skills-ecosystem` |
| A | 清单 / 术语 / 反模式 / 局限 | `ai-native-sdlc-appendix` |

**推荐阅读路径**

- **完整路径**：0 导论 → 1 意图 → 2 设计 → 3 实现 → **4 + 5 正确性层** → 6 交付 → 7 演进（8 贯穿）  
- **实践优先**：1 意图 → 观测与基建（第 8 章核心）→ 4–5 验证与测试 → 再回 2–3 → 6–7  
- 人对齐意图与裁决；Agent 主责观测、验证与证据

---

## 原则（摘要）

- 缺意图不设计  
- 缺契约不铺开实现  
- 基建与第 1 章分开；权威观测保持单一入口  
- 缺性质级门禁不发布  
- 可执行规格优先  
- Agent 主体 + 意图/HITL + 系统保证

---

## 快速开始（加载 Skills）

```bash
git clone https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown.git
cd Venturing-into-the-Unmanned-Unknown
# 按你使用的 Agent 环境，把 skills/ 下对应目录复制到 skills 加载路径
# 例如 Claude Code：
cp -R skills/* ~/.claude/skills/
```

---

## 许可

Business Source License 1.1 · Licensor: SeasonTemple  
详见 [LICENSE](./LICENSE)。

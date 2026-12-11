# 命名与约定

## 书名

- 完整英文名：Venturing into the Unmanned Unknown: An AI-Native Software Engineering Guidebook
- 完整中文名：迈向无人区：AI 原生软件工程指南
- 短名：AI-Native SDLC Guidebook
- GitHub 仓库：`Venturing-into-the-Unmanned-Unknown`

## Skill 与章节真源

- 章节顺序、标题与版本唯一真源：`book.config.json`
- 目录与 `name` 字段：`skills/ai-native-sdlc-<topic>/SKILL.md`，小写短横线分隔，`name` 必须等于目录名
- `description` 须以一句简短概括 + 触发场景构成（首页章节卡片与 `llms.txt` 从此提取摘要）
- 根索引 `SKILL.md` 的路由表与 `README.md` 章节表必须与 `book.config.json` 一致（由 `node scripts/validate.mjs` 强制校验）

## 章节正文约定

每章保持清晰直白、避免重复套话，一般包含：

1. 开篇定位（必要时单行注明前置条件）
2. 本阶段职责（单张人 / Agent / 系统保证表）
3. 核心原则、模型或防错手段
4. 关键工程实例（适用时）
5. 规范执行流程与质量门禁

## 文件编码与版本策略

- UTF-8 Markdown
- 指南版本与仓库 `v*` tag 对齐，同步维护 `book.config.json`、`README.md` 与 `CITATION.cff`
- 破坏性流程变更须在 `README.md` 与相关章节说明

# 第一次同行 · 运行与验证

[项目基线](outline.md) · [现场底稿](gameplay.md) · [美术基准](art.md)

## 运行边界

[正式首页](../../site/src/components/MeadowHero.astro)继续承载阅读入口。[三维巡测](../../prototypes/field-station/README.md)和二维降级地图仍跑原规则。[R1 判据](../../prototypes/field-station/admission.mjs)与[交班回放](../../prototypes/field-station/handoff.mjs)单独保留，用来复测同源证据、授权、延迟回执和撤回。

[跨设备启动说明](../../prototypes/field-station/README.md)列出了完整入口。运行时使用[试路逻辑](../../prototypes/field-station/scout.mjs)、[机器人绘制](../../prototypes/field-station/companion.mjs)和[交互](../../prototypes/field-station/together.mjs)。五张当前基线随分支保存。用 Node.js 24 在仓库根运行构建，打开生成的 `.scratch/output/field-station-together.html`。

    node prototypes/field-station/build-together.mjs
    node --test scripts/scout.test.mjs scripts/field-station.test.mjs
    node scripts/validate.mjs

## 一次试路的边界

1. createScout 初始化两条试车记录。use 接入记录、轻试和复试能力，不给新地面的真值。approach 只根据远处可见的积水和路程挑候选。未知不算通过。
2. trial 是分步执行的生成器。到场才调用 probe 获取下沉与打滑，承重时才调用 weigh。轻试后收到旧案，要在承重前再查判断。中断时丢弃未执行步骤，绕行与缺测不生成实际通过记录。人带路或明确探索可以挑战原判断，仍须通过独立承重。
3. observe 区分预判与实际，工具齐全才留下可复试读数。retain 给外来记录标明来源并去重，不写入车的亲历。state 返回副本。
4. 当前假设空间只有三个条件，即无积水、下沉不超过 3 厘米、打滑不超过 2 厘米。原判断被反例推翻且允许复试时，从简单到复杂尝试七种非空合取。候选必须解释全部正反例。没有合格候选时保留矛盾，停止自主决策。场景结果由作者设定，规则不读取地名或目的地预测结果。

这能检验有限条件下的修订和迁移。尚无开放式 Agent、自选远征目标、持久化或版本回退。新增能力应先在陌生地形给出能击败旧规则的反例，再决定是否增加传感器与规则。

## 同一辆车

浏览器用 paintVehicle 从现有原画读取右侧机器人。停在檐下时只叠加附件，避免重复绘制。到新地点后按轮廓显示箱体、双杆和轮组。placeVehicle 用接地点至地平线的距离与该镜头近景距离之比等比缩放。坐标使用同一单位，近景必须在地平线以下。比较学习前后时固定装备与机位，只有记录器、试脚、相机和正在轻试的动作影响附件显示。

[规则回归](../../scripts/scout.test.mjs)覆盖分步取样、迟到的旧案、缺失工具、冲突、迁移和原稿尺度。[对照回归](../../scripts/field-station.test.mjs)从现场底稿读取 R1 表格并检查本书链接。界面仍需浏览器独立核对小屏裁切、切回手记、叫停、保留经验和重开。自动结果与[真人体验](playtest.md)分开报告。

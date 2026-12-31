# 原野观测站 · 运行与验证

[项目基线](outline.md) · [现场底稿](gameplay.md) · [美术基准](art.md)

## 运行边界

[正式首页](../../site/src/components/MeadowHero.astro)继续承载阅读入口。[三维巡测](../../prototypes/field-station/README.md)和二维降级地图仍跑原规则。[R1 判据](../../prototypes/field-station/admission.mjs)与[交班回放](../../prototypes/field-station/handoff.mjs)单独保留，用来复测同源证据、授权、延迟回执和撤回。

[跨设备启动说明](../../prototypes/field-station/README.md)列出两个独立构建。水弯从 `bend-ui.mjs` 启动，输出 `.scratch/output/bend.html` 和 `bend-figure.html`。旧版使用[试路逻辑](../../prototypes/field-station/scout.mjs)、[机器人绘制](../../prototypes/field-station/companion.mjs)和[交互](../../prototypes/field-station/together.mjs)，输出 `.scratch/output/field-station-together.html`。五张 WebP 基线随分支保存。用 Node.js 24 在仓库根执行离线构建与检查。

    node prototypes/field-station/build-bend.mjs

    node prototypes/field-station/build-together.mjs
    node --test scripts/scout.test.mjs scripts/field-station.test.mjs
    node --test scripts/restore-field-station.test.mjs
    node scripts/validate.mjs

### 换机和本地资料

只在显式运行 `node prototypes/field-station/build-together.mjs --restore` 时调用[恢复脚本](../../scripts/restore-field-station.mjs)，按[交接说明](handoff.md)恢复并构建两个入口。缺件才通过 GitHub CLI 获取。压缩包在调用系统 tar 前核验 SHA-256。临时目录中检查数量、目录范围与已有文件的摘要，复制时禁止覆盖。没有自动运行恢复的制作脚本，也不会把技能写入用户目录。

[水弯构建](../../prototypes/field-station/build-bend.mjs)仅在旧转向和头像两张贴图都在时打入 `turn.png` 与 `portrait.png`，否则回退到单向对照。原画、修订头像、八向分层稿与动作 11 的评审链接仅在对照页按本地可用性显示。动作 11 本身是离线时间轴，未接入实时步态或默认首页。

## 檐下到水弯

车每次从 6.7 米内提取未核实的局部信号。基础强度为 1 减去距离除以 7，脉冲加 0.28。距人要去的地方不足 3 米时减 4，减少重复探查。选点只接收位置、征兆与强度，没有物件编号或事后结论。无信号时选最近的未访问探索点。距线索小于 0.86 米才核实。

在根目录执行 `node prototypes/field-station/build-bend.mjs`。独立入口为 `.scratch/output/bend.html`。[行进与探查](../../prototypes/field-station/bend.mjs)按世界坐标移动人和车，[接地反馈](../../prototypes/field-station/bend-ground.mjs)按各自的实际位移累计步距和轮距。碰壁或原地停车不会再生成脚步与轮迹。[步态](../../prototypes/field-station/bend-gait.mjs)在世界坐标固定支撑脚，普通和轻走分别以 0.68 米和 0.43 米为目标步长。换脚时才提交脚印和声音，停步收脚不推动角色。[人物绘制](../../prototypes/field-station/bend-walker.mjs)用髋、踝解算双段腿，投影后铺上[第三稿材料](../../prototypes/field-station/bend-cloth.mjs)。试作以 102 像素每米做局部近似。箱体绕握点滞后摆动，后脑和后领为推定，未使用完整动捕序列。

[四轮车](../../prototypes/field-station/bend-rover.mjs)沿已验证可通行的路径先转向、后加速。轮半径 0.174 米、轮距 0.62 米，左右轮行程按车心位移分别减、加半轮距乘转角。原地转向两侧反转，不累计前进距离。停车冻结轮角。每轮按车身朝向定位，在胎面中央和两肩取样地面高度。地面函数与水洼椭圆和草路边界共用坐标，起伏为程序估计。四个阻尼弹簧的响应合成车身升降、俯仰和横倾，斜对角高差由悬架吸收。轮胎保持接触，不模拟离地、打滑或动态土壤变形。车体正面的双舱与线缆一起从原画取样，按观察方向投影车壳、天线、悬架和胎纹。

水洼取样与[画面](../../prototypes/field-station/bend-land.mjs)共用位置。湿接触产生短时水纹，干地留下鞋印或双辙，草叶按附近压力恢复。五丛芦苇上共有八只豆娘，各有栖点、短飞和归巢时间。轻走、普通脚步、行车和原地转向的惊扰半径依次为 0.43、1.42、2.18 和 1.65 米。安静 3.2 秒后逐渐恢复。这些都是本段试玩参数，本次游玩结束后清空。环境声需手动开启。

## 松林来信

[探林规则](../../prototypes/field-station/grove.mjs)分别保存人走过的场景、车走过的场景、邻近线索和抵近核实的照片。车载影像取自对应场景图。选路只使用规则提供的局部信号，没有图像识别。旧版的过水学习仍在独立对照里。

[交互](../../prototypes/field-station/grove-ui.mjs)每 40 毫秒按经过时间推进人和车，绘制单独调度。手记、隐藏标签和夜间调谐暂停探索。自动保存只记录探索状态与已锁定的结局，中途重开需要重新调谐。[离线构建](../../prototypes/field-station/README.md)只在五张本地试稿齐备时开放入口。

## 逐迹原野

[每日调查](../../prototypes/field-station/traces.mjs)按种子安排两岸的内容和位置。现场感知与定向搜索将迹象写入共享地图。通常在 23 格内发现迹象，雾天缩至 14 格，引鸟次日增至 35 格。只有进入 3 格内才能核实，误报不计入主题进度。

选点只读公开地图，先排除范围外、已查地点和人正前往的点，再按已知迹象、能否补齐记录、天气、距离和过河代价排序。过河和试轮期间延后改道。自主任务保留出发位置，返航仍须试路。收队后只继承上次设备效果、历日摘要和去重的试路证据。调查点与主题固定，天气依次轮换，不能据此推断陌生地形中的泛化能力。

[地图规则](../../prototypes/field-station/expedition.mjs)维护 120 × 78 格河谷和两条独立队列。人按已知渡口寻路，车先选候选岸边，试脚后再决定是否压上整车。同岸按八邻域寻路，河格只在允许的渡口开放。树、屋和岩石是地图图例，未做实体碰撞。叫停销毁待执行的试验，正在过水则回到出发岸。外来记录和实际承重分别回放，轻试、通行与到访分开记录。

[地图界面](../../prototypes/field-station/survey.mjs)在前台推进，读手记、查看照片、切走和退出暂停。浏览器本地存储只用于这张地图。载入时恢复地点、足迹、发现和试车证据，不续执行未完成的派车。镜面角度每局重新选择，只有人车分别在北桩和南桩且车已停车时才能读到强度。

## 一次试路的边界

1. createScout 初始化两条试车记录。use 接入记录、轻试和复试能力，不给新地面的真值。approach 只根据远处可见的积水和路程挑候选。未知不算通过。
2. trial 是分步执行的生成器。到场才调用 probe 获取下沉与打滑，承重时才调用 weigh。轻试后收到旧案，要在承重前再查判断。中断时丢弃未执行步骤，绕行与缺测不生成实际通过记录。人带路或明确探索可以挑战原判断，仍须通过独立承重。
3. observe 区分预判与实际，工具齐全才留下可复试读数。retain 给外来记录标明来源并去重，不写入车的亲历。state 返回副本。
4. 当前假设空间只有三个条件，即无积水、下沉不超过 3 厘米、打滑不超过 2 厘米。原判断被反例推翻且允许复试时，从简单到复杂尝试七种非空合取。候选必须解释全部正反例。没有合格候选时保留矛盾，停止自主决策。场景结果由作者设定，规则不读取地名或目的地预测结果。

这能检验有限条件下的修订和迁移。尚无开放式 Agent、自选远征目标或版本回退。新增能力应先在陌生地形给出能击败旧规则的反例，再决定是否增加传感器与规则。

## 同一辆车

浏览器用 paintVehicle 从现有原画读取右侧机器人。停在檐下时只叠加附件，避免重复绘制。到新地点后按轮廓显示箱体、双杆和轮组。placeVehicle 用接地点至地平线的距离与该镜头近景距离之比等比缩放。坐标使用同一单位，近景必须在地平线以下。比较学习前后时固定装备与机位，只有记录器、试脚、相机和正在轻试的动作影响附件显示。

[规则回归](../../scripts/scout.test.mjs)覆盖分步取样、迟到的旧案、缺失工具、冲突、迁移和原稿尺度。[对照回归](../../scripts/field-station.test.mjs)从现场底稿读取 R1 表格并检查本书链接。界面仍需浏览器独立核对小屏裁切、切回手记、叫停、保留经验和重开。自动结果与[真人体验](playtest.md)分开报告。

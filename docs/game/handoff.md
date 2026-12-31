# 原野观测站交接 · 从檐下到水弯

2026-12-31 · `feat/field-station-preview` · [当前计划](outline.md) · [启动与操作](../../prototypes/field-station/README.md) · [实玩与评审记录](playtest.md)

> 换机后给新会话一句话即可　**读取 `docs/game/handoff.md`，从当前进度继续。**

**当前在评审负重行走与转身的左手，动作 11 尚未得到用户确认，暂时不接入试玩或首页。** 用户已经通过完整负重第三稿、头像对照下排和八向完整静态稿。保留这三项判断。上次圈出的是第 10 版第 470 帧，小指尖像一根向下伸出的尖刺，几根指头像平行排开的棒子。

## 新会话先做什么

1. 查看工作区和远端 `feat/field-station-preview`，保留本地改动，只在可快进时同步，再读分支上的本文。[仓库约束](../../AGENTS.md)、[项目技能](unmapped-field-station/SKILL.md)与[当前计划](outline.md)约定了目标和边界。按下节恢复资料。若只要求检查或交接，到验证完成为止。
2. 打开下表的**独立动作评审**。先对照八向原稿和第 470 帧，再用「慢放左手转向」看 432–527 帧，最后正常速度看全身。第二张截图未标帧号，「起步第 34 帧」只是相近姿态。若仍有问题，在独立副本修正并完整回放。用户没有给出新意见时，先展示现版和判断，不替用户验收。
3. 继续制作时读[美术基准](art.md)、[美术技能](field-station-art/SKILL.md)、[玩法](gameplay.md)、[工程](engineering.md)和[工程技能](field-station-engineering/SKILL.md)。保留独立试玩、首页和阅读入口、三维巡测及 R1 对照。未经用户明确同意，不把新动作接入试玩，不改首页，不合并到 `main` 或公开发布。

| 恢复后打开 | 用来判断什么 |
| --- | --- |
| `.scratch/figure-eight/motion-11/preview.html` | 全身和第 10、11 版左手同步，空格暂停，方向键逐帧。旁边的 `review.mp4` 是全段，`turn.mp4` 是半速折返 |
| `.scratch/output/bend-figure.html` | 首页人物、历史基准与场景尺度。页首可转到第三稿、修订头像、八向站姿、动作评审和分轮悬架 |
| `.scratch/output/bend.html` | 连续地面的水弯试玩。仍用较早的负重步态、转向和头像贴图。可分头探查、停车、召回、会合。正式品质尚未验收 |
| `.scratch/output/field-station-together.html` | 「第一次同行」「逐迹原野」「松林来信」的旧玩法对照。浏览器存档不随文件迁移 |

## 换电脑先恢复资料

首次克隆时执行以下命令。已有仓库同样要核对本地身份与钩子设置，提交与推送前执行仓库要求的全部检查。

```sh
git clone --branch feat/field-station-preview https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown.git
cd Venturing-into-the-Unmanned-Unknown
git config --local user.name SeasonTemple
git config --local user.email 46681958+SeasonTemple@users.noreply.github.com
git config --local user.useConfigOnly true
git config --local core.hooksPath .githooks
```

安装 Node.js 24、GitHub CLI，确保系统有 `tar`。先用 `gh auth status --hostname github.com` 核对账号。首次登录可用 `gh auth login --hostname github.com`，需要有本仓库推送权限才能读取草稿。然后在仓库根目录执行一条命令。

```sh
node prototypes/field-station/build-together.mjs --restore
```

这一步恢复 **14 + 97 份文件**，再构建水弯、人物对照和旧版入口。查看无需 npm、FFmpeg 或另装技能。仅拉取代码不会下载资料。[恢复脚本](../../scripts/restore-field-station.mjs)按附件编号和 SHA-256 校验同一仓库的两份未发布 Release 草稿。保留两份草稿及原附件，不发布、不替换、不删除。

| 草稿与目录（均在 `.scratch/` 下） | 内容 |
| --- | --- |
| `field-pines-87867d5` / `500827629` | `pines/` 五幅松林试稿，`field-references/` 三份外部参考，`field-character/` 三份人物原件和 `v16a-review/` 三份历史拆件对照 |
| `field-bend-motion11-20261231` / `505060942` | 附件 `field-bend-motion11-20261231.tar.gz` 约 84 MiB。下列四个目录共 97 份 |
| `output/` · 6 份 | 第三稿 `bend-loaded.png` 与 12 层 `bend-loaded.ora`、全身与双靴评审图、分轮悬架复查页 |
| `figure-eight/` · 74 份 | 线稿、人物设定、旧贴图、头像、八向分层原稿、动作 11 的工程和成片、第 10 版对照用源文件 |
| `bend-proof/` · 6 份 | 第三稿、头像修订、八向静态稿和悬架复查的制作脚本 |
| `field-skills/` · 11 份 | 角色动作参考和像素美术技能快照。可在新机直接读，未改全局技能目录 |

脚本先校验压缩包，再解到临时目录，核对文件数和目标文件内容。同名文件有差异会停止，保留本地修改。先把改稿另存到独立目录再重跑。资料齐全时重跑不联网，保留 `.scratch/field-handoff/` 内的压缩包还能离线补回 97 份中的缺项。若草稿不可见，检查账号与权限，或从已恢复的机器复制 `pines/`、`field-references/`、`field-character/` 和 `field-handoff/` 四个目录到新机的 `.scratch/` 后重跑。所有恢复内容留在 Git 之外。

## 人物基准与评审进度

**现行画稿**在 `.scratch/figure-eight/`。从 `review.png` 看首页与 MiniMax 线稿、Cast v02 设定的关系。以 `head-comparison.png` 下排和 `standing/field-station-eight.png` 为准。头像源是 `portrait-retouch.ora`，整身源是 `standing/standing-eight.ora`。八个方向和场景尺寸另见 `standing/angle-0.png` 至 `angle-7.png` 与 `scale-104.png`。保留暗色侧分发束、成熟面相、自然眉和下巴短须。上唇干净，领口阴影和胡须分开。废弃的轮廓试描不再参考。

**本轮动作**由腰带承托记录器，左手掌根和小指侧轻搭顶盖，其余手指向衣身放松弯曲，右手提银箱。第 11 版用单独的左手骨骼和网格处理指节、透视、袖口与衣服接触。复查重点是侧面指尖重叠、小指收拢、掌背骨点与腕袖衔接，以及全身转向时有没有抖动、拖影或单脚绕轴。详见[回放记录](playtest.md)。不要用结构检查结果代替视觉评审。

**重建只在工作副本里执行**，它会改写输出。只看评审请直接开页面。先读 `.scratch/figure-eight/motion-11/README.md`。从仓库根执行下列命令，第二行加 `--videos` 导出视频需要带 libx264 的 FFmpeg，改为 `--all` 会同时执行检查和导出。

```sh
npm install --prefix .scratch/bend-proof --no-fund --no-audit @napi-rs/canvas@1.2.1
node .scratch/figure-eight/motion-11/rebuild.mjs --check
```

动作时序和设备位置见 `rig.mjs`，指节朝向见 `hand.mjs`，左手数据在 `left-hand.json`，衣料接触和绘制见 `pressure.mjs` 与 `paint.mjs`。渲染读取八向稿的 `standing/eight.png` 和 `standing/layer-2.png`。修改分层源后同步导出对应 PNG。手部数据出处、许可与可选的原始网格提取方法见随包说明。重建现版不需要完整模型或动捕库。

技能快照入口为 `.scratch/field-skills/character-motion-from-reference/SKILL.md` 和 `.scratch/field-skills/unmapped-pixel-art/SKILL.md`。优先复用里面的动作观察、像素绘制和分层方法。旧起步案例仅作方法参考，当前评审结论以本文为准。

### 早期人物资料

先看 `.scratch/field-character/` 根目录。以下三份原件来自[历史评审记录](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/896e4d3cc55d347b5e8d04c87d5d85b89e0f2a61/docs/homepage-character-status.md)所在提交。保持原件只读，编辑时另存工作副本。

| 文件 | 可以据此判断什么 |
| --- | --- |
| `actor-front.png` | 156 × 348 身份原稿。核对脸、发型、立领、衣装、工具箱与记录器归属 |
| `actor-source.ora` | 上述身份原稿的全分辨率分层源。用支持 OpenRaster 的编辑器查看。图层含分区辅助，遮挡部分没有补画，不能直接用来制作动作 |
| `loaded-still-edit01.jpg` | 896 × 1200 负重静帧，原名为 `agy-loaded-still-edit01/candidate.jpg`。用户已确认双腿、手臂及整体人体观感正常完整。保留这一判断，不因旧的肘角、腿部重叠意见重画。该 JPEG 没有对应的原生分层工程 |

**历史试验。** 11 月 17 日留存的 v16a 拆件试验未通过，自动拆件扩展已停止。子目录中的 `p0-loaded-down.ora` 对应 `p0-loaded-down.png`，`p0-loaded-down-104.png` 用于检查场景尺度。复盘时留意记录器一侧肩膀、上臂衔接和手部握持。不要把 v16a 当作负重静帧的可编辑源。历史三维材质对照也未通过脸、立领、鞋与衣装轮廓检查。退役实验和中间过程不在本次恢复范围。

## 水弯试玩进度

[实玩记录](playtest.md)包括直达旧桩、偏向护目镜、分头查线索再会合三种走法。车按附近信号自主选点，抵近后才报告。人可以无视线索、叫停、召回，或者去接线盒会合。旧桩警告与断线脉冲能让人想改道，但四处线索固定、两种回应对回程的影响弱，尚无跨局学习和陌生玩家反馈。剧情仍是试作，先让发现改变返程判断再考虑扩图。

按 Shift 轻走或在脚边长按，对比正常走路、停车和召回时的脚印、双辙、草叶、水纹及豆娘反应。车使用差速转向，四轮各自响应硬地、草地、土路与洼地。原画未展示的侧面和轮毂仍是推定。急转的人物轮廓、远处轮胎和暗草里的接地仍待复查。西岸的断桩、排水沟和灌丛用于过渡到破网。原野白天也要有荒废与不安感，保留明亮的檐下和开阔远景。

## 从旧版带走什么

把[首页原画](../../site/public/meadow/hero-v04.webp)和[水弯试稿](../../prototypes/field-station/water-bend.webp)并排看。首页原画决定机位、光色、尺度和身份。水弯只是目的地参考，仍待评审。玩家应能自己决定去哪儿。车可以跟随、独立探路、主动回传，也能在后续探索中根据人的示范、指导书和实际经验逐步改进。

| 可回放内容 | 值得保留 | 不能据此认定 |
| --- | --- | --- |
| 第一次同行 | 人的示范、实测后改判、四轮车的身份和装备 | 点选路线已经能代替自由行走 |
| 逐迹原野 | 人车分头行动、局部线索、复查与召回 | 地图视角可以用作成品镜头 |
| 松林来信 | 车自己去核实，人可以因为照片改变路线 | 静态分景、金色落脚圈和路标切换达到了正式品质 |

三次开发者自测中，最有价值的一次是人已到听星台，车从别处传回气球照片，人主动折返回去取磁带。第二次解开同一机关后，换岔路和刻度带来的新鲜感很弱。尚无陌生玩家的独立反馈。不要先扩地图、加任务或结局。

## 下一次如何判断这段路成立

1. **檐下起步。** 从首页同一幅画出发。右侧檐下梯子左边的灰绿箱式四轮车是伙伴，路旁单杆平台留在原地。保留开阔天空、地平线、远山、草浪和小路纵深。用户已否定约 45° 的俯视像素地图。第一步不能突然切换画风或机位。
2. **途中可以改变主意。** 隐去路标后，人仍能沿路走、偏入草地、停下、折返、重新靠近水岸。人和车在同一片地面上保持位置、近远尺度、接地与遮挡。检查点包括檐柱旁、草路交界和临水旧桩。整图平移、点地名换图和移动光圈都不足以通过。
3. **车能独自发现。** 让人留在旧桩，车根据自己能感知的线索选择一处值得靠近的地方。抵近前只能报告猜测。人能看清车去了哪里，能叫停、召回、忽略发现或改道会合。换一条路线再走，检查车是否仍按固定顺序报点。
4. **实际试玩。** 分别走直达、偏离小路、途中分开再会合三种路线。记录哪个景物吸引人改变方向、车提供了什么新信息、哪里需要找按钮。再用桌面、短横屏和窄竖屏核对同一处取景。把开发者判断与首次玩家反馈分开写。

## 后续试玩交付与复盘

完成后给出新版独立入口，亲自在浏览器里操控新版跑完上述三条路线。观察隐去导航和任务提示后，玩家能否凭景物找到方向。用一次具体经历说明车发现了什么、自己为何改道或没有改道。回答走进原画的感觉是否成立、探索是否主动、车是否像有自主性的伙伴、哪次意外发现值得追寻、是否好玩且愿意再玩，以及离正式品质还差什么。

普通构建与测试均不依赖草稿权限。缺少 `figure-eight/turn.png` 或 `portrait.png` 时，水弯会明确提示回退到单向人物对照，不能用来判断完整转向。以后交接时同步本文开头的进度、入口和未完成事项。

```sh
node prototypes/field-station/build-bend.mjs
node prototypes/field-station/build-together.mjs
node --test scripts/scout.test.mjs scripts/field-station.test.mjs
node --test scripts/restore-field-station.test.mjs
node scripts/validate.mjs
```

普通构建不联网。仅检出代码能运行「第一次同行」和「逐迹原野」。本机五张场景图齐全时会额外打包「松林来信」。[探林逻辑](../../prototypes/field-station/grove.mjs)、[界面](../../prototypes/field-station/grove-ui.mjs)、[绘制](../../prototypes/field-station/grove-art.mjs)与测试已随分支保存。

## 已确认保留的三份参考

1. **雨夜铁网与红灯哨塔**（`atmosphere-20261102.jpeg`）。从 2026-11-02 的原始会话附件恢复，用户已确认就是所找的单张图。原作者和公开出处待核实。看半开的铁门、雨水反光、远处两盏红灯怎样吸引人走近。它和「松林来信」的听星台夜景是两张不同的图。
2. **草原上的废弃雷达站**（`cover-6.jpg`）。来自[原视频](https://www.bilibili.com/video/BV1u92hYcEf5/)的封面，见[当时的构图研究](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/8e921aa2c6faeb24bb2f00ec01747885c4c95e54/docs/homepage-user-video-research.md#L83-L92)。看小人物、远处设施和大片天空怎样建立尺度。作者注明“稿件勿用”。
3. **像素作品图集**（`contact.png`）。从旧调研归档恢复，含 Eastward、Hyper Light Drifter、LUNARK、REPLACED 与 SIGNALIS。结合[调研记录](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/8e921aa2c6faeb24bb2f00ec01747885c4c95e54/docs/homepage-pixel-research.md)比较光色、前后遮挡和物件辨识度。下一版仍排除约 45° 的俯视镜头。

三份参考只用于内部分析，不移用原作素材。以[首页原稿](../../site/public/meadow/hero-v04.webp)的雨后日景、人物、四轮车和镜头为准。明亮的原野也要让人意识到设施失去维护，仍有无法解释的活动。关掉文字，检查玩家是否想靠近又有些犹豫。

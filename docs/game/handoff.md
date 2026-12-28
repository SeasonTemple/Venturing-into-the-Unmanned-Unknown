# 原野观测站交接 · 从檐下到水弯

2026-12-28 · `feat/field-station-preview` · [项目基线](outline.md) · [启动与操作](../../prototypes/field-station/README.md) · [试玩记录](playtest.md)

**最新决定的「从檐下到水弯」尚未开工，目前没有这个版本的试玩。** 下次只做这一段，按正式游戏的画面、镜头和操控品质验收。正式首页、阅读入口、独立三维巡测和 R1 对照保持原样。

本次交接包括旧版玩法验证（`87867d5`）、五幅试稿、三份参考、六份人物资料及评审进度。以下三次自测都属于旧版。恢复资料没有改变角色审批状态或新版制作进度。

## 新会话从这里开始

收到「读取交接说明并继续」后，按以下顺序直接推进「从檐下到水弯」的正式品质垂直切片。无需用户重述背景或重新确认已经确定的美术方向。

1. 检查 [SeasonTemple/Venturing-into-the-Unmanned-Unknown](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown) 的 `feat/field-station-preview` 远端最新进度。尚未检出时用下方命令克隆。已有仓库先检查工作区并抓取远端更新，保留本地改动，在可快进时同步分支。重新读取分支最新的本文，按实际进度续做，不回退到旧版提交。
2. 先读[仓库约束](../../AGENTS.md)、[项目技能](unmapped-field-station/SKILL.md)和[当前计划](outline.md)。再读[玩法](gameplay.md)、[美术](art.md)、[工程](engineering.md)、[试玩记录](playtest.md)，制作时遵循[美术技能](field-station-art/SKILL.md)与[工程技能](field-station-engineering/SKILL.md)。
3. 按下节恢复全部 14 份文件，逐张查看图片，核对两份 OpenRaster 分层源的归属并阅读人物评审进度。对照首页原稿，简短说明目前进度、首段目标和技术选择，随后按用户本次授权范围执行。若只要求恢复或检查，到验证完成为止。获准制作后可以重新选择技术方案，每做完一个可操作的小段就回看原画，及时校正机位、人物和车的比例。
4. 在独立游戏入口制作，保留旧版对照和不依赖游戏进度的阅读入口。未经用户明确同意，不接入正式首页、不合并到 `main`、不公开发布。

首次克隆时执行以下命令。已有仓库同样要核对本地身份与钩子设置，提交与推送前执行仓库要求的全部检查。

```sh
git clone --branch feat/field-station-preview https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown.git
cd Venturing-into-the-Unmanned-Unknown
git config --local user.name SeasonTemple
git config --local user.email 46681958+SeasonTemple@users.noreply.github.com
git config --local user.useConfigOnly true
git config --local core.hooksPath .githooks
```

## 换电脑先恢复资料

检出 `feat/field-station-preview`，在仓库根目录使用 Node.js 24 和 GitHub CLI。用有本仓库推送权限的 GitHub 账号登录。已有登录可跳过第一行。

```sh
gh auth login --hostname github.com
node prototypes/field-station/build-together.mjs --restore
```

恢复命令从同一仓库的未发布 Release 草稿 `field-pines-87867d5`（编号 `500827629`）取得原文件。保留草稿，不发布、不删除、不替换附件。脚本按固定附件编号下载并逐份比对 SHA-256，跳过已匹配的文件。若发现同名文件内容不同，会停止且保留本机修改。各组独立校验，修复问题后原命令可重跑。

| 恢复到本机的目录 | 内容与用途 |
| --- | --- |
| `.scratch/pines/` | `mill.png` 溪口水车、`bell.png` 风铃树、`kite.png` 搁浅的气球、`dome.png` 听星台、`evening.png` 听星台夜景。五幅原始 PNG 均为「松林来信」评审试稿，尚未定稿 |
| `.scratch/field-references/` | 雨夜铁网、草原雷达站、像素作品图集。只供美术研究，均不打入离线页或首页 |
| `.scratch/field-character/` | 人物身份原稿、对应的分层源、负重静帧基准，共三份 |
| `.scratch/field-character/v16a-review/` | 未通过的拆件候选、104 像素预览、该候选的分层源，共三份。仅用于复盘 |
| `.scratch/output/field-station-together.html` | 恢复后自动构建的旧版离线页，可检查已有探索逻辑。浏览器存档不随文件转移 |

仅拉取代码不会自动恢复这 14 份文件。正常完成会依次显示 5、3、3、3 份校验通过。若草稿不可见，先用 `gh auth status` 检查账号，再核对仓库权限。也可从已恢复的工作机完整复制 `.scratch/` 下的 `pines`、`field-references` 和 `field-character`（含子目录），再运行恢复命令校验。只把五张场景图打入旧版。不要把这些恢复目录加入 Git。

## 人物基准与评审进度

先看 `.scratch/field-character/` 根目录。以下三份原件来自[历史评审记录](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/896e4d3cc55d347b5e8d04c87d5d85b89e0f2a61/docs/homepage-character-status.md)所在提交。保持原件只读，编辑时另存工作副本。

| 文件 | 可以据此判断什么 |
| --- | --- |
| `actor-front.png` | 156 × 348 身份原稿。核对脸、发型、立领、衣装、工具箱与记录器归属 |
| `actor-source.ora` | 上述身份原稿的全分辨率分层源。用支持 OpenRaster 的编辑器查看。图层含分区辅助，遮挡部分没有补画，不能直接用来制作动作 |
| `loaded-still-edit01.jpg` | 896 × 1200 负重静帧，原名为 `agy-loaded-still-edit01/candidate.jpg`。用户已确认双腿、手臂及整体人体观感正常完整。保留这一判断，不因旧的肘角、腿部重叠意见重画。该 JPEG 没有对应的原生分层工程 |

**后续评审停在完整静态角色。** 11 月 17 日留存的 v16a 拆件试验未通过，自动拆件扩展已停止。子目录中的 `p0-loaded-down.ora` 对应 `p0-loaded-down.png`，`p0-loaded-down-104.png` 用于检查场景尺度。复盘时留意记录器一侧肩膀、上臂衔接和手部握持。不要把 v16a 当作负重静帧的可编辑源。历史三维材质对照也未通过脸、立领、鞋与衣装轮廓检查。退役实验和中间过程不在本次恢复范围。

**下一次获准制作时**，先将身份原稿、负重静帧与拟交审的完整静态人物按可见人体等高对照，再看实际可见高度 104 像素时的轮廓、握持、装备、透明边缘、像素簇和场景光色。列明真实可见的差异，拿完整静态图给用户评审。人物美术、动作和首页接入均未放行，继续遵守下文的制作前置条件。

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

**人物制作有前置条件。** 用户已确认当前静态基准四肢和整体人体观感正常完整。完整静态角色仍待评审。通过前不生成动作帧或视频，不接入首页，不恢复已撤回的 `load-sequence-v01`。先完成静态角色工作并交给用户看，同时推进可行走地面、景深遮挡、草浪与水面动态、车的感知和跟随。角色未就绪时不能宣布行走体验完成。

## 新版交付与复盘

完成后给出新版独立入口，亲自在浏览器里操控新版跑完上述三条路线。观察隐去导航和任务提示后，玩家能否凭景物找到方向。用一次具体经历说明车发现了什么、自己为何改道或没有改道。回答走进原画的感觉是否成立、探索是否主动、车是否像有自主性的伙伴、哪次意外发现值得追寻、是否好玩且愿意再玩，以及离正式品质还差什么。

运行下方两条测试和验证命令并报告结果。自动检查和旧版记录不能代替新版实玩。更新本文开头的进度、复现入口和未完成事项，方便下一次直接接续。

## 如何离线复查旧版

在仓库根目录使用 Node.js 24。

```sh
node prototypes/field-station/build-together.mjs
node --test scripts/scout.test.mjs scripts/field-station.test.mjs
node scripts/validate.mjs
```

普通构建不联网。仅检出代码能运行「第一次同行」和「逐迹原野」。本机五张场景图齐全时会额外打包「松林来信」。[探林逻辑](../../prototypes/field-station/grove.mjs)、[界面](../../prototypes/field-station/grove-ui.mjs)、[绘制](../../prototypes/field-station/grove-art.mjs)与测试已随分支保存。

## 已确认保留的三份参考

1. **雨夜铁网与红灯哨塔**（`atmosphere-20261102.jpeg`）。从 2026-11-02 的原始会话附件恢复，用户已确认就是所找的单张图。原作者和公开出处待核实。看半开的铁门、雨水反光、远处两盏红灯怎样吸引人走近。它和「松林来信」的听星台夜景是两张不同的图。
2. **草原上的废弃雷达站**（`cover-6.jpg`）。来自[原视频](https://www.bilibili.com/video/BV1u92hYcEf5/)的封面，见[当时的构图研究](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/8e921aa2c6faeb24bb2f00ec01747885c4c95e54/docs/homepage-user-video-research.md#L83-L92)。看小人物、远处设施和大片天空怎样建立尺度。作者注明“稿件勿用”。
3. **像素作品图集**（`contact.png`）。从旧调研归档恢复，含 Eastward、Hyper Light Drifter、LUNARK、REPLACED 与 SIGNALIS。结合[调研记录](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/8e921aa2c6faeb24bb2f00ec01747885c4c95e54/docs/homepage-pixel-research.md)比较光色、前后遮挡和物件辨识度。下一版仍排除约 45° 的俯视镜头。

三份参考只用于内部分析，不移用原作素材。首段仍以[首页原稿](../../site/public/meadow/hero-v04.webp)的雨后日景、人物、四轮车和镜头为准。保留夜景参考不代表首段要改成夜间或末日设定。

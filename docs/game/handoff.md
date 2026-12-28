# 原野观测站交接 · 从檐下到水弯

2026-12-28 · `feat/field-station-preview` · [项目基线](outline.md) · [启动与操作](../../prototypes/field-station/README.md) · [试玩记录](playtest.md)

**最新决定的「从檐下到水弯」尚未开工，目前没有这个版本的试玩。** 下次只做这一段，按正式游戏的画面、镜头和操控品质验收。正式首页、阅读入口、独立三维巡测和 R1 对照保持原样。

本次交接覆盖旧版玩法验证（`87867d5`）、五幅试稿、三份参考和跨设备恢复工具。以下三次自测都属于旧版。已能恢复旧版不代表新版本取得了制作进展。

## 换电脑先恢复资料

检出 `feat/field-station-preview`，在仓库根目录使用 Node.js 24 和 GitHub CLI。用有本仓库推送权限的 GitHub 账号登录。已有登录可跳过第一行。

```sh
gh auth login --hostname github.com
node prototypes/field-station/build-together.mjs --restore
```

恢复命令从同一仓库的未发布 Release 草稿 `field-pines-87867d5`（编号 `500827629`）取得原文件。保留草稿，不发布、不删除、不替换附件。脚本按固定附件编号下载并逐份比对 SHA-256，跳过已匹配的文件。若发现同名文件内容不同，会停止且保留本机修改。五幅场景和三份参考分开校验、分开存放。

| 恢复到本机的目录 | 内容与用途 |
| --- | --- |
| `.scratch/pines/` | `mill.png` 溪口水车、`bell.png` 风铃树、`kite.png` 搁浅的气球、`dome.png` 听星台、`evening.png` 听星台夜景。五幅原始 PNG 均为「松林来信」评审试稿，尚未定稿 |
| `.scratch/field-references/` | 雨夜铁网、草原雷达站、像素作品图集。只供美术研究，均不打入离线页或首页 |
| `.scratch/output/field-station-together.html` | 恢复后自动构建的旧版离线页，可检查已有探索逻辑。浏览器存档不随文件转移 |

八份图片保存在 Git 历史之外。仅拉取代码不会自动下载。若草稿不可见，先用 `gh auth status` 检查账号，再核对仓库权限。也可从已有工作机按上表复制两个图片目录，再运行恢复命令校验。

本次在不含本机图片的干净检出中取回八份文件，逐份校验通过。生成的旧版 HTML 与原机逐字节一致，其中包含五幅试稿，不含三份外部参考。第二次运行没有重复下载。另用修改过的副本验证了冲突时会停止并保留修改。

## 接手时先看什么

先读[仓库约束](../../AGENTS.md)、[项目技能](unmapped-field-station/SKILL.md)、[美术基准](art.md)和[运行说明](engineering.md)。把[首页原画](../../site/public/meadow/hero-v04.webp)和[水弯试稿](../../prototypes/field-station/water-bend.webp)并排看。首页原画决定机位、光色、尺度和身份。水弯只是目的地参考，仍待评审。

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

**人物制作有前置条件。** 用户已确认当前静态基准四肢和整体人体观感正常完整。完整静态角色仍待评审。通过前不生成动作帧或视频，不接入首页，不恢复已撤回的 `load-sequence-v01`。角色未就绪时可先核对原画空间与地面关系，不能宣布行走体验完成。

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

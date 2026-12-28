# 原野观测站交接 · 从檐下到水弯

2026-12-28 · `feat/field-station-preview` · [项目基线](outline.md) · [启动与操作](../../prototypes/field-station/README.md) · [试玩记录](playtest.md)

**本次停在玩法验证。下一次只做从檐下到水弯这一段，按正式游戏的画面、镜头和操控品质验收。** 这段连续行走尚未开工。正式首页、阅读入口、独立三维巡测和 R1 对照保持原样。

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

## 如何复现当前版本

在仓库根目录使用 Node.js 24。

```sh
node prototypes/field-station/build-together.mjs
node --test scripts/scout.test.mjs scripts/field-station.test.mjs
node scripts/validate.mjs
```

打开 `.scratch/output/field-station-together.html`。干净检出能运行「第一次同行」和「逐迹原野」。[探林逻辑](../../prototypes/field-station/grove.mjs)、[界面](../../prototypes/field-station/grove-ui.mjs)、[绘制](../../prototypes/field-station/grove-art.mjs)与测试已随分支保存。只有本机 `.scratch/pines/` 中的 `mill.png`、`bell.png`、`kite.png`、`dome.png`、`evening.png` 五张试稿齐全时，构建才会额外打包「松林来信」。转移已生成的完整 HTML 可离线回放，浏览器存档不会随文件转移。五张试稿、离线包和参考图都留在 Git 之外。

## 找回的旧参考

2026-10-27 用户提供的[第六条参考记录](https://github.com/SeasonTemple/Venturing-into-the-Unmanned-Unknown/blob/8e921aa2c6faeb24bb2f00ec01747885c4c95e54/docs/homepage-user-video-research.md#L83-L92)对应[《草原上的废弃雷达站》](https://www.bilibili.com/video/BV1u92hYcEf5/)。本地旧归档索引为 `.lab/bili-research/cover-6.jpg`。小人物、远处设施和大片天空能帮助判断空间比例。作者注明“稿件勿用”，仅供构图研究。另一条[《傍晚的废墟花园》](https://www.bilibili.com/video/BV1sEpE6pEWK/)可对照环境光与道路辨识。两处参考都不改变首页原画和项目设定。

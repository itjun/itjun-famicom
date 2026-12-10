# 红白机乐园（itjun-famicom）

从 [花园王国](https://github.com/itjun/itjun-fairy-tale) 分出来的怀旧游戏仓库，收纳四款彩笔怀旧游戏（三款红白机克隆＋一款弹珠闯关）：

| 游戏 | 玩法 | 目录 |
| --- | --- | --- |
| 中国战机 | 纵向飞行射击，十区三十七个地貌段，21 场首领 | \`src/gun-nac/\` |
| 小雪人姐妹 | 双人堆雪球爬塔，50 层、七种机关 | \`src/snow-sisters/\` |
| 冒险岛 | FC《冒险岛》玩法重制，八座海岛、11 种小怪、8 位魔王 | \`src/adventure-island/\` |
| 滚滚弹珠城 | 彩笔弹珠打砖块，20 关各有独立砖阵与 13 种机关，1P/2P 同屏 | \`src/roller-pinball/\` |

花园王国那边仍然保留跳台冒险、三个小游戏和花园互动；四款怀旧游戏从 2026-12-10 起独立在这个仓库维护（滚滚弹珠城同日一并迁入）。

## 本机运行

\`\`\`bash
npm install
npm run dev        # 开发预览，默认 http://127.0.0.1:4174
npm run build      # 打包到 dist/client
npm start          # 构建并用 Electron 启动桌面版
npm test           # 跑各游戏的单元测试
\`\`\`

桌面版默认全屏启动；窗口、最大化、全屏可以在系统菜单里切换，重启后记住上次的选择。四款游戏各自独立存档，存放在本机用户数据目录。

## 素材与音效

- 高清彩笔图集由 \`scripts/build-*-art.mjs\` 从 \`docs/design/\` 里的源图生成到 \`public/<game>/\`；改源图后重跑脚本，不要手改生成物。
- 中国战机使用 FC《Gun-Nac》原版 44 条采样（\`public/gun-nac/sfx/N.ogg\`），对应表在 \`src/gun-nac/original-sfx.js\`；公开发布前要处理版权。
- 主角使用女儿的原画：\`public/assets/sister-player.webp\`（红裙姐姐）与 \`public/assets/little-player.webp\`（紫裙妹妹）。
- 滚滚弹珠城按女儿磁力画板上的双圆球小怪兽涂鸦做成，素材由 \`scripts/build-roller-pinball-art.mjs\` 生成到 \`public/roller-pinball/\`。

## 目录

- \`src/gun-nac\`、\`src/snow-sisters\`、\`src/adventure-island\`、\`src/roller-pinball\`：四款游戏本体。
- \`src/input\`：手柄与键盘输入，\`src/frame-clock.js\`：60Hz 逻辑步长，\`src/playtime.js\`：游玩时长。
- \`desktop/\`：Electron 外壳（窗口模式、托盘、GitHub Release 更新）。
- \`docs/design/\`：各游戏的设计稿与说明。

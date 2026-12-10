# 红白机乐园 开发说明

- 这是从花园王国（itjun-fairy-tale）拆出来的怀旧游戏仓库，放四款游戏：\`src/gun-nac\`（中国战机）、\`src/snow-sisters\`（小雪人姐妹）、\`src/adventure-island\`（冒险岛）、\`src/roller-pinball\`（滚滚弹珠城，2026-12-10 一并迁入）。
- 跳台冒险、三个小游戏和花园互动都在花园王国主仓库里，不要往这边搬。
- 沿用彩笔画风：素材由 \`scripts/build-*-art.mjs\` 生成到 \`public/<game>/\`，改源图重跑脚本，不手改生成物。
- 逻辑按 60Hz 推进，用 \`src/frame-clock.js\` 的时钟；不要用真实帧间隔直接位移，120Hz/144Hz 下会跑得更快。
- 存档键保持原样（\`garden-gun-nac-flight-v1\`、\`garden-snow-sisters-v1\`、\`garden-adventure-island-v1\`、\`garden-roller-pinball-v1\`），换仓库不要改键名，家人本机的进度要能接上。
- 测试用 \`node --test tests/*.test.mjs\`；读素材一律用 \`fileURLToPath\`，不要用 \`URL.pathname\`（Windows 上会变成 \`/D:/…\`）。
- 中国战机用了 FC 原版采样与武器造型，公开发布前处理版权。
- 仓库保持私有（2026-12-10 用户确认）：版权处理完之前不公开，`gh repo edit itjun/itjun-famicom --visibility public` 之前要先问用户。

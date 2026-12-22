# World Session 拾取命令 V1

## 范围与来源

新增纯函数 `collectWorldPickup(world, session, actorId)`，只处理可信 World Registry 中标记为 `pickup` 的对象。区域对象来自 `src/demo-village-region.js`，其地图与 Actor 元数据来自原创 HTML5 Demo 的 `src/demo-data.js`，**不是 `jin.swf` 提取数据**。

## 状态转移

- 要求 `schemaVersion=1` 的 World Session、有效活动区域和合法玩家位置。
- 只接受当前区域中 `kind=pickup` 的 actor ID，且玩家与对象曼哈顿距离不超过 1。
- 成功时将 actor 稳定 ID 写入 `regionStates[regionId].pickups[id].taken`，并把来源 label 加入 inventory。
- 重复领取返回 `already-collected`，不重复增加物品。
- 失败返回原 session，不修改调用方对象；本模块不读写浏览器 Storage。

## 验证

`tests/region-world-interactions.test.mjs` 覆盖成功领取、原子更新、幂等、防远距离、拒绝非拾取对象、伪造 registry/session 和输入不可变。

## 尚未声称

这不是 Canvas UI 接线、真实浏览器刷新恢复或旧引擎状态迁移。`createWorldSession` 当前仍是影子/会话数据模型；需要后续 Chromium 流程验证 UI 提示、背包显示、刷新后状态与旧引擎一致性。清心草与相关数值属于原创演示，不计入原作复刻率。

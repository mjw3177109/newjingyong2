# World session schema V1（原创演示数据）

## 目的
为后续 Canvas 接入和跨地图存档定义单一、版本化的世界状态形状。此模块不读取 localStorage，不改变现有 V2 手动存档，也不自动迁移旧存档。

## Schema
- `schemaVersion: 1`
- `activeRegionId` 与 `position`：唯一活动地图及玩家格位
- `player`、`inventory`、`flags`：跨地图共享玩家状态
- `regionStates[regionId].npcs`、`regionStates[regionId].pickups`：按地图隔离的 NPC/采集物状态

## 创建门禁
- 地图必须存在且通过现有 region validator。
- 玩家位置必须在地图范围内，不得落在墙或 NPC 格。
- 战斗/对话期间不创建可切换世界快照。
- 只接受已注册地图的 regionStates；每个分区的 npcs/pickups 必须为普通对象。
- 返回独立快照；不可克隆数据安全拒绝。

## 迁移边界
现有 `bambooSession` 只有 regionId/position，而玩家进度位于单独的 village checkpoint。调用方必须先分别通过既有解码器验证两份数据，再显式组合传入本模块；禁止仅凭 region session 推断玩家 HP、物品或任务。旧键清理须在新世界存档写入并读回验证成功之后执行。

## 验证
`tests/region-world-session.test.mjs` 覆盖 schema、区域隔离、位置/状态门禁、未知区域键及不可克隆输入。所有区域和数值均为原创演示夹具，不来自 jin.swf。

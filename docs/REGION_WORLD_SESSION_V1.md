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

## 跨地图契约
- `travelWorldSession()` 同时兼容旧式演示会话的 `regionId` 与本 Schema 的 `activeRegionId`。
- 对 V1 会话只更新 `activeRegionId` 和 `position`，保留 `schemaVersion`、玩家、背包、任务旗标及各地图状态。
- 若 V1 会话缺少 `activeRegionId`，或同时存在互相冲突的 `regionId`，拒绝转换。
- 不会在转换时添加第二个地图身份字段；调用方仍负责在持久化成功后提交返回快照。

## 迁移边界
现有 `bambooSession` 只有 regionId/position，而玩家进度位于单独的 village checkpoint。调用方必须先分别通过既有解码器验证两份数据，再显式组合传入本模块；禁止仅凭 region session 推断玩家 HP、物品或任务。旧键清理须在新世界存档写入并读回验证成功之后执行。

## 验证
`tests/region-world-session.test.mjs` 覆盖 schema、区域隔离、位置/状态门禁、未知区域键及不可克隆输入。
`tests/region-world-travel.test.mjs` 覆盖旧式会话及 V1 会话的双向转换、身份字段保持、状态快照保留和冲突身份拒绝。所有区域和数值均为原创演示夹具，不来自 jin.swf。

## 2026-12-12 schema 集成修复
审查发现 V1 创建器输出 `activeRegionId`，但早期 travel 函数只读取/写入 `regionId`，两模块不能直接组合。现已修复 travel 函数以原样保留各自 schema，并增加 V1 往返测试。此修复只证明两个纯函数契约可组合，不代表 Canvas 已接入或跨地图存档已完成。

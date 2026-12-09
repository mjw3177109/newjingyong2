# 多敌人战斗独立存档契约 V1

## 范围

本模块为原创 HTML5 多敌人遭遇提供独立、版本化的 JSON envelope。它不扩展旧版 engine.js 的单敌人 combat 精确字段，也不自动迁移或改写现有 v3 游戏存档。

## Schema

- version：固定为 1
- playerHp：1–9999 的安全整数
- encounter：必须通过 isValidMultiEnemyEncounter 的完整校验

未知字段、错误版本、非法敌人状态、非法 HP、非 JSON、超过 64 KiB 的输入均拒绝。序列化和解析返回独立快照，避免外部对象引用污染存档状态。

## API

- createMultiEnemyCombatSave(playerHp, encounter)
- serializeMultiEnemyCombatSave(save)
- parseMultiEnemyCombatSave(raw)

## 明确未实现

- 尚未接入 engine.js、combat-command-dispatcher.js 或 UI。
- 尚未写入现有本机主存档，也未定义旧 v3 → 多敌人存档迁移。
- 伤害仍不能由 UI 任意指定；正式引擎接入前必须由引擎根据玩家属性/武功规则计算。
- 测试数据完全原创，不代表 jin.swf 的人物、地图、敌人或战斗数值。

# 多敌人战斗存档恢复目录校验（2026-12-09）

## 发现

攻击网关已经调用 `isApprovedMultiEnemyEncounter()`，但 `src/multi-enemy-combat-save.js` 的独立存档解析器仍只调用通用结构校验 `isValidMultiEnemyEncounter()`。因此，伪造敌人名称、最大 HP、攻击力或未知 ID 的 JSON 虽不能直接通过攻击网关，却仍可能被保存层解析为有效遭遇，造成“保存成功、恢复后不可继续”的状态分裂。

## 本轮最小实现

- 将存档 envelope 的校验改为调用引擎目录 `isApprovedMultiEnemyEncounter()`。
- 保留当前 HP 在合法范围内变化；仅锁定目录身份及基础属性。
- 更新存档测试夹具，使用目录认可的基础属性。
- 新增测试：伪造名称、攻击力、最大 HP、未知 ID 均拒绝；合法受伤 HP 可正常恢复。
- 不改变旧版单敌人存档 schema；多敌人仍使用独立版本化 envelope。

## 证据与验证状态

- 源码修改提交：`0f437090c9435b1ffe4e80c70e9047622d48d383`
- 回归测试提交：`71839c79b26f049235bcce5cec2043da6fe4c147`
- 本次通过 GitHub Contents API 提交。当前执行环境未提供本地 Node、Chromium、Java 8/FFDec 运行器；测试必须以新 head 的 Actions 结果为准。
- 不能把此前 455/455 的历史 Node 结果当成本次提交的测试结果。

## 原作证据边界

目录中的敌人名与数值是原创试玩数据，不是 `jin.swf` 解析结果。剧情审计表目前记录已语义核实原作事件为 0；本轮没有新增原作剧情、地图、事件或战斗数值证据。FFDec 仅在 Push 工作流实际执行并成功后，才可记录为本轮探针结果；PR 工作流的 Skipped 不算成功。

## 下一阶段

1. 核验本 head 的 Node、Chromium、SWF Inventory 和 Push FFDec。
2. 让遭遇由引擎依据任务/位置状态创建，UI 不再提交完整敌人对象。
3. 将可信遭遇接入 dispatcher 和 Canvas UI；保持旧版单敌人战斗兼容。
4. 在真实 FFDec Java 8 环境继续 IF 6607 的栈来源和真假分支副作用审计；未完成前保持原作事件映射为 0。

# 多敌人遭遇可信敌人目录与网关加固（2026-12-08）

## 发现的问题

此前 `resolveMultiEnemyEngineAttack(state, encounter, targetId)` 只通过通用 encounter schema 校验传入遭遇。该 schema 检查字段、范围、ID 唯一性和回合队列，但不证明敌人名称、基础 HP、攻击力来自引擎认可的配置。调用者可构造一个结构合法、但攻击力/最大气血任意的遭遇，再交给引擎网关结算。

这属于信任边界缺口：UI/存档输入不应成为敌人基础属性的权威来源。

## 最小修复

- 新增 `src/multi-enemy-encounter-catalog.js`，定义原创试玩的引擎所有敌人目录：
  - `raider_a`：竹林试炼甲，maxHp 100，attack 2
  - `scout`：山道斥候，maxHp 20，attack 3
- 新增 `isApprovedMultiEnemyEncounter()`：先执行现有结构校验，再逐个要求 ID、名称、最大气血、攻击力与目录精确匹配。
- `resolveMultiEnemyEngineAttack()` 在进入位置/玩家存档校验与回合结算前拒绝非目录遭遇。
- 当前 HP 可以在目录最大值内变化；目录不把战斗中 HP 锁死。
- `npm run check` 纳入新模块语法检查。

## 回归测试

更新 `tests/multi-enemy-engine-gateway.test.mjs`：
- 保留合法双敌人攻击、胜利、失败、位置门禁和再战测试。
- 新增伪造敌人名称、攻击力、最大 HP、未知 ID 四类拒绝测试。
- 胜利测试改用目录认可的基础最大 HP，并将当前 HP 设为 1。

## 验证边界

本次通过 GitHub Contents API 完成源码修改与提交；本运行环境没有本地 Node/Chromium/Java 8 + FFDec 执行器。必须等待新提交的 Push Actions 和 PR Actions，不能提前声称测试通过。Push 触发的 FFDec job 若运行成功，才可记录本轮 FFDec 证据；PR 事件可能按工作流规则跳过。

## 原作证据与权利边界

本次目录中的名称与数值均是原创试玩数据，不是 `jin.swf` 解析结果。当前剧情审计表记录的已语义核实原作事件仍为 0；本次没有将任何原创敌人或战斗值映射为原作数据。未经授权不公开原始反编译脚本、台词、SWF 美术/音频，也不发布含第三方受保护剧情的商业成品。

## 下一步

1. 等待本提交 Node/Chromium/SWF Inventory/Push FFDec 验收。
2. 将目录校验纳入多敌人存档恢复入口，避免只在攻击网关校验。
3. 设计由引擎根据任务/地图状态创建遭遇的入口；UI 只发起开始请求与目标 ID。
4. 再推进统一 dispatcher 与 Canvas UI 接线。

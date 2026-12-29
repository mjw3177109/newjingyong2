# 2026-12-28 背包旧计数一致性修复

## 发现的问题

背包 v2 已将 `inventory.items.herb` 作为实际库存，但历史状态字段 `state.herbs` 仍然保留。Canvas 使用库存对象显示草药数量，旧字段则在任务奖励中继续递增。服药后如果只减少背包数量，两个字段可能产生分歧，导致旧计数不再代表真实库存。

## 最小修复

- `src/main.js`：服用止血草成功后，同步更新旧兼容字段 `state.herbs`。
- `src/game-state.js`：读取合法 v2 存档时，以经过 `validateInventory` 验证的背包数量规范化 `herbs`，不再信任重复存储的旧计数。
- `tests/game-state.test.mjs`：新增 v2 存档中旧计数与权威背包数量不一致时的恢复测试。

## 验证边界

此前提交 `ebd4e0ee953d400f06d0b436f51a032fb91c7490` 的 GitHub Actions 已成功：
- Push Chromium E2E：run 52407587285，success。
- PR Chromium E2E：run 52407593204，success。
- PR HTML5 mainline Node tests：run 52407593294，success。

上述成功结果只覆盖修复前的精确 head，不代表本报告及本轮新提交已通过 CI。新 head 的 Actions 结果必须单独核验。

## 原作数据及版权边界

本修复只涉及原创演示游戏的库存状态一致性，不读取或映射 `jin.swf` 剧情、地图、人物、道具或战斗数值。原作语义核实仍为 0 条。继续使用原创 Q 版国风美术与原创演示内容；改编和商业发行权未确认前，不发布含第三方受保护剧情的商业成品。

## 下一步

1. 对最终 PR head 运行 Node 与 Chromium 验收。
2. 将装备属性接入当前 World Checkpoint / 多敌人战斗结算，先写数据契约适配测试。
3. 在授权隔离环境中继续 FFDec Java 8 结构分析；未取得完整条件栈及独立运行时证据前，IF 6607 保持 unverified。

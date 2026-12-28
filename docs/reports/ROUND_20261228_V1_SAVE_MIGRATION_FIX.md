# 2026-12-28 V1 存档迁移修复与运行状态复核

## 本轮发现

对当前 Canvas 可玩切片的 `src/game-state.js` 与 `tests/game-state.test.mjs` 进行代码审查时发现：V1 存档迁移将 `inventory` 直接设为 `emptyInventory()`，但旧版状态仍有 `herbs` 数量字段。迁移后会保留旧 `herbs` 计数，却把它对应的可用止血草数量丢弃，造成 UI/背包状态不一致。

## 最小修复

- V1 迁移时将旧 `state.herbs` 映射为 `inventory.items.herb`。
- V1 装备槽明确初始化为空，不凭空授予新版试玩装备。
- V1 止血草数量超过当前目录堆叠上限 99 时拒绝迁移。
- V2 存档仍使用完整的 inventory 校验，不改变既有格式。

## 回归测试

新增/调整测试覆盖：
- V1 存档的旧止血草数量 3 被保留为 3。
- V1 存档不会获得青竹短剑、铁木长剑或护衣。
- V1 非法止血草数量 100 被拒绝。
- V2 背包、装备读写仍保持原行为。

## 本轮提交

- `f4052f6ab6d3f3ca9d582e881bf322ca4ec2c728`：修复 V1 止血草库存迁移。
- `498110e5f96cc5bf1a7447b8eecdaf0ee17dcc0a`：增加 V1 迁移回归测试。

分支：`feature/inventory-canvas-checkpoint-v1-20261228`；PR：#175。

## CI 状态（严格按精确 head）

对最新提交 `498110e5f96cc5bf1a7447b8eecdaf0ee17dcc0a` 查询 Push 与 pull_request Actions，查询结果暂未返回关联运行。因此本轮代码尚未取得该精确 head 的 GitHub Actions 验证；不得用之前 `f22c0ef...` 的成功运行替代本轮结果。待新 head 的 Node 与 Chromium 工作流完成后再验收。

此前 `f22c0ef...` 的自动恢复变更已分别有 Push run #52398116788 和 PR runs #52398119503 / #52398119468，均为 completed/success；这些结果仅覆盖其对应提交。

## 原始 SWF / FFDec 身份复核

本轮通过 main 分支 Contents API 重新确认：
- `jin.swf` Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`
- `FFDec/ffdec.jar` Git Blob SHA：`1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`

本轮没有重新运行 Java 8/FFDec。已有历史成功运行只能作为历史执行证据，不能冒充本轮重跑。剧情事件语义核实仍为 0；IF 6607 仍是未验证结构候选，不映射剧情。

## 下一步

1. 等待精确 head `498110e...` 的 Node 与 Chromium Actions；如无自动触发，检查 workflow 的 push / pull_request 触发路径并做最小修复。
2. 为 V1/V2 存档迁移补充真实浏览器覆盖，避免只依赖单元测试。
3. 将装备属性接入已验证的多敌人战斗引擎前，先审计 checkpoint 数据契约和适配边界。
4. 继续按证据等级审计原始脚本；不虚构地图、剧情、数值或战斗映射。

所有当前演示剧情、人物、地图、美术和数值仍为原创；不复用 SWF 美术、音频或可识别素材。改编及商业发行权利未确认前，不发布包含第三方受保护剧情的商业成品。

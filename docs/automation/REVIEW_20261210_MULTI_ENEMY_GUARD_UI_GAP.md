# 2026-12-10 群战防御 UI 接入缺口复核

## 结论

防御规则已存在于多敌人内部引擎，但不能据此称为“群战防御已接入可玩流程”。

本轮交叉读取：
- `src/multi-enemy-combat-controller.js`
- `src/multi-enemy-engine-gateway.js`
- `tests/browser_multi_enemy.py`
- `tests/browser_multi_enemy_defeat.py`
- `index.html`
- `.github/workflows/validate.yml`

## 已证实

1. `resolveMultiEnemyPlayerTurn` 接受精确的 `{type: 'guard'}` 命令，并将防御标志交给敌方阶段。
2. `resolveMultiEnemyEngineGuard(state, encounter)` 在网关层校验普通游戏状态、任务状态、遭遇白名单与玩家位置，然后调用内部 Controller。
3. 敌方阶段在防御状态下按 `ceil(damage / 2)` 计算每次来袭伤害。
4. Node 测试已有防御回合、减伤和回合推进覆盖（由动作契约记录）。

## 尚未证实 / 当前缺口

1. `tests/browser_multi_enemy.py` 的真实群战流程只通过 Canvas 点击执行攻击；没有点击防御控件。
2. `tests/browser_multi_enemy_defeat.py` 用 Canvas 攻击触发敌方反击与战败，也没有验证防御控件。
3. `index.html` 中可见的 `#guard` 位于旧的 `#combat` 单敌人操作区；仅凭这个元素不能证明群战状态下可见、可用或被路由到 `resolveMultiEnemyEngineGuard`。
4. 当前 `.github/workflows/validate.yml` 运行上述两个群战 E2E 脚本，但没有独立的群战防御浏览器测试步骤。

因此状态应准确记录为：

| 层级 | 状态 |
| --- | --- |
| 多敌人防御规则 / Controller | 已实现 |
| 多敌人防御 Engine Gateway | 已实现 |
| Node 防御测试 | 已覆盖 |
| 群战防御真实 UI 路由 | 未证实 |
| 群战防御 Chromium E2E | 未覆盖 |

## 下一步最小实现

1. 为群战 UI 增加明确的防御动作入口，复用既有 gateway；UI 不传减伤数值、敌人伤害或 HP。
2. 点击防御后断言玩家 HP 按引擎减伤规则变化、遭遇回合恰好推进一次、存档同步更新。
3. 刷新页面，验证防御后的玩家 HP、敌人状态与回合状态一致。
4. 验证防御期间敌人全灭/玩家战败边界不产生额外反击。
5. 将独立脚本加入 `.github/workflows/validate.yml`，Push 与 PR 两套 CI 都执行。

本文件只描述原创 HTML5 演示代码，不构成 `jin.swf` 原作战斗机制证据。原作剧情事件仍按 `docs/story-audit/README.md` 记录为 0 条已语义核实、0 条可映射。

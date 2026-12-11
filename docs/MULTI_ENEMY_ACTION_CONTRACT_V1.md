# 多敌人战斗动作契约 V1（实施状态复核）

状态：**攻击与防御已接入引擎网关；服药与撤退尚未接入。** 本文件根据当前开发分支源码核对，不能把未实现动作计入已完成玩法。

## 已核对的源码事实

- `src/engine.js`：正式单敌人引擎接受 `attack / guard / drink / flee`；药品恢复量受玩家 HP 上限约束。
- `src/multi-enemy-engine-gateway.js`：已导出 `resolveMultiEnemyEngineAttack`、`resolveMultiEnemyEngineGuard` 和遭遇创建入口。网关先用生产 `parseSave` 校验玩家状态，再校验批准遭遇与入口位置；攻击伤害由 `attackDamage(validated)` 计算，防御减伤由敌方阶段内部计算。
- `src/multi-enemy-combat-controller.js`：`resolveMultiEnemyPlayerTurn(snapshot, command)` 当前接受两类精确命令：内部攻击命令 `{ targetId, damage }` 与防御命令 `{ type: 'guard' }`。攻击伤害字段只供受信任的引擎网关调用；不得由 UI 或 DOM 传入。
- `src/multi-enemy-enemy-phase.js`：敌方阶段按计划队列结算；防御时每次来袭伤害按 `ceil(damage / 2)` 计算。
- `src/multi-enemy-combat-save.js`：群战存档是独立版本化 envelope，保存 `playerHp` 与批准遭遇；普通 checkpoint 仍由原引擎解析。
- `tests/multi-enemy-combat-controller.test.mjs` 与 `tests/multi-enemy-engine-gateway.test.mjs` 已有防御回合、减伤、回合推进、战败恢复与伪造遭遇拒绝的 Node 测试。
- `tests/browser_multi_enemy.py` 当前验证真实 UI 的目标选择、独立 HP、敌方反击、刷新恢复及胜利清理；**尚未覆盖防御按钮、玩家战败后的刷新生命周期或存储清理故障注入**。

## 统一命令边界

所有 UI 输入必须经过引擎网关。UI 不得提交伤害、治疗量、敌人攻击力、敌人身份或资源余额。

| action | 状态 | 规则 |
| --- | --- | --- |
| `attack` | 已接入 | UI 仅给目标 ID；网关从已验证玩家状态计算伤害。 |
| `guard` | 已接入 | UI 不传减伤数值；敌方阶段内部按规则减伤并推进回合。 |
| `drink` | 未接入 | 需校验白名单消耗品、库存、HP 缺口与数量，再执行敌方阶段。 |
| `flee` | 未接入 | 需通过引擎门禁结束遭遇，不触发反击，并可靠清理群战会话。 |

## 必须保持的不变量

1. 先用生产 `parseSave` 校验普通玩家状态，再校验遭遇白名单与动作精确字段。
2. 任何无效动作均返回拒绝结果，不消耗物品、不推进回合、不改变输入快照。
3. `attack / guard / drink` 每次最多触发一次敌方阶段；若敌人全灭则不反击。
4. `flee` 不触发敌方阶段；清理会话失败时不得假装撤退成功，且不得覆盖最后可恢复的遭遇。
5. 战败沿用现有原创演示恢复规则（村口、50 HP），清除群战会话；胜利只设置任务旗标，不在群战网关重复发放任务奖励。
6. 普通单敌人 `combat` schema 与历史存档版本保持不变；群战状态继续使用独立版本化存档。
7. 存档写入/清理失败必须显式返回失败；LocalStorage 不具备事务保证，独立备份/双槽方案需另行验证。

## 下一步最小实现顺序

1. 为已接入的 `guard` 增加真实 Chromium 按钮路径验收，检查减伤、回合推进和刷新恢复。
2. 补充真实 Chromium 玩家战败 E2E：通过测试专用、受 schema 验证的低 HP 检查点触发真实敌方回合，断言恢复位置/HP、会话清除及刷新不复活；不得暴露生产调试入口。
3. 接入 `drink`：验证库存、治疗上限、扣除一次及恰好一次敌方阶段。
4. 接入 `flee`：验证无反击、遭遇退出、会话清理与清理失败回滚。
5. 每个动作分别覆盖无效输入、胜利、战败、存档往返及旧单敌人存档兼容。

## 数据与版权边界

本契约中的动作类型、减伤规则、敌人、名称和数值均来自当前原创 HTML5 演示引擎源码，不是对 `jin.swf` 原作机制的语义认定。原作剧情事件当前仍为 0 条已语义核实记录；本文件不增加该数量。未经确认改编与商业发行权利，不发布含第三方受保护剧情的商业成品。

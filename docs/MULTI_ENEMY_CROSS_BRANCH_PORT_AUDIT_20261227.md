# 多敌人战斗跨分支移植审计（2026-12-27）

## 目的

在 PR #154 的存档回归测试修复基线上，评估既有多敌人浏览器战斗实现能否安全移植到当前 Canvas / World Checkpoint 主线。本文是源码与 CI 证据审计，不代表已完成移植。

## 当前可验证基线

- PR #154：`fix/multi-enemy-runtime-checkpoint-regressions-20261227`
- 审计基线 commit：`c5aa324c4e3803f49c287f4ff7f59de1bf664785`
- PR #154 Actions：[#52115662798](https://github.com/mjw3177109/newjingyong2/actions/runs/52115662798)
- 已读取该 run 的 Jobs：`html5-tests`、`browser-smoke`、`swf-inventory` success；`ffdec-java8-probe` skipped。
- PR #154 仍为 Draft / Open；不得把其 PR 元数据中的 `merge_commit_sha` 当成已合并证据。

## 候选实现分支

候选分支：`feat/multi-enemy-area-technique-browser-e2e-v1`

- HEAD：`0de91821a0242159d9f789c05c4199f3a31f8e56`
- 与本审计基线比较：diverged；候选侧 ahead 309、behind 66。该差异规模不适合整分支合并或直接改 PR base。
- 候选分支 Actions：[#48957088653](https://github.com/mjw3177109/newjingyong2/actions/runs/48957088653)，四个 Jobs（Node、Chromium、SWF Inventory、FFDec Java 8）均 success；运行时间为 2026-12-12。它证明候选分支当时的测试，不证明它与当前基线兼容。

## 已直接读取的候选源码证据

| 文件 | 观察到的职责 | 移植判断 |
|---|---|---|
| `src/multi-enemy-combat-controller.js` | 串联目标选择、玩家攻击、敌方阶段、失败判定和回合推进 | 可作为纯规则候选，需对齐当前状态 schema |
| `src/multi-enemy-engine-gateway.js` | 从已验证玩家状态派生伤害、校验遭遇入口、处理攻击/服药/防御/撤退 | 需逐函数移植并重做当前引擎契约测试 |
| `src/combat-command-dispatcher.js` | 将 UI 命令路由到单敌人或多敌人引擎入口 | 不可直接覆盖当前 `main.js`，需适配当前 checkpoint 写入事务 |
| `tests/browser_multi_enemy.py` | Chromium 测试进入原创遭遇、分别攻击敌人、刷新恢复 HP、击败全部敌人并清除 session | 流程可复用为验收目标；选择器、存储 key 和当前 UI 结构需重新核对 |
| `docs/MULTI_ENEMY_ENGINE_INTEGRATION_GAP_V1.md` | 记录旧单敌人引擎与多敌人模型之间的 schema / 状态所有权差异 | 作为迁移风险清单，不替代当前代码审计 |

## 当前基线的阻断点（已读取 PR #154 head 源码）

- `src/main.js` 将恢复的 `encounter` 保留在内存和 checkpoint 路由中，但 `update()`、`combatAction()`、移动及交互入口仍在 encounter 存在时锁定操作。
- 当前 `src/engine.js` 的旧战斗状态仍采用单敌人 `enemyHp / enemyMaxHp / guard` 精确 schema。
- 当前 `src/multi-enemy-battle.js` 只提供遭遇创建、目标选择与单次命中等纯函数；尚未接入完整引擎回合事务、胜负结算和浏览器按钮。
- 因此“存档可恢复”不等于“玩家可继续战斗”。当前版本应继续 fail closed，不能移除 encounter 锁而没有完整引擎提交路径。

## 建议的最小移植顺序

1. 仅移植纯回合控制器及其单测，明确输入/输出 schema，不改 `main.js`。
2. 移植 engine gateway，验证玩家 HP、装备伤害、药品消耗、敌方阶段与失败恢复均由引擎拥有；拒绝由 UI 提供伤害数值。
3. 将 dispatcher 接入当前唯一 World Checkpoint writer，保证每个完整回合只提交一次；存储失败时不得发布内存状态。
4. 最后接 Canvas 目标选择和按钮，再把 Chromium 测试改为当前唯一存储 Key 与当前 HTML DOM。
5. 每个小 PR 都必须在当前基线上触发 Node + Chromium；Push 触发 FFDec Java 8 时单独记录，PR 事件 skipped 不得记作通过。

## 原作证据与权利边界

当前 `docs/story-audit/README.md` 仍记录原作剧情事件 0 条。SWF 标签计数、IF 结构、FFDec 导出成功及原创 Demo 敌人/HP/伤害值均不是原作剧情或战斗数值证据。不得把候选分支的原创敌人 roster 或剧情演示映射为 `jin.swf` 原作事件。

所有移植测试继续使用原创角色、敌人、名称和数值。原 SWF 美术、音频和可直接识别素材不进入 HTML5 资产。未确认改编与商业发布权利前，不发布含第三方受保护剧情的商业成品。

## 结论

候选分支已有可复用的多敌人规则、引擎 gateway、命令 dispatcher 与 Chromium E2E，但与当前 PR #154 基线存在 309/66 commit 分叉。安全路径是按纯规则 → 引擎 gateway → checkpoint 事务 → Canvas UI 的顺序小批量移植，而不是整分支合并。
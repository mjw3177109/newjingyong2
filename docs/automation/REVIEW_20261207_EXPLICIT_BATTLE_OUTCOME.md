# 2026-12-07：引擎显式战斗结果接口

## 本轮问题
此前 UI 分发器通过固定气血值、复活坐标与持久任务旗标推断战斗终局。该推断将战斗规则与当前原创演示检查点绑定，不适用于未来不同地图、复活点或多敌人战斗。

## 最小实现
- `src/engine.js` 新增引擎拥有的 `battleTurn(state, action)`，返回 `{ state, outcome }`。
- 引擎在实际分支内产生 `continue`、`victory`、`defeat`、`fled`；非法/不允许的行动返回 `rejected`。
- 保留原 `battle(state, action)` 状态快照接口，内部委托给同一状态转换函数，避免旧调用方迁移。
- `src/combat-command-dispatcher.js` 只转发引擎 outcome，不再读取 HP=50、坐标 (5,8) 或 `banditBeaten` 推断结局。
- 新增 `tests/battle-turn-outcomes.test.mjs`，覆盖继续、胜利、战败、逃跑、旧接口兼容、非法行动。

## 验证状态
- 已提交到 `fix/technique-settlement-state-gates-v1`。
- 本轮执行环境可读取/写入 GitHub 文件，但没有仓库工作树与 Node/Chromium/FFDec 运行环境；因此本地测试未执行。
- 提交后立即查询 Actions 尚未返回该 SHA 的 Push/PR 运行记录；必须等待 GitHub Actions 结果，不能标记测试通过。

## 范围与边界
以上全部属于原创 HTML5 演示战斗系统，不是从 `jin.swf` 解析出的原作战斗规则或数值。未改动 `main`、`jin.swf` 或其他仓库。PR #6 继续保持 Draft。

## 下一步
1. 验证新 Node 测试和全部既有测试。
2. 检查 Chromium 冒烟，确认 UI 的旧调用路径仍正常。
3. 核验 Push 与 PR 两套 SWF Inventory / FFDec Java 8 作业。
4. CI 全绿后，再将事件触发与战斗终局接通；原作剧情映射仍需独立语义证据及权利核验。

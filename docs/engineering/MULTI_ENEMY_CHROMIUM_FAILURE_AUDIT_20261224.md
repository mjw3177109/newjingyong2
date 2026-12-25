# 群战 Chromium 回归失败审计（2026-12-24）

## 本轮结论

PR #118 当前不能验收。Push run `51686259959` 与 PR run `51686265071` 均为 `completed/failure`。失败集中在 Chromium 的独立三敌人群战场景；Node、SWF Inventory、FFDec Java 8 均成功。

## CI 证据

- Push run: https://github.com/mjw3177109/newjingyong2/actions/runs/51686259959
- PR run: https://github.com/mjw3177109/newjingyong2/actions/runs/51686265071
- Push jobs: `html5-tests=success`, `swf-inventory=success`, `ffdec-java8-probe=success`, `browser-smoke=failure`.
- PR jobs: `html5-tests=success`, `swf-inventory=success`, `ffdec-java8-probe=success`, `browser-smoke=failure`.
- Browser log: `tests/browser_multi_enemy.py` line 156; `remaining[scout].hp < previous_scout_hp` failed with `scout target received no independent damage`.
- 同一浏览器作业中，主流程、竹径手动存档、村庄拾取及 World Session reload/冲突拒绝测试均输出 PASS。

## 代码审计范围

只读核对 PR #118 head 的 `tests/browser_multi_enemy.py`、`src/multi-enemy-battle.js`、`src/multi-enemy-combat-controller.js`、`src/multi-enemy-engine-gateway.js`、`src/multi-enemy-encounter-catalog.js`、`src/multi-enemy-round.js`、`src/multi-enemy-enemy-phase.js`、`src/main.js`。

可确认事实：

1. Canvas 点击坐标映射到三个固定目标中心：raider (625,118)、scout (835,118)、archer (730,118)，命中半径 43。
2. 点击入口把目标 ID 交给 multiEnemyAttack，再由 engine gateway 校验任务状态、对话状态、邻接距离及批准的原创 demo roster。
3. 战斗 controller 先选择目标、应用伤害，再执行敌方阶段并进入下一轮。
4. 失败发生在 scout 首次命中、raider 命中、刷新恢复之后的 scout 后续攻击循环。日志只证明该次点击后持久化 HP 未下降；尚不足以唯一确定是命中区域、回合状态、恢复状态还是攻击命令被拒绝。

## 不应采用的伪修复

- 不删除断言或改成“点击后 session 仍存在”。
- 不放宽到 HP 不变也算成功。
- 不直接改敌人 HP/伤害数值迎合测试。
- 不宣称这是 jin.swf 的原作战斗规则；当前三敌人 roster 是原创 demo 数据。

## 下一步可验证定位

1. 每次点击前后记录 canvas bounding box、目标局部坐标、activeEnemyId、scout HP、玩家 HP、toast 文本及 session 原始字节哈希。
2. 将“点击命中/命令被拒绝/命中后被击败清档/存档未更新”分成独立结果。
3. 为点击事件增加测试可读的非权威诊断输出；不得由测试直接改写战斗状态。
4. 在真实 Chromium 中分别验证刷新前后对同一目标的单次攻击，再恢复完整三敌人胜利流程。
5. 修复生产逻辑或测试坐标必须以捕获到的事件证据为依据，并保留 HP 独立变化断言。

## 原作取证边界

仓库剧情审计表当前仍记录：原作语义核实事件 0 条、HTML5 对应映射 0 条。SWF 结构统计、FFDec 导出成功和本原创群战 CI 均不能替代原作脚本语义验证。原始剧情、地图、战斗数值不得据此推断。

## 权利与发布边界

本分支只新增工程审计文档，不包含 SWF 反编译源码、原作对白、原始美术或音频。未确认改编及商业发行权利前，不发布含第三方受保护剧情的商业成品。

## 2026-12-25 01:24 UTC：PR #119 最新复验补充

- Run: https://github.com/mjw3177109/newjingyong2/actions/runs/51701229843
- Head: `e26f2359c1a2cd903ad06a519fb79c83780d73d4`
- Jobs: `html5-tests=success`、`swf-inventory=success`、`browser-smoke=failure`、`ffdec-java8-probe=skipped`。
- 浏览器作业中 NPC Canvas 点击、Canvas 草药拾取与刷新、旧 World Session 恢复均成功；多敌人目标攻击步骤失败，后续群战 E2E 步骤因此 skipped。
- 原始失败诊断：`target=scout`；`before_active_enemy=raider_a`；`after_active_enemy=raider_a`；`before_scout_hp=8`；`after_scout_hp=8`；玩家 HP 前后均为 82；`toast=""`；Canvas CSS rect 为 951.14×570.67，内部画布为 900×540。
- 这组数据不能证明战斗引擎拒绝攻击：目标点击后没有 toast，也没有 activeEnemyId/HP 变化，优先怀疑 Canvas 点击没有进入目标分支或被页面层级/坐标路由截断；仍需捕获点击事件的 clientX/clientY、换算后的逻辑坐标、事件目标及 canvas 命中测试。
- FFDec 本次为 skipped，不计入本轮成功；SWF Inventory 成功只证明结构索引/IF 6607 静态证据步骤完成，不证明剧情语义。
- 原作语义事件数仍为 0，IF 6607 的条件栈来源与真假路径效果仍 unknown。
## 2026-12-25 03:24 UTC：诊断监听器生命周期缺陷与修正

- PR run [#51708195165](https://github.com/mjw3177109/newjingyong2/actions/runs/51708195165) 的 Chromium 仍在 `tests/browser_multi_enemy.py:199` 失败；Node 与 SWF Inventory 成功，FFDec Java 8 skipped。
- 原始 Chromium 日志显示 `captured_canvas_click=null`。复查测试代码后确认：监听器只在首次 `page.goto()` 后安装；随后 `page.reload()` 会销毁旧 document 与其监听器，测试却没有在新 document 重新安装。因此 `null` **不能**证明点击未抵达 Canvas，之前把它作为页面点击路由异常线索的推断不成立。
- 已修正 `tests/browser_multi_enemy.py`：抽出 `install_canvas_click_capture(page)`，并在刷新后重新安装监听器；该监听器仅记录真实 click 坐标、逻辑坐标、targetTag 与 isTrusted，不修改游戏状态。
- 新提交：`61094fb60593778f2c90fd0836a7f0b0a3d0ed82`。修复的是诊断工具自身的生命周期缺陷，不宣称已修复群战生产逻辑。下一次 Chromium 运行应能给出刷新后点击的有效事件记录；再据此判断 Canvas 命中、目标命令派发与战斗状态。
- 本轮实际 FFDec job 为 skipped，不计成功；SWF Inventory 成功仍只代表 source-free 静态结构检查。
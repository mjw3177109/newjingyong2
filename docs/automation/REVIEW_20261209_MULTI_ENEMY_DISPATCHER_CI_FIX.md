# 2026-12-09 多敌人分发器 CI 失败修复记录

## 仓库基线
- 仓库：mjw3177109/newjingyong2
- 目标分支：feat/multi-enemy-battle-core-v1
- main：f960b9a7405faca04ca313606ab1b236d85ed4bf
- PR：#7，Open / Draft；base 为 fix/technique-settlement-state-gates-v1
- 本轮不修改 main、不合并 PR。

## 发现的问题
PR Actions #48259582032 的 `html5-tests` 失败：459 项中 458 通过、1 失败。失败用例为 `dispatcher routes an ID-only target to the engine-owned multi-enemy gateway`，测试断言玩家 HP 为 95，实际结果为 88。

## 根因与最小修复
批准遭遇包含两名存活敌人，敌方阶段按规则执行两名敌人的反击；测试只按单一敌人的旧预期计算玩家 HP。检查 `src/multi-enemy-engine-gateway.js`、`src/multi-enemy-combat-controller.js`、`src/multi-enemy-enemy-phase.js` 后，未发现此处应修改引擎逻辑的证据。

测试修复经历了两次 CI 观察：首个修复运行在合并测试环境中报告 88，但随后提交的运行报告 95。检查当前分支的 `multi-enemy-turn-plan.js` 与 `multi-enemy-enemy-phase.js` 后，确定现有队列只让当前回合队列中的活敌人各行动一次；本分支的实际计划伤害为 2 + 3 = 5。因此最终断言应为玩家 HP 95、`damageTaken === 5`。当前最终测试文件：
- 玩家 HP 断言为 95；
- `damageTaken === 5`；
- 保留目标敌人 HP、命令入口、输入不可变断言。

中间提交：`6babfd315e8f0cf9483d1f5fe4e00f573efe09dc`；最终校正提交：`bcf26d1eea11b70dd9602974049a39deeef4f293`。

## 失败运行的完整验收状态
Actions #48259582032：
- html5-tests：failure，458/459，唯一失败为上述过时断言；
- browser-smoke：success；
- swf-inventory：success；
- ffdec-java8-probe：skipped（PR 事件工作流策略）。

不得将该运行描述为全绿。修复提交之后的新运行结果待核验。

## SWF 与剧情证据边界
`jin.swf` 在 main 的历史结构证据包括 DoAction 2468、FrameLabel 243、DefineSprite 372；这些是结构统计，不是剧情语义。剧情审计表 `docs/story-audit/README.md` 仍为 0 条已语义核实原作事件。当前执行环境没有本地 Java 8 + FFDec CLI；本轮未重新导出原始脚本，也未新增地图、剧情、事件、数值或战斗原作映射。不得把原创演示敌人/数值计入原作复刻进度。

## 下一阶段
1. 等待提交 6babfd3 的 PR 与 Push Actions。
2. 取得完整 Node/Chromium/SWF Inventory 结果；由 Push 事件工作流核实 FFDec Java 8 探针是否实际执行。
3. 再推进 main.js 的多敌人遭遇创建与 Canvas 目标选择，不把 dispatcher 单测当作浏览器可玩验收。
4. IF 6607 仍需条件栈来源与真/假分支效果的独立证据；未完成前不登记原作剧情事件。

## 后续 CI 观察
- 修复提交 `6babfd3` 的 Actions #48269736516 仍失败：当前日志断言期望 88、实际 95，证明上一轮把首个失败结果简单推广为固定 12 点伤害并不正确。
- 已检查当前分支的 `multi-enemy-turn-plan.js`：伤害计划按 `turnQueue` 中敌人 ID 逐个生成；`multi-enemy-enemy-phase.js` 逐项应用。因此在当前两敌人完整队列中，计划伤害为 2+3=5，正确结果为 HP 95、damageTaken 5。
- 最终校正提交 `bcf26d1` 已推送，等待新 Actions 验证。不得在新运行完成前声称通过。

### 第二次 CI 暴露的独立断言问题
提交 `bcf26d1` 的 Actions #48269837777 仍在 Node 作业失败，日志定位为目标敌人 HP 断言：测试期待 90、实际 88。原因是引擎 `attackDamage(validated)` 对当前玩家状态计算出 12 点攻击伤害；这与敌方回合给玩家造成的 5 点伤害是两个不同方向的数值。最终测试断言更新为：玩家 HP 95、damageTaken 5、目标敌人 HP 88。修复提交 `9d0f9283a56ded7c4886d32d9c30f778b652ba05` 已推送，等待 CI。若再失败，必须按日志逐项定位，不凭推测修改战斗规则。

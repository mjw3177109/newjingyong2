# 2026-12-07 统一战斗命令分发器交付记录

## 范围
本次只整合原创 HTML5 演示战斗的 UI 命令入口，不声称恢复或复刻 `jin.swf` 的战斗数据。

## 发现
此前 `src/main.js` 分别调用 `battle()` 与 `battleTechnique()`。普通攻击/防御/服药/逃跑和武功攻击因此由两个 UI 分支处理；胜负旗标、存档事件标记和进度更新也在 UI 层重复编排，增加行为分叉风险。

## 最小实现
- 新增 `src/combat-command-dispatcher.js`，以 `{type:'action', action}` 或 `{type:'technique', techniqueId}` 接收命令。
- 统一返回 `{state, progression, outcome}`；非法命令返回 `null`。
- 普通动作仍委托正式引擎 `battle()`；武功仍委托 `battleTechnique()`，没有把结算规则移到 UI。
- `src/main.js` 的普通战斗和武功入口都改走同一分发器，并共用一次结果提交/胜利事件处理。
- `package.json` 静态检查增加新模块的 `node --check`。
- 新增 `tests/combat-command-dispatcher.test.mjs`，覆盖统一返回契约、普通攻击胜利、逃跑、武功胜利、非法命令和非战斗状态拒绝。

## 证据与验收状态
- 新增分发器提交：`ec764d198a150240a9ea969a1383887f7b44067d`
- 新增测试提交：`1f5b752b27b0158d54c2c5ebb1fb87f450b240d3`
- UI 接线提交：`cf70d60373dcf7dafba1fe759d6450c9f78ad5cf`
- 静态检查配置提交：`5ecf5d7391c2daaa2e3fc9c2867e572a7ab95de1`
- 移除 UI 对底层战斗函数的直接导入：`e284c7d5cbcc68eb32991f6ad5bdf39d4fe7c345`
- 修正防御回合测试：防御在对手反击后会被消耗，测试现断言敌方伤害为 3 且 guard 回到 false：`f31e9a2dbfb5adb5d417128ce5dabcbe01c29e83`
- 上述提交已位于 `fix/technique-settlement-state-gates-v1`；PR #6 head 已更新到最后一个 SHA，仍为 Open / Draft。
- 本次对最终 SHA 查询 Push 与 pull_request Actions，两个查询当前均返回空运行列表。因此本次新增 Node/Chromium/FFDec 结果均为**待线上验收**，不报告本地通过（本轮未在本地执行 npm）。
- 历史的 405/405 Node、Chromium、SWF Inventory、FFDec Java 8 成功记录仅属于之前提交，不替代本次验收。

## SWF 与剧情边界
- 本轮没有下载或重新运行 FFDec；仅复核开发分支的 `docs/story-audit/README.md`。
- 审计表列出的 DoAction 2468、FrameLabel 243、DefineSprite 372 是结构统计，不是剧情事件。
- 当前表中原作语义核实事件仍为 0；IF 6607 的条件栈、变量语义、真假分支副作用、地图/NPC 归属及战斗数值仍未知。
- 不使用 SWF 原始美术、音频或可直接识别素材；不把原创演示数据标注为原作数据。

## 下一步
1. 验收本提交的 Node 与 Chromium 测试，再确认 SWF Inventory 与 FFDec Java 8 是否实际执行。
2. 若回归通过，补充战斗状态机的终局与回合语义测试，尤其是防御、服药、连续命令和战败/逃跑。
3. 之后将剧情事件条件/效果做成独立、可测试的原创事件 DSL；原作映射必须等待可复核语义证据与权利审查。
4. 保持 PR Draft，不修改 main。

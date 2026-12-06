# 武功系统正式引擎集成阻断清单（2026-12-06，复核版）

## 本轮实时审计锚点

- 仓库：`mjw3177109/newjingyong2`
- 默认分支 main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`（未修改）
- 开发分支：`feature/demo-technique-progression-v1`
- 开发分支 HEAD：`53cfe601dd7d76276e07a8f0dd92186783dc6ce2`
- PR：[#4](https://github.com/mjw3177109/newjingyong2/pull/4)，open / draft，46 commits ahead、0 behind PR base
- 其他开放 PR：#1、#2、#3，均保持 Draft
- 本轮未改 main，未触碰其他仓库或定时任务。

## 本轮 Actions 验收

HEAD `53cfe60` 的 Push run [47703500073](https://github.com/mjw3177109/newjingyong2/actions/runs/47703500073) 与 PR run [47703505422](https://github.com/mjw3177109/newjingyong2/actions/runs/47703505422) 均 completed / success。两次运行的四项 Job 均成功：

- `html5-tests`
- `browser-smoke`
- `swf-inventory`
- `ffdec-java8-probe`

历史失败保留在 Actions 记录中：HEAD `48b8c46` 的 Push #47697514111 与 PR #47697517025 为 failure；根因是 `tests/export-save-fault-injection.test.mjs` 仍断言 V2 导出文件名，而程序已导出 V3 文件名。提交 `53cfe60` 只修正该测试断言，没有修改生产逻辑；随后 Push/PR 两套完整 CI 均成功。

## 当前源码事实（以 HEAD 53cfe60 为准）

审计 `src/engine.js`、`src/main.js`、`src/demo-technique-combat-adapter.js`、`src/demo-technique-progression.js`、`index.html`：

1. 正式游戏存档 schema 为 V3；玩家状态包含 `mp/maxMp`，初始值由 `INITIAL_MP/MAX_MP` 定义。V1→V2→V3 迁移已有 Node/Chromium 覆盖。
2. `battle(state, action)` 仍只接受字符串命令 `attack/guard/drink/flee`，不接受 technique 命令。
3. `main.js` 的 `combatAction(command)` 仍直接调用 `battle(previous, command)`；当前战斗按钮仍只有攻击、防御、服药、撤退。
4. `index.html` 已显示动态内力数值和进度条，但没有招式列表、学习按钮或施展按钮。
5. `techniqueProgression` 已通过原创演示存档封装保存/读取/导入导出；它与 V3 玩家 MP 字段是两个独立数据域。
6. `src/demo-technique-combat-adapter.js` 仍是独立适配器，需由调用者传入 progression。其击杀路径返回 `outcome: 'victory'` 并清空 combat，但没有设置正式引擎的 `flags.banditBeaten` 或调用现有一次性胜利事件标记。
7. 因此，适配器 Node 测试通过不代表玩家可在正式战斗中施展武功，也不代表武功击杀已接入任务胜利结算。

## 下一批最小实现顺序

1. 明确正式引擎接口：建议由 `battle` 接受结构化 technique 命令，或增加引擎拥有的纯函数转移入口；不要让 UI 直接改 HP/MP。
2. 由正式引擎校验 V3 state、已学招式、MP 与战斗快照；无效/未学/内力不足必须是无副作用 no-op。
3. 成功施展扣 MP、造成伤害；非致命时最多反击一次；致命时走与普通攻击相同的胜利旗标和一次性事件结算，不能仅清空 combat。
4. 将学习和施展入口接入 UI，并显示招式学习状态、内力消耗及禁用原因。
5. 增加 Chromium 端到端：学习→施展→扣 MP→敌方反击/胜利→保存→刷新→恢复→再施展；保留普通攻击、防御、服药、撤退回归测试。
6. 每项完成后单独提交小批量变更，并要求 Push 与 PR 的 Node、Chromium、SWF、FFDec 检查通过。

## 原始 SWF 与剧情证据边界

本轮 CI 的 SWF Inventory 和 FFDec Java 8 Job 均成功；这只证明该次结构扫描和反编译探针工作流成功，不自动证明原始剧情语义已恢复。当前公开剧情审计表仍无已核实原作事件。已记录的结构事实包括 DoAction 2468、FrameLabel 243、DefineSprite 372；IF 6607 的条件栈来源及真假分支效果仍为 unknown。

- 已语义核实原作剧情事件：**0**
- 可映射至 HTML5 的原作事件：**0**
- 原创演示事件/招式/数值不得计入原作复刻率。
- 未经改编及发行权利确认，不发布含第三方受保护剧情的商业成品；不公开反编译源码、原始对白、SWF 美术或音频。

## 本轮结论

上一轮 V3 导出文件名断言已修复，HEAD `53cfe60` 的 Push/PR 两套 CI 四项 Job 全部通过。武功仍未接入正式 `battle()` 与 UI；下一轮应优先完成正式引擎转移及一次性胜利结算，而不是继续扩展独立适配器。

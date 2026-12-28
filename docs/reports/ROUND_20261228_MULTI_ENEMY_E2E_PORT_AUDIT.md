# 2026-12-28：多敌人浏览器 E2E 复用审计

## 本轮基线与核验

- 仓库：`mjw3177109/newjingyong2`
- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 当前服药 UI 修复提交：`2e75db73509a8f86434c359c66559cf8718eba98`
- PR：[#165](https://github.com/mjw3177109/newjingyong2/pull/165)，Open / Draft
- PR Actions：[#52209594757](https://github.com/mjw3177109/newjingyong2/actions/runs/52209594757)，completed / success
- Push 事件查询：该 head SHA 没有返回 Push workflow run。

## PR #165 的逐 Job 结论

| Job | 结果 | 证据边界 |
|---|---|---|
| html5-tests | success | Node 静态检查与单元测试通过 |
| browser-smoke | success | 页面启动、NPC Canvas 点击与刷新冒烟通过；未执行群战服药 E2E |
| swf-inventory | success | 原始 SWF 结构与脱敏 AVM1 静态审计步骤通过；不代表剧情语义已恢复 |
| ffdec-java8-probe | skipped | 本次 PR 事件未实际执行 FFDec Java 8 |

因此 PR #165 的“服药浏览器闭环”尚未获得本轮 CI 的端到端证据，不能将 browser-smoke success 解释为服药流程通过。

## 发现：仓库已有较完整的历史多敌人浏览器 E2E 样例

在分支 `feat/multi-enemy-area-technique-browser-e2e-v1` 发现：

- `tests/browser_multi_enemy_drink.py`：真实购买演示药品、进入原创群战、先受伤、注入 Storage 写入失败、恢复写入后服药、检查药品/HP/遭遇回合，并刷新复核。
- `tests/browser_multi_enemy_defeat.py`：使用生产 checkpoint/save codec 生成合法低 HP 状态，真实 Canvas 点击触发失败结算，检查活动遭遇清除、普通存档和刷新恢复。
- `.github/workflows/validate.yml`：曾配置多敌人目标、失败、防御、服药、撤退、招式及范围招式等独立 Chromium 步骤。

## 为什么本轮不直接 cherry-pick

GitHub compare 显示历史 E2E 分支与当前服药修复分支已分叉：

- compare：`fix/multi-enemy-potion-ui-availability-20261227`... `feat/multi-enemy-area-technique-browser-e2e-v1`
- merge base：`5582dc8726d04a113ae1de85fbac83386b531dbb`
- 历史 E2E 分支 ahead 309、behind 101。
- 比较文件显示该分支同时修改 `src/main.js`、`src/engine.js`、`index.html`、存档模块和测试工作流，直接合并会引入大量无关历史差异。

因此采用安全移植策略：只把 E2E 场景作为测试规范来源，在当前分支重新对齐 DOM ID、session key、checkpoint schema 和按钮状态；不合并历史分支，不覆盖当前实现。

## 下一阶段实施清单

1. 以当前 PR #165 head 为基线，确认实际群战入口、服药按钮 selector、session key 和 checkpoint 编解码 API。
2. 将历史 `browser_multi_enemy_drink.py` 的断言意图迁移为当前实现的独立测试，尤其是存储写入失败回滚与刷新恢复。
3. 单独增加攻击/防御/服药/撤退的浏览器流程；每种操作均断言持久化状态，不只断言 toast 文本。
4. 将这些测试挂入当前工作流的 Chromium job，确认在 PR 事件上执行，而非只在历史 Push 工作流中存在。
5. FFDec Java 8 必须用实际 Push run 验收；PR job skipped 仍记录为 skipped。

## 原始 SWF 与剧情证据边界

- 原始文件：`jin.swf`，仓库 main blob 已读取；GitHub blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- 既有结构报告记录的 SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`。
- 已确认的结构报告：SWF 8、CWS、12 FPS、主时间轴 10,851 帧、DoAction 2,468、FrameLabel 243、DefineSprite 372、DefineButton2 443、DefineSound 43。
- 结构统计与 AVM1 静态候选不等于已验证剧情事件。剧情审计表当前仍为 0 条语义核实事件。
- IF 6607：根时间轴第 55 帧 / DoAction 9 / 偏移 6607；条件栈来源、运行时可达性、真假分支效果仍为 unknown。

## 权利与发布边界

所有可玩流程与 E2E fixture 均限定为原创演示内容。不得复用原 SWF 美术、音频或可直接识别素材；在改编和商业发行权利未确认前，不发布含第三方受保护剧情的商业成品。


## 2026-12-28 后续复核（PR #166 自身 CI）

- PR #166 当前状态：Open / Draft；GitHub 最新元数据返回 mergeable=true（此前初始不可合并状态已解除）。
- PR Actions：[#52223455760](https://github.com/mjw3177109/newjingyong2/actions/runs/52223455760)，completed / success。
- `html5-tests`：success，`npm run check` 实际执行成功。
- `browser-smoke`：success，运行现有 headless Chromium smoke 与 NPC Canvas 点击/刷新测试；这仍不是多敌人服药 E2E。
- `swf-inventory`：success，执行原始 SWF 结构、IF 6607 静态结构与脱敏证据交叉检查；不构成剧情语义证明。
- `ffdec-java8-probe`：skipped；PR 事件没有实际执行 Java 8 + FFDec。

本次复核未将 Skipped 记为通过，也未修改 main。下一步仍需把多敌人服药/失败浏览器测试适配当前 PR #165 基线，并用满足工作流触发条件的 push run 单独验收 FFDec。

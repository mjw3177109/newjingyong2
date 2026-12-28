# 2026-12-27：PR #165 服药 UI 修复与 SWF/CI 复核

## 仓库基线

- 仓库：`mjw3177109/newjingyong2`
- 默认分支：`main`
- 本轮读取的 main 基准提交：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- PR：[#165](https://github.com/mjw3177109/newjingyong2/pull/165)
- PR base：`feature/multi-enemy-canvas-runtime-wiring-20261227b`
- PR base SHA：`6e971706b067f30c389831787fcee275a61cf250`
- PR head：`fix/multi-enemy-potion-ui-availability-20261227`
- 本轮检查时 head SHA：`2e75db73509a8f86434c359c66559cf8718eba98`
- 与 base 比较：4 commits ahead、0 behind；改动 `src/main.js`、`src/multi-enemy-engine-gateway.js`、`tests/multi-enemy-engine-gateway.test.mjs`。

## 本轮代码审查与修复范围

PR #165 修复多敌人遭遇下服药入口仍使用旧单敌人 `canDrinkPotion(state)` 的问题：

- 新增 `canDrinkMultiEnemyPotion(state, encounter)`，复用 Gateway 状态/位置/遭遇身份校验，并验证未满血及背包存在回春散。
- Canvas 服药按钮使用多敌人可用性门禁。
- 数字快捷键路由把有效 `encounter` 纳入战斗状态判定，服药快捷键使用同一门禁。
- 多敌人战斗期间禁用卖药、丢弃、野外服药、装备、路线移动、重赛和村庄休息入口，避免旁路改变世界状态。
- 回归测试覆盖可用、满血、无药、对话中、错误位置，以及原 Gateway 服药的治疗/扣药/反击逻辑。

## GitHub Actions 验收

PR 事件运行：[Actions #52209594757](https://github.com/mjw3177109/newjingyong2/actions/runs/52209594757)

Job 结果：
- `html5-tests`：success；静态解析、Node 单元测试及原创插画文件检查步骤成功。
- `browser-smoke`：success；实际启动 headless Chromium、执行现有 HTML5 页面/NPC Canvas 点击/刷新冒烟并上传截图。
- `swf-inventory`：success；执行原始 SWF 结构、根时间轴动作、IF 6607 结构/Push 类型/前驱指令、sprite/depth/control-flow 及 source-free 审计工件检查。
- `ffdec-java8-probe`：skipped。此 PR 事件没有实际执行 FFDec Java 8，不得记为通过。

同一 head SHA 的 Push 事件查询没有返回 workflow run。因此本轮没有新的 FFDec Java 8 执行证据。PR #164 先前的 FFDec 成功记录不能替代本次 head 的执行结果。

## 原始 SWF 证据边界

依据仓库 [SWF_SOURCE_EVIDENCE_20261030.md](../SWF_SOURCE_EVIDENCE_20261030.md) 与 [剧情/事件审计表](../story-audit/README.md)：

- 原始文件：`jin.swf`，SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- SWF 版本 8；主时间轴 10,851 帧；DoAction 2,468；FrameLabel 243；DefineSprite 372；DefineButton2 443。
- 这些是结构统计，不代表剧情/事件/地图/数值已经解析。
- IF 6607 的已知定位仍为根时间轴第 55 帧 / DoAction 9 / 偏移 6607，顺序后继 6612、跳转目标 6623；条件栈来源与真假分支副作用仍 unknown。
- 当前剧情审计表的原作语义核实事件数仍为 0；没有可映射的原作事件。
- 本轮没有执行 FFDec Java 8 导出，也没有新增剧情语义证据。

## 下一阶段门禁

1. 为当前 PR head 获取一次实际 Push 触发的 FFDec Java 8 结果；若工作流未触发，先核实工作流触发条件与权限，不得用 PR skipped 代替。
2. 增加专门的 Chromium 多敌人 E2E：进入原创演示遭遇、切换目标、攻击、防御、服药、撤退。
3. 验证刷新后恢复玩家 HP、敌人 HP、药品数量及回合；注入存储写入失败，确认 UI/内存不提前发布新状态。
4. 原作 IF 6607 继续保持 unverified，直至条件栈、变量来源、真假路径可观察副作用和独立复核均有证据。
5. 继续使用原创 Q 版国风资产；改编与商业发行权利未确认前，不发布含第三方受保护剧情的商业成品。

本记录是工程/验收状态摘要，不包含原始 SWF 脚本、对白、图片或音频。

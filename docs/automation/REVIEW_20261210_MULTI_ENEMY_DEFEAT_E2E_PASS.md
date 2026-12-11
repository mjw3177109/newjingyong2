# 2026-12-10 群战战败 Chromium E2E 验收补充

## 本轮新发现与状态更正

此前 `REVIEW_20261210_MULTI_ENEMY_DEFEAT_GAP.md` 记录了战败浏览器测试缺口。随后开发分支已新增 `tests/browser_multi_enemy_defeat.py`，本轮直接读取该脚本并核对 Actions 的实际 Job/Step 结果。该缺口现已在指定 CI 运行中得到覆盖，不应继续标记为“完全没有战败浏览器测试”。

## 实际读取的 E2E 行为

文件：`tests/browser_multi_enemy_defeat.py`（Blob SHA `8993f3717aa85b5d2e7c24a996e3b98dc1f8825a`）。

该脚本：
1. 通过真实 UI 完成原创试玩任务前置并进入批准的双敌人遭遇。
2. 在页面测试上下文中使用生产 checkpoint / combat-save 编解码器及 `saveMultiEnemySession` 写入内部一致的 1 HP 检查点；没有增加生产 UI 调试入口，也不自定义敌人身份或攻击力。
3. 刷新后通过正式恢复路径恢复 1 HP 战斗。
4. 通过真实 Canvas 点击执行玩家回合及敌方反击，断言出现战败提示。
5. 断言群战 session 被清除、界面 HP 为 50/100。
6. 使用真实保存控件写入普通存档，并通过生产解码器核实玩家 HP=50、位置=(5,8)。
7. 再次刷新，断言群战 session 不复活、群战入口恢复可用。
8. 使用真实加载控件恢复普通存档，再次核实 HP 与位置；检查没有未捕获页面异常。

这属于原创 HTML5 演示战斗的浏览器验收，不是原作战斗规则证据。

## Actions 证据

### Push

[Push Actions #48680971777](https://github.com/mjw3177109/newjingyong2/actions/runs/48680971777)：已完成，四个 Job 全部 `completed / success`：
- `html5-tests`
- `browser-smoke`
- `swf-inventory`
- `ffdec-java8-probe`

已读取该运行 Job/Step 明细，其中 `browser-smoke` 的 **Exercise real multi-enemy defeat and refresh** 为 `completed / success`；FFDec 的 **Check legacy FFDec CLI on original SWF (private ephemeral export)** 也为 `completed / success`。

### Pull Request

[PR Actions #48680978431](https://github.com/mjw3177109/newjingyong2/actions/runs/48680978431)：已完成，四个 Job 全部 `completed / success`。其中同名 **Exercise real multi-enemy defeat and refresh** Step 为 `completed / success`，FFDec Java 8 私有临时导出步骤也成功。

## 仍未覆盖的边界

- 当前 E2E 证明的是成功战败结算、session 清理、普通存档保存/加载与刷新不复活。
- 尚未证明 `removeItem` 抛错、删除后读回抛错或回滚写入失败时的真实浏览器 UI/内存一致性；这些仍需独立故障注入 E2E。
- 群战防御已有 Node 网关/Controller 测试，但当前浏览器脚本是否覆盖真实防御控件，仍需单独核对；不能由战败 E2E 推断。
- 服药与撤退尚未接入多敌人网关。

## 原作 SWF / FFDec 边界

本轮 Push 与 PR 的 SWF Inventory、FFDec Java 8 Job 均成功，且读取到 FFDec 私有临时导出步骤真实执行成功。SWF 结构审计仍是结构证据，不是剧情语义证据。当前 `docs/story-audit/README.md` 记录 DoAction 2468、FrameLabel 243、DefineSprite 372；已语义核实原作剧情事件 **0**、可映射事件 **0**。IF 6607 条件栈来源及真假分支效果仍未知。

## 后续

1. 为群战防御增加真实 Chromium 按钮与刷新验收。
2. 对战败/胜利 session 清理分别注入存储故障，验证操作回滚和用户提示。
3. 接入服药，再接入撤退，分别验证库存、回合、敌方阶段和 session 清理。
4. 原作剧情审计继续保持空映射，直到取得条件栈来源及两条分支可观察效果的可复核证据。
5. PR #7 保持 Draft；未经改编及商业发行权利确认，不发布含第三方受保护剧情的商业成品。

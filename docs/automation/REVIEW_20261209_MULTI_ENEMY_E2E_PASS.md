# 2026-12-09 群战浏览器闭环验收记录

## 本轮仓库核验

- 仓库：`mjw3177109/newjingyong2`
- 默认分支：`main`，本轮可读取的 HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 目标开发分支：`feat/multi-enemy-battle-core-v1`
- 开放 PR：#7（原创多敌人战斗核心 V1），状态 open / Draft，未合并。
- 本轮未修改 main、未合并 PR。

## 最新可核验 Actions

### Push

[Actions #48486351481](https://github.com/mjw3177109/newjingyong2/actions/runs/48486351481)：completed / success。

实际读取该运行的 Jobs 与步骤，以下四项均 completed / success：

- `html5-tests`：静态解析与单元测试、原创插画文件检查。
- `browser-smoke`：真实 HTML5 headless Chromium；NPC Canvas 点击与刷新；**多敌人战斗目标选择与刷新**；截图上传。
- `swf-inventory`：SWF 结构、主时间轴、DoAction、IF 6607 结构/Push 类型/前驱边界、精灵时间轴与深度变化等脱敏审计步骤。
- `ffdec-java8-probe`：Java 8 + FFDec 对原始 SWF 的私有临时导出，上传仅限 source-free 证据。

### Pull Request

[PR Actions #48486359605](https://github.com/mjw3177109/newjingyong2/actions/runs/48486359605)：completed / success。实际 Jobs 列表中 `html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe` 均 completed / success。该次 PR 事件中的 FFDec job 确实执行，而不是 skipped。

## 浏览器专项测试实际覆盖范围

读取开发分支 `tests/browser_multi_enemy.py`（Blob SHA `bdb9f56884714b38b0bcf8f852299f0db648a0a9`），确认该 E2E 脚本包含以下断言：

1. 通过真实 UI 路线流程完成原创试玩任务前置：接取任务、采集清心草、抵达试炼 NPC 相邻格。
2. 点击群战入口并断言提示“群战试炼开始”，随后从 localStorage 读回群战会话。
3. 断言批准敌人 ID 集合为 `raider_a` 与 `scout`。
4. 点击 `scout`，断言其 HP 下降而 `raider_a` HP 不变，并断言玩家 HP 因敌方回合下降。
5. 点击 `raider_a`，断言其 HP 独立下降而 `scout` HP 不变。
6. 刷新页面，断言两个敌人的独立 HP 与玩家 HP 均恢复到刷新前数值。
7. 断言活动群战恢复后入口按钮禁用。
8. 击败 scout 后断言群战会话仍存在且 scout HP 为 0。
9. 继续攻击另一敌人，直到群战会话被清除；刷新后再次断言会话不存在。
10. 检查浏览器没有未捕获 JavaScript 错误。

**结论：** 本轮 Push 与 PR 工作流均成功，且 Chromium 专项步骤明确执行了多敌人目标选择与刷新测试。该结论仅覆盖上述原创试玩多敌人战斗闭环，不等于原作剧情/战斗复刻完成。

## 原作 SWF 取证边界

- `main/jin.swf` Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- FFDec Java 8 本轮 Push 与 PR 作业均真实执行成功。
- 剧情审计表仍记载 DoAction 2468、FrameLabel 243、DefineSprite 372；这些是结构计数，不是剧情事件。
- IF 6607 的结构证据已进一步覆盖 Push 类型、直接前驱、控制流边界等静态信息，但条件栈来源、实际变量含义、真假分支副作用仍未证实。
- 已语义核实原作剧情事件：**0**；可映射的原作事件：**0**。

不将 FFDec 导出成功、静态 opcode 邻接或原创竹影试炼当成原作剧情证据。

## 下一阶段

1. 为原创群战补充失败/玩家倒地分支的 Chromium E2E：确认失败后会话清除、玩家恢复位置/气血、刷新不恢复旧战斗。
2. 补充重复胜利/重复奖励的端到端断言，并检查手动存档读取、重新开始与活动群战会话之间的状态一致性。
3. 原作取证继续围绕 IF 6607 的完整栈来源与真假分支可观察副作用；没有授权隔离环境中的语义证据前，剧情对照表保持空白。
4. 保持 PR #7 Draft；不合并 main。继续只使用原创 Q 版国风美术，不复用原 SWF 美术、音频或可直接识别素材。商业发布前必须另行确认改编与发行权利。

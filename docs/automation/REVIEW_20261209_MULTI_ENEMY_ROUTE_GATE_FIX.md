# 2026-12-09：群战 Chromium 导航前置条件修正

## 本轮证据

- 开发分支 head（修复前）：`9951cc1fd2447ceb6914bc2cafe415b2e7ca8562`。
- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- PR #7：Open / Draft，base 仍为 `fix/technique-settlement-state-gates-v1`；未合并。
- Push [#48464369686](https://github.com/mjw3177109/newjingyong2/actions/runs/48464369686) 与 PR [#48464377216](https://github.com/mjw3177109/newjingyong2/actions/runs/48464377216) 均失败，失败仅发生在 `browser_multi_enemy.py` 的群战入口步骤；Node、SWF Inventory、FFDec Java 8 均成功。
- Chromium 日志中的用户可见拒绝原因：`请先接取竹影试炼，并靠近试炼入口`。

## 根因（源码交叉核对）

`tests/browser_multi_enemy.py` 原来的 `advance_to_objective` 在路标按钮 disabled 时直接返回，没有区分“已到交互位置”和“按钮因对话/战斗状态而禁用”。每次 NPC 交互后会打开对话；下一轮导航在对话仍打开时立即返回，随后按 E 只关闭对话而没有移动。多次循环后，玩家仍未到群战 NPC 的相邻格。

引擎门禁是有意设计的，不应删除：
- `src/multi-enemy-engine-gateway.js` 的 `createMultiEnemyEncounterForState` 要求任务状态为 active/completed、无对话/单敌人战斗，并要求与对应 NPC 的曼哈顿距离为 1。
- `src/main.js` 的 UI 点击入口在存档成功前不开始群战。
- `src/demo-data.js` 中的 NPC 坐标属于原创试玩地图，不代表原作地图。

## 最小修复

提交 `139e0208ba180026dfb1c84e1b38e6d5a20c40d0`：
- 导航前先关闭对话；
- 路标按钮 disabled 时必须同时断言任务提示包含“已靠近”，否则测试失败；
- 明确分三段完成原创试玩流程：接取任务、采集清心草、导航到试炼 NPC 相邻格；
- 不在试炼 NPC 处按 E，避免误启动旧的单敌人战斗；
- 保留引擎任务/距离/对话门禁，不用测试专用状态注入绕过 UI。

## 验收状态

本次修复刚推送，新的 Push/PR Actions 尚待返回。当前只能确认补丁已提交，**不能宣称 Chromium 群战 E2E 已通过**。新运行必须继续核验目标独立 HP、敌方反击、刷新恢复、两敌全灭、session 清理及刷新后不复活。

## 原作数据与权利边界

`jin.swf` 的 FFDec Java 8 探针在上述两次失败运行中均实际成功；SWF Inventory 的 IF 6607 结构检查也成功。但这些成功不等于剧情语义已核实。正式 `docs/story-audit/README.md` 仍明确记录原作已语义核实事件为 **0**，当前无可映射原作事件。不得把原创竹影试炼、NPC 坐标或演示战斗数值填入原作事件表。

继续使用原创 Q 版国风人物、场景、道具和 UI，不复用原 SWF 美术、音频或可直接识别素材。改编及商业发行权利未确认前，不发布含第三方受保护剧情的商业成品。

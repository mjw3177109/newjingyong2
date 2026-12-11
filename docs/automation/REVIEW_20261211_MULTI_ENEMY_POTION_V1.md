# 2026-12-11 群战服药 V1 实施记录

## 变更范围
- 新增 `multi-enemy-drink` 统一命令。
- `multi-enemy-combat-controller.js` 将服药作为完整玩家回合：先按引擎治疗结果更新玩家气血，再执行未减伤的敌方阶段并推进回合。
- `multi-enemy-engine-gateway.js` 验证批准遭遇、任务状态、位置、正式存档结构、库存及气血；扣除一包回春散，恢复值为 min(30, maxHp-hp)。
- `combat-command-dispatcher.js` 只接受精确字段的群战服药命令。
- `main.js` 与 `index.html` 接入原创群战服药按钮；session 写入失败时恢复操作前的 state 与 encounter。
- 新增 Node gateway/dispatcher 回归测试及 Chromium E2E：真实购买药品、进入群战、先受伤、注入存储失败、恢复原生存储后服药、刷新复核药品与遭遇状态。
- CI 新增独立 Chromium 步骤 `tests/browser_multi_enemy_drink.py`。

## 验证状态
- 本轮首个 Push run 的 Node Job 已成功，包含 gateway/dispatcher 新增测试；SWF Inventory 与 FFDec Java 8 已成功。
- 完整浏览器 E2E 和更新工作流（加入服药步骤）需要以最新提交触发的 Push/PR Actions 为准；不得把此前不含此 E2E 的 browser-smoke 成功视为服药浏览器验收。
- 当前服药浏览器测试尚待最新 CI 结果，故本功能暂不标记为完整验收。

## 原作与版权边界
- 「回春散」、治疗上限 30、敌方回合处理均为原创演示数据，不来自 `jin.swf`。
- 原作剧情/事件对照表仍无语义核实条目；结构审计与 FFDec 导出成功不代表剧情恢复。
- 未确认改编和商业发行权利前，不发布含第三方受保护剧情的商业成品。

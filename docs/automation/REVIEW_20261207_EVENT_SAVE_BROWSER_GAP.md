# 2026-12-07 14:23 PDT：事件存档链路复核与浏览器覆盖缺口

## 仓库状态（本轮实查）
- 仓库：`mjw3177109/newjingyong2`
- 分支搜索返回 7 个分支：`main`、4 个 `feature/*`、2 个 `fix/*`。
- PR #6：Open、Draft、未合并；base `feature/engine-technique-settlement-v1`，head `fix/technique-settlement-state-gates-v1`。
- PR #6 head：`85656365b76b1f8aeef325650f7f74d77bae3c40`；base SHA：`af26892f0736b323ea1708ceb27e2ac771f3fc72`。
- 本轮确认 main 提交仍为 `f960b9a7405faca04ca313606ab1b236d85ed4bf`；未写 main。

## 已核实的实现与测试
- `src/event-trigger.js`：效果写入克隆快照；事件历史在同一快照写入；重复 ID 被拒绝。
- `src/event-save-adapter.js`：事件执行前先验证游戏存档和历史；提交后再次验证；拒绝破坏严格游戏存档结构的事件效果。
- `src/demo-progress-checkpoint.js`：手动存档封套同时保存 game、eventHistory、techniqueProgression，并进行版本、字段、字节数及招式进度校验。
- `tests/event-save-adapter.test.mjs` 已覆盖事件封套往返、保存/重载后重复触发拒绝、非法效果拒绝、未知字段与不安全历史键拒绝。
- `tests/demo-progress-checkpoint.test.mjs` 已覆盖 game/eventHistory/techniqueProgression 联合往返及畸形封套拒绝。
- `src/main.js` 的保存/读取路径使用同一封套；读取前有确认提示，成功后恢复事件历史与招式进度。

## 本轮线上 CI 证据
针对 head `85656365b76b1f8aeef325650f7f74d77bae3c40`：
- Push run [47922317137](https://github.com/mjw3177109/newjingyong2/actions/runs/47922317137)：completed / success。
- PR run [47922330059](https://github.com/mjw3177109/newjingyong2/actions/runs/47922330059)：completed / success。
- 两次均有 4 个 job 成功：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`。
- FFDec job 的步骤 `Check legacy FFDec CLI on original SWF (private ephemeral export)` 在 Push 与 PR 两次运行均 completed / success，并非 skipped。
- Chromium job 的已命名步骤覆盖实际游戏启动、NPC Canvas 点击与刷新。

## 发现的具体覆盖缺口
单元测试已证明事件封套可往返及重复触发会被拒绝；但本轮检查到的 Chromium job 步骤只明确显示 NPC Canvas 点击与刷新，没有显示“通过 UI 接受事件/产生事件历史 → 手动保存 → 页面重载 → 读取存档 → 再次触发同一事件”的端到端场景。

因此当前证据支持“模块级存档往返通过”和“浏览器基本交互/刷新通过”，尚不足以声称“浏览器中事件历史跨刷新恢复并阻止重复奖励”已端到端验收。

## 下一步（小批量）
1. 在 Chromium smoke 中构造可重复的原创演示事件路径。
2. 通过页面可见交互触发事件并点击手动保存。
3. 重载页面，使用读取存档入口恢复。
4. 再次执行同一触发动作，断言不重复发放效果，并检查事件历史/奖励状态。
5. 对存储被禁用、用户取消读取、损坏存档分别验证 fail-closed。
6. 仅在 Chromium job 真正运行该场景且断言通过后，将浏览器端持久化标记为已验收。

## 原作取证边界
- 本轮未新增任何原作剧情语义结论。
- 剧情审计表仍为 0 条已核实原作事件。
- IF 6607 仍只有结构、指令窗口及分支边界证据；条件栈来源、变量语义、真假分支效果均未闭合。
- 原创试玩事件、角色、招式、地图和数值不得计入原作复刻进度。
- 不复用原 SWF 美术/音频；在取得相应改编与发行授权前，不发布含受保护原作剧情的商业成品。

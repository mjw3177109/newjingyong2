# 群战入口按钮状态同步修复｜2026-12-09

## 发现的问题

群战专项 Chromium 测试在完成任务前置、进入群战、攻击两名敌人并刷新恢复后，断言群战入口按钮应处于禁用状态，但实际按钮仍可用：

```text
tests/browser_multi_enemy.py:137
assert page.locator("#start-multi-enemy").is_enabled() is False
AssertionError
```

该失败由 Push 与 PR 两次运行一致复现：
- Push #48478654152
- PR #48478660441

Node 测试、SWF Inventory、FFDec Java 8 均通过；失败仅在 browser-smoke 的群战专项步骤。

## 根因

`restoreMultiEnemySession()` 能在刷新后恢复有效的群战 session 和敌人状态，但 `paint()` 没有同步更新 `#start-multi-enemy` 的 disabled 状态。入口处理函数本身会拒绝重复进入，因此引擎门禁仍在；缺失的是 UI 状态反馈。

## 最小修复

在 `paint()` 开始处统一同步：

```js
$('start-multi-enemy').disabled = Boolean(
  bambooSession || multiEnemyEncounter || state.combat || state.dialog
);
```

因此：
- 群战活动中（包括刷新恢复后）入口按钮禁用；
- 对话、普通战斗或竹风山径场景中禁用；
- 群战 session 清理后，下一次 paint 会重新启用入口；
- 不改变引擎的任务、对话、位置或遭遇白名单校验。

## 验收边界

修复提交：`ea9b04e0eb55be90d6ee198dd8f024be64e0e777`。

本记录只说明代码层修复已提交。必须等待该提交对应的 Chromium E2E 实际通过，才能宣称刷新恢复与群战入口 UI 验收完成。此前失败运行不得改记为成功。

所有群战敌人、地图和数值仍为原创演示内容，不是从 `jin.swf` 解析所得。原作剧情审计表当前仍记录语义核实事件 0 条；未经必要改编与商业发行权利确认，不发布含第三方受保护剧情的商业成品。

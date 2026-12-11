# 群战撤离 Chromium 验收补充

日期：2026-12-11

## 本次增量

- 新增 `tests/browser_multi_enemy_flee.py`，在真实 Chromium 页面中完成原创演示群战入口与撤离按钮操作。
- 故障注入一：`Storage.removeItem` 抛出异常，断言撤离取消、原群战 session 与 checkpoint 保留、按钮仍可用。
- 故障注入二：删除 session 后的首次读回抛出异常，断言清理辅助函数尝试恢复旧 session；恢复原生 Storage 方法后，检查原 encounter 与 checkpoint 完整。
- 正常重试：断言撤离提示出现、session 删除，刷新后 session 仍不存在且撤离按钮不可用。
- 在 `.github/workflows/validate.yml` 中将该脚本加入 Chromium job，令 Push 与 PR 都执行。

## 证据边界

本测试验证的是 HTML5 原创演示的存档事务与 UI 接线，不验证 `jin.swf` 的撤退规则。原作语义剧情事件仍为 0；不计入原作复刻率。SWF Inventory 与 FFDec Java 8 作业仅证明对应结构/导出检查成功，不代表 IF 6607 的条件栈或真假分支语义已核实。

本轮未修改 `main`，不合并 PR。未经改编及商业发行权利确认，不发布含第三方受保护剧情的商业成品。

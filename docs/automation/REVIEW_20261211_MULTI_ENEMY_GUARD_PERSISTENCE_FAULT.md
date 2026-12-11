# 2026-12-11 群战防御持久化故障注入

## 本轮发现

群战防御的 Chromium 正常路径已经有端到端覆盖，但尚未在浏览器层模拟会话存档写入失败。仅有存储模块单元测试不足以证明 UI 操作在写入失败时不会错误推进玩家状态。

## 最小变更

- 扩展 `tests/browser_multi_enemy_guard.py`。
- 进入原创双敌人群战后，先保存当前正式 session/checkpoint 快照。
- 临时拦截浏览器 `Storage.prototype.setItem`，仅对 `newjingyong2:multi-enemy-session:v1` 抛出 `QuotaExceededError`。
- 点击真实群战防御按钮，断言 UI 显示安全保存失败提示，且持久化 encounter 与 checkpoint 均与操作前逐字段相等。
- 恢复浏览器原生存储方法，再次点击防御，继续执行原有成功、敌方回合推进及刷新恢复断言。

该测试仅使用原创演示遭遇，不代表原作战斗机制。

## 已有验收基线

提交 `a4472894322b7bd4ddc496dadb6d4c97faa8ebcd` 的 Push Actions [#48720174927](https://github.com/mjw3177109/newjingyong2/actions/runs/48720174927) 与 PR Actions [#48720180637](https://github.com/mjw3177109/newjingyong2/actions/runs/48720180637) 均为 completed/success。两者的 Chromium job 均实际执行并通过：

- `Exercise real multi-enemy guard and refresh`
- `Exercise real multi-enemy defeat and refresh`
- `Exercise real multi-enemy combat targeting and refresh`

## 本轮提交与待验收

- 测试代码提交：见本文件所在提交历史。
- 新增故障注入尚未有本轮 CI 结果；必须等待新 head 的 Push 与 PR 工作流。
- 不把旧 head 的成功结果冒充新测试通过。

## 原作证据边界

`jin.swf` 当前分支 Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。本轮 FFDec Java 8 CI 已执行私有临时导出成功，但本轮没有逐一人工语义审阅脚本。

`docs/story-audit/README.md` 当前仍列出已语义核实原作事件为 **0**。DoAction 2468、FrameLabel 243、DefineSprite 372 是结构统计，不是剧情事件。IF 6607 的条件栈来源与真假分支效果仍未核实，不能映射为 HTML5 原作事件。

## 下一步

1. 取得本次故障注入的 Push/PR Chromium 结果。
2. 若通过，再为群战服药和撤退设计统一回合指令及持久化原子性测试。
3. 继续 IF 6607 条件栈与真假分支的隔离语义核验；在有真实证据前维持原作事件数为 0。

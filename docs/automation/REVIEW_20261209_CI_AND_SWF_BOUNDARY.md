# 2026-12-09 CI 与原始 SWF 结构边界复核

## 仓库状态快照

- 默认分支 `main`: `f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 开发分支 `feat/multi-enemy-battle-core-v1`: `d733fd185ad960c5dd49d48a562a39bf64b11599`
- PR #7：Open / Draft，head 为上述开发分支，base 为 `fix/technique-settlement-state-gates-v1`（`f71bcd22da2c5a162e50538edb676ea2d61ed490`）
- 本次未修改 main、未合并 PR。

## 最新可核验 PR Actions

- Run: [48360153734](https://github.com/mjw3177109/newjingyong2/actions/runs/48360153734)
- Head SHA: `d733fd185ad960c5dd49d48a562a39bf64b11599`
- 结果：workflow completed / success。
- `html5-tests`: success，步骤包含 Static parse and unit tests。
- `browser-smoke`: success，但执行的是现有 HTML5/NPC Canvas click & refresh 冒烟，不是多敌人群战专用 E2E。
- `swf-inventory`: success。步骤实际执行 SWF header/tag inventory、主时间轴 action/frame-label 索引、根 DoAction opcode 索引、IF 6607 结构/Push 类型/前驱指令审计、深度与 sprite 引用索引、条件候选队列及脱敏控制流图。
- `ffdec-java8-probe`: skipped（PR 事件工作流规则）；不得记为 FFDec 成功。
- 本轮没有找到该 SHA 对应的 push-event workflow run。

## 原始 SWF 语义边界

- 从 main 的 `jin.swf` Contents API 读取到 Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。这是 Git Blob 标识，不是文件 SHA-256。
- SWF Inventory 的结构审计步骤成功，不等于剧情/地图/数值/战斗语义已经还原。
- `docs/story-audit/README.md` 当前仍明确记录：已语义核实的原作剧情事件为 **0**；没有可映射到 HTML5 的原作事件。
- 现有历史 IF 6607 证据仍是结构线索；条件栈来源及真/假分支效果未知。
- 本次没有在运行环境中执行 FFDec Java 8，也没有新增原始剧情、地图、战斗数据语义结论。

## 群战存档代码复核

检查 `src/multi-enemy-session-storage.js` 与 `tests/multi-enemy-session-storage.test.mjs`：
- 保存前先捕获可信旧值；快照读取失败不会写入或删除。
- 写入 read-back 不匹配时尝试恢复旧值。
- 清理前快照读取失败立即 fail-closed；删除验证失败时尝试恢复旧值。
- 测试覆盖 round-trip、畸形/超大 envelope、写入回滚、保存快照读取失败、清理 read-back 失败回滚、清理快照读取失败零写入。
- 这些是原创试玩存档机制测试，不是原作规则证据。

## 下一步

1. 增加专门 Chromium 群战流程测试：进入遭遇、分别点击两名敌人、验证双方 HP 与玩家 HP、刷新恢复、胜败后刷新不复活。
2. 检查并修复 Push 事件下 FFDec Java 8 job 的触发/执行路径；用 Push run 的实际 job 结果验收。
3. 在授权隔离环境继续 IF 6607 的条件栈与双路径语义核验；在完整证据和改编/发行授权确认前，原作事件映射数保持 0，禁止将受保护剧情作为商业发布内容。

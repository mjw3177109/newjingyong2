# 手动存档分支集成差异审计（2026-12-21）

## 范围与方法

本记录仅基于本轮 GitHub Contents / Branches / Actions API 可直接读取的内容。未对分支做合并、未修改 main，也未读取或公开原始反编译脚本。

- 仓库：`mjw3177109/newjingyong2`
- main HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- main 中 `src/bamboo-manual-save.js`：本次 Contents API 返回 404（不能据此断言文件不存在；该文件可能仅在开发分支）。
- `feat/bamboo-manual-save-recovery-pair-v1` 中的 `src/bamboo-manual-save.js` Blob SHA：`d5601889535e3d65828230f93d979056a7cb8cbc`
- `fix/bamboo-save-notifier-callback-failure-v1` 中同路径 Blob SHA：`b84072449464edb45575a3ef12c9c830d53eb764`

## 直接观察到的代码差异

在 `feat/bamboo-manual-save-recovery-pair-v1`：
- 保存结果分支直接调用 `notify(message)`。
- `rollback_failed` 分支使用 `try { lockRuntime(); } finally { notify(...已锁定...); }`。
- 因此通知回调异常会向上传播；锁定函数返回 `false` 时也仍会显示“已锁定”。

在 `fix/bamboo-save-notifier-callback-failure-v1`：
- 新增 `safeNotify()`，捕获通知回调异常，通知失败不改变事务返回值。
- `rollback_failed` 时检查 `lockRuntime() !== false`；异常或明确返回 false 都不会报告“已锁定”。
- 对应实现与先前 PR #82 所述修复一致。

**结论：** 两个可读取分支的同路径文件内容不同，修复版的确存在于独立 fix 分支；不能仅凭两个分支各自的 CI 通过，推断基础存档分支已包含该修复。该差异是集成风险证据，不代表 PR 的最终 base/head 关系已由本次工具确认。

## 本轮 CI 证据

- 提交 `c3ff79d572fca9eb7966b101148c07c1dac9370f` 的 Push 工作流运行 #50789390844：GitHub 返回 completed / success。
- 该提交对应的 Push 工作流成功，只能证明该 SHA 对应的工作流通过；本轮没有获取到 PR 列表的可用结果，也未据此推断 PR 当前状态。
- main SHA `f960b9a7405faca04ca313606ab1b236d85ed4bf` 本次查询未返回 Push workflow runs；这不等于 main 从未运行过 Actions。

## 原始 SWF 与剧情证据边界

- main 的 `jin.swf` Git blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。这是 Git blob SHA，不是文件 SHA-256。
- 开发分支正式剧情审计表仍记录 DoAction 2468、FrameLabel 243、DefineSprite 372；这些是结构统计，不是剧情事件。
- IF 6607 的既有证据定位为根时间轴 frame 55 / DoAction 9 / offset 6607；fall-through 6612、branch target 6623、relative displacement 11。条件栈来源、真假分支效果均为 unknown。
- 已语义核实原作剧情事件：0；可映射事件：0。不得把原创试玩事件计入原作映射。

## 合并前必须完成的验证

1. 在同一集成分支上确认 `safeNotify` 与锁定返回值检查存在。
2. 将浏览器存储 getter / method getter 的 fail-closed 解析器与竹径双键事务放在同一运行时基线上；目前本轮未取得 PR #75 实际文件路径和完整 diff，不能宣称已完成该集成。
3. 对统一分支运行 Node、Chromium、SWF Inventory；Push 事件下确认 FFDec Java 8 实际执行（不能把 PR 事件的规则性 Skipped 记为通过）。
4. 增加真实浏览器用例：进入竹径、手动保存、整页刷新、恢复地图/坐标/入口快照，并验证失败时锁定提示与实际锁定状态一致。
5. 在上述统一基线通过前，不将多个独立分支的绿色 CI 合并计算为一个版本的验收结果。

## 本轮未做事项

- 未修改 main。
- 未合并或重定向任何 PR。
- 未新增原作剧情事件映射。
- 未重新执行 FFDec 导出；本轮只读取既有审计表与 Actions 元数据。
- 未公开 SWF 反编译源码、对白、美术或音频。

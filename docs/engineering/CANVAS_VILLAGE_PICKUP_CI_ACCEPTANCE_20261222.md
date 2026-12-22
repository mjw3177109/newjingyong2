# Canvas 村庄拾取 V1：双重 CI 验收记录（2026-12-22）

## 本轮核验对象

PR #93：Wire village pickup into Canvas with verified checkpoint persistence  
https://github.com/mjw3177109/newjingyong2/pull/93

本记录以已检查的提交 `158cd23a67c2866bdf60f1ba1a6b9f38bbd62089` 为依据。该提交在 `src/main.js` 增加 fail-closed 分支：专用拾取桥接返回非 `collected` 结果时立即提示并返回，不再落入旧的通用 `interact()` 物品发放路径。

## Actions 证据

| 触发 | Run | 结果 |
|---|---:|---|
| Push | [51095026109](https://github.com/mjw3177109/newjingyong2/actions/runs/51095026109) | completed / success |
| Pull request | [51095039839](https://github.com/mjw3177109/newjingyong2/actions/runs/51095039839) | completed / success |

两次运行均逐项读取 job 结果：

- `html5-tests`: success
- `browser-smoke`: success
- `swf-inventory`: success
- `ffdec-java8-probe`: success

因此该提交的 Node/HTML5、Chromium 浏览器、SWF Inventory 与 Java 8 + FFDec 探针均通过。FFDec job 的成功仅证明该工作流探针执行成功，不代表原作剧情语义已恢复。

## Canvas 拾取范围与边界

PR #93 的描述记录了以下端到端浏览器步骤：真实键盘移动、E 键拾取、背包检查、checkpoint 校验、整页刷新、使用现有 Load 按钮恢复、再次交互确认物品不重复增加。此次 Actions 的 `browser-smoke` job 成功；此处不将其扩大解释为所有地图/NPC/任务功能均已完成。

专用拾取命令拒绝时现在 fail-closed，不会回退到旧的直接发放路径。存档提交继续依赖既有 guarded Storage 与 checkpoint 精确读回/回滚机制。

## 原始 SWF 证据边界

审计台账：`docs/story-audit/README.md`（审计分支 `feature/html5-qstyle-foundation`）。

该台账明确记录：

- DoAction：2468
- FrameLabel：243
- DefineSprite：372
- 已语义核实原作剧情事件：0
- IF 6607 的条件栈来源、真分支效果、假分支效果：unknown

上述 Tag 数量和 IF 结构定位是结构证据，不是剧情语义证据。当前原创青竹村、清心草、NPC、战斗与数值均不得计入原作复刻率。未经核实的事件不得映射到 HTML5。

## 下一阶段门禁

1. 保持 PR #93 Draft，先检查其完整 diff 与目标基线，避免未经审查合并。
2. 在浏览器测试中增加专用拾取桥接拒绝路径的端到端断言：背包、checkpoint、地图对象均不变化，且旧通用交互不触发。
3. 扩展 NPC 对话/任务状态前，先建立同等的命令门禁与持久化回滚测试。
4. 原作事件映射必须先完成 IF 条件栈、变量语义及真/假分支副作用的独立证据核验。
5. 在取得并核验改编与发行授权前，不发布包含第三方受保护剧情的商业成品。

本文件只记录本轮实际检查到的代码与 CI 结果，不宣称全量 1:1 复刻完成。

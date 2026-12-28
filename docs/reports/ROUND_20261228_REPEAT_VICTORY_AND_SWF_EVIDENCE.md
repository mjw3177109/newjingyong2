# 2026-12-28：重复胜利防重复验收与原始 SWF 证据边界

## 本轮基线

- 仓库：`mjw3177109/newjingyong2`
- 默认分支：`main`
- 本记录基于 PR #170 head：`1ef89456d36ddb5641a93ca25d7fdc145ab29243`
- PR #170：Open / Draft；base 为 PR #169 head 分支。
- 本记录只描述原创 HTML5 演示测试和 SWF 结构审计状态，不宣称完成原作剧情复刻。

## PR #170：重复胜利奖励防重

新增测试位于 `tests/browser_multi_enemy_runtime.py`，通过真实 Chromium 流程：

1. 读取首次胜利后的正式世界检查点。
2. 保存首次胜利后的背包快照。
3. 再次进入同一原创演示试炼并完成战斗。
4. 断言遭遇清除、`banditBeaten` 旗标保持为 true。
5. 断言背包与首次胜利后完全一致，避免重复发放首次任务奖励。
6. 断言日志走“再次试炼胜利、不重复发放任务奖励”分支。
7. 再次刷新，验证旗标、背包与终态仍然持久化。

测试使用生产检查点编码器及原创演示数据，不使用 `jin.swf` 派生的人物、剧情、道具或数值。

## 当前 head 的 GitHub Actions 证据

head：`1ef89456d36ddb5641a93ca25d7fdc145ab29243`

| 事件 | 工作流 | Run | 结果 |
|---|---|---:|---|
| push | Multi-enemy browser transaction E2E | [52284798834](https://github.com/mjw3177109/newjingyong2/actions/runs/52284798834) | success |
| push | HTML5 foundation CI | [52284798875](https://github.com/mjw3177109/newjingyong2/actions/runs/52284798875) | success |
| pull_request | Multi-enemy browser transaction E2E | [52284805432](https://github.com/mjw3177109/newjingyong2/actions/runs/52284805432) | success |
| pull_request | HTML5 foundation CI | [52284805443](https://github.com/mjw3177109/newjingyong2/actions/runs/52284805443) | success |

Foundation PR Run #52284805443 的逐 Job 结果：

- `html5-tests`: success
- `browser-smoke`: success
- `swf-inventory`: success
- `ffdec-java8-probe`: success

FFDec Job 的 `Check legacy FFDec CLI on original SWF (private ephemeral export)` 步骤实际执行并成功；不是 skipped。SWF Inventory 中 IF 6607 的字节边界、Push 操作数类型、前驱指令、分支偏移及脱敏控制流审计步骤均成功。

这些结果证明对应自动化结构检查和工具链执行成功，不证明 IF 6607 的剧情含义已经恢复。

## 原始 SWF 证据

- main 中 `jin.swf` 文件对象已通过 GitHub Contents API 读取；Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- 已有结构报告记录的 SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`。该 SHA-256 是既有报告值，本轮未在本地下载后重新计算。
- 既有报告记录：CWS、SWF 8、12 FPS、主时间轴 10,851 帧、43,587 个 Tag、2,468 个 DoAction、243 个 FrameLabel、372 个 DefineSprite、443 个 DefineButton2、43 个 DefineSound、2,188 个 DefineBitsJPEG3。
- DoAction 数量、帧数和精灵数均为结构统计，不能等同剧情事件、地图或战斗规则。

## 剧情/事件对照表状态

| source_event_id | 证据定位 | 语义摘要 | HTML5 映射 | 状态 |
|---|---|---|---|---|
| （暂无） | IF 6607：根时间轴第 55 帧 / DoAction 9 / byte offset 6607；顺序后继 6612、跳转目标 6623 | 条件栈来源、变量语义及真假分支副作用仍未确认 | 不映射 | unverified |

**已语义核实的原作剧情事件：0 条。**

现有工具链可以建立结构索引、候选分支、操作数类型和局部控制流审查包；但要将候选提升为剧情事件，仍需在获授权的隔离环境中完成栈来源与运行时变量追踪、真假路径副作用观察、独立复核，并记录授权范围。不能将原创演示任务或战斗标记计入原作复刻率。

## main 与文档可追溯性

本轮对 main 的 `README.md` 和 `docs/story-audit/README.md` 内容读取均返回 404；因此不能声称 main 已包含开发分支上的故事审计表。本记录保留在独立文档 PR 中，不直接写 main。

## 下一阶段

1. 继续审查 PR #165—#170 的依赖链，避免把历史分支的大量无关提交直接合入 main。
2. 将背包/装备与战斗锁定状态做跨模块集成验证。
3. 继续原始 IF 6607 条件栈和双路径语义核验；证据不足时保持 unverified。
4. 保持所有公开游戏素材为原创 Q 版国风设计；改编和商业发行权利未确认前，不发布含第三方受保护剧情的商业成品。

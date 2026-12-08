# 仓库与原始 SWF 证据复核（2026-12-08）

## 本轮仓库状态

- 仓库：`mjw3177109/newjingyong2`，默认分支 `main`。
- 本轮检查时间：2026-12-08 11:23 UTC 左右。
- `main` 当前已知 SHA：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- 分支清单：`main`、`feature/demo-technique-progression-v1`、`feature/demo-technique-rules-v1`、`feature/engine-technique-settlement-v1`、`feature/html5-qstyle-foundation`、`fix/demo-technique-id-lookup`、`fix/technique-settlement-state-gates-v1`（共 7 条）。
- 开放 PR：#1–#6，共 6 个；均为 Draft。PR #6 base 为 `feature/engine-technique-settlement-v1`，head 为 `fix/technique-settlement-state-gates-v1`，head SHA 为 `656d2a5d1b40d5e6bd0d6ad2f2c0ef2cee86d808`，53 commits、31 changed files，GitHub 返回 `mergeable=true`。不代表应合并；本轮不合并。
- PR #6：[https://github.com/mjw3177109/newjingyong2/pull/6](https://github.com/mjw3177109/newjingyong2/pull/6)。

## 当前 head 的 CI 证据

针对 head `656d2a5d1b40d5e6bd0d6ad2f2c0ef2cee86d808`：

- Push Actions [#48029358549](https://github.com/mjw3177109/newjingyong2/actions/runs/48029358549)：completed / success。
- PR Actions [#48029369029](https://github.com/mjw3177109/newjingyong2/actions/runs/48029369029)：completed / success。
- 两次运行均有 4 个成功 Job：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`。
- 两次运行的 Job 步骤均明确包含 `Check legacy FFDec CLI on original SWF (private ephemeral export)`，步骤结论 success；不是跳过。
- Chromium Job 的步骤包含实际 headless Chromium 游戏运行、NPC Canvas 点击与刷新测试，均 success。
- 以上仅证明该 head 的自动化测试与 FFDec CLI 探针成功，不代表全量复刻完成，也不代表原作剧情语义已经解析。

## 原始 SWF 身份与可确认范围

- `main/jin.swf` 存在；Git blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- SWF 文件 SHA-256（既有结构证据）：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`。
- FFDec Java 8 私有临时导出在本轮对应的 Push 与 PR 工作流中均执行成功。原始 ActionScript、媒体和原始路径不作为公开工件。
- 已有结构统计：DoAction 2468、FrameLabel 243、DefineSprite 372。结构数量不能换算成剧情事件数量。
- 根时间轴第 55 帧 / DoAction ordinal 9 / IF offset 6607 的既有脱敏结构锚点：action SHA-256 `d1004ec542e6a47d89f882b6bc5e4bbfca5156d4ce03fa9d65646c61f45f5760`；fall-through 6612；branch 6623；relative displacement 11。
- IF 前条件栈来源、变量名/值、运行时可达性、真分支效果、假分支效果仍未知。结构邻接、Push 类型与 opcode 窗口均不足以证明任务、地图、NPC、对白或战斗语义。

## 正式剧情/事件对照表状态

当前正式表仍为空原作事件表：[docs/story-audit/README.md](README.md)。

- 已语义核实原作剧情事件：**0**。
- 可映射至 HTML5 的原作事件：**0**。
- 不把原创试玩事件（例如竹影试炼、演示武功、演示装备、奖励和数值）计入原作复刻率。
- 在获得适用的改编与商业发行权利前，不发布包含第三方受保护剧情的商业成品；不复用原 SWF 美术、音频或可识别素材。

## 下一阶段最小有效工作

1. 在隔离且具备相应访问权限的环境中，对 IF 6607 做完整 AVM1 操作数与跨基本块栈来源追踪。
2. 对同一初态分别验证条件真/假两条路径的可观测状态差分；保存脚本哈希、动作偏移、工具版本与复核记录，不公开脚本正文或媒体。
3. 在来源证据满足门禁前，不向原作事件表写入推测内容。
4. 游戏侧下一项独立开发可评估原创多敌人战斗：先定义兼容存档迁移、敌人实例 ID、目标选择、回合顺序、胜负/逃跑结算，再用 Node 与 Chromium 覆盖；不得把原创规则冒充原作机制。

本轮未修改 `main`，未合并任何 PR，未触碰其他仓库或自动化任务。

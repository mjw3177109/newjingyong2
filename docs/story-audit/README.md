# 原始 SWF 剧情/事件证据台账（main 基线）

> 本文件只登记可追溯的结构证据与语义核验状态。未完成语义核验的候选不得写成已解析剧情；本文件不包含 SWF 导出的对白、脚本原文、美术、音频或其他受保护素材。

## 1. 本次确认的源文件身份

| 字段 | 值 | 证据/限制 |
|---|---|---|
| 仓库路径 | `jin.swf` | main 分支 GitHub Contents API 可读取 |
| Git Blob SHA | `7ac95c272a71c06a86dc7dc772c647a0d1410f60` | 本轮读取返回的 Blob SHA；不是文件 SHA-256 |
| 文件 SHA-256 | 未在本轮复算 | 不将历史文档值冒充本轮独立校验 |
| 分析工具 | FFDec / Java 8 | 以对应提交的 Actions Job 实际执行结果为准 |
| 语义授权状态 | 未在本文件证明 | 仅在明确授权范围内进行原始数据分析；商业改编/发行权另行确认 |

## 2. 剧情与事件对照表

| source_event_id | 原始定位 | 已确认事实 | 语义摘要 | HTML5 映射 | 状态 |
|---|---|---|---|---|---|
| 暂无 | 暂无 | 暂无可独立复核的完整事件 | 不作推断 | 不映射 | unverified |

**已语义核实的原作剧情事件：0 条。**

## 3. IF 6607 候选审计记录

下列定位来自开发分支已有的结构审计记录，并非本次从原始 SWF 重新导出后独立复算：

- 候选位置：根时间轴第 55 帧 / DoAction 标签索引 9 / byte offset 6607。
- 已记录的控制流候选：顺序后继 6612、条件跳转目标 6623。
- 尚未确认：条件栈完整来源、操作数实际运行时值、变量/属性语义、真假分支的实际副作用、关联地图/NPC/道具/战斗状态。

因此 IF 6607 **保持 unverified，不映射到任何原作剧情事件**。

## 4. 事件升级为 verified 的必要证据

每条事件记录至少需要：

1. 源文件身份（Git Blob SHA 与独立 SHA-256）及 FFDec/Java 版本。
2. Action 所在帧、标签索引、字节偏移和边界校验。
3. 完整条件栈来源及每个操作数的数据类型。
4. 真假分支的控制流与可观察状态副作用。
5. 变量、地图、NPC、道具、数值或战斗字段的语义依据。
6. 第二种独立方法复核（例如受控运行时观察与静态反编译互证）。
7. 授权范围说明、证据文件定位、复核人/日期与结论。

缺少任一关键项时，状态只能是 `candidate` 或 `unverified`。

## 5. HTML5 对照原则

- 只将已核实的事件条件与流程要求映射到 HTML5；未核实事件不创建假映射。
- 人物、场景、道具、UI、图像、音频和文字表现均使用原创 Q 版国风设计。
- 不复制 SWF 美术、音频或可直接识别素材。
- 原创演示战斗、任务、标记和数值不得计入原作剧情复刻进度。
- 在改编及商业发行权利未确认前，不发布包含第三方受保护剧情的商业成品。

## 6. 当前缺口与下一步

1. 在获授权的隔离环境中重新计算源文件 SHA-256，并与 Blob 对应内容核对。
2. 对 IF 6607 补齐条件栈和真假路径副作用证据；否则维持 unverified。
3. 从可验证的原始脚本逐条建立事件记录，不按帧数/DoAction 数量推算剧情事件数量。
4. 逐步补充地图、数值和战斗字段的来源映射；每个字段单独标记证据等级。
5. 对 HTML5 功能分支采用小批量、以 main 为 base 的 PR，避免把大量历史分支提交整体带入主线。

## 7. 参考记录

- PR #170 的重复胜利测试及 SWF 证据边界记录：  
  https://github.com/mjw3177109/newjingyong2/blob/docs/round11-repeat-victory-and-swf-evidence-20261228/docs/reports/ROUND_20261228_REPEAT_VICTORY_AND_SWF_EVIDENCE.md
- 当前 main 原始文件：  
  https://github.com/mjw3177109/newjingyong2/blob/main/jin.swf


## 8. main 基线与自动化验收现状（2026-12-28）

本轮通过 GitHub Repository/Contents API 对 main 重新盘点：

- main HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- main 根目录目前仅列出 `FFDec/` 与 `jin.swf`；尚无 `src/`、`tests/`、`index.html`、`package.json` 或 `.github/workflows/`。
- main 的 `docs/story-audit/README.md` 在本次读取时返回 404；本台账仅存在于本 PR 分支，尚未进入 main。
- 本 PR head：`98cb550c399cc5c5e7247915fdfa989a1ddcb8fa`；相对 main 为 1 commit ahead、0 behind，变更仅新增本文件 68 行。
- 本 PR 分支未发现 `.github/workflows/validate.yml`，且按该分支 head 查询 Actions runs 返回空列表。因此本 PR 当前没有可报告的 Node/Chromium/SWF/FFDec CI 结果；不得把“无运行”写成通过或跳过。

### 整合约束

HTML5 可玩工程目前存在于 `feature/html5-qstyle-foundation` 等开发分支，而非 main。该分支的根目录和 `src/`、`tests/` 已有实际文件，但不能把其整条历史直接并入 main。后续应基于文件依赖和入口引用，按最小可运行闭包迁移原创 HTML5 文件，并在迁移 PR 中一并加入可执行的 Node/Chromium CI；SWF/FFDec 审计工作流须明确配置触发条件。每批迁移均以 main 为 base，逐批验证，避免一次性引入历史分支提交。

本节是仓库元数据和目录清单记录，不构成对 HTML5 功能、FFDec 本轮执行或原作剧情语义的验收。

## 9. 2026-12-28 独立 CI 复核（PR #170 head）

本节记录另一条 HTML5 功能分支 PR #170 的实际 GitHub Actions 结果。该次运行针对 PR #170 head `1ef89456d36ddb5641a93ca25d7fdc145ab29243`，GitHub PR merge ref 为 `fb5e7ca922611f7e845f346d0b3eb8b36a8afbae`；不是本台账 PR #172 自身的 CI，也不是 main 的运行。

- [Multi-enemy browser transaction E2E / run 52284805432](https://github.com/mjw3177109/newjingyong2/actions/runs/52284805432)：Chromium E2E job 成功，执行当前运行时多敌人交易流程测试。
- [HTML5 foundation CI / run 52284805443](https://github.com/mjw3177109/newjingyong2/actions/runs/52284805443)：Node 测试、Chromium 浏览器冒烟、SWF Inventory、FFDec Java 8 四个 job 均成功。
- FFDec Job 使用 Zulu JDK `1.8.0_514`；原始 `jin.swf` 的两次独立脚本导出均退出码 0，每次导出 4,560 个脚本文件；两次导出比较结果为 `stable`，字节级诊断记录 changed content paths 为 0。
- 语法证据台账报告 100 个 `unverified` 候选、0 个 verified story events；稳定候选汇总报告 83 个 stable literal jumps、0 个 verified story events。
- 以上结果证明 FFDec Java 8 导出及结构证据生成工作流在该 PR merge ref 上可重复执行；不证明 100 个候选的剧情含义，也不证明 IF 6607 的条件语义或原作地图/数值/战斗语义。
- 该 Actions 运行的 artifacts 只包含 source-free 结构索引、审计摘要和日志指纹；原始反编译脚本目录及原始 FFDec 日志保留在临时目录并清理，不将受保护脚本文本写入公开交付物。

**更新后的语义门禁：已语义核实的原作剧情事件仍为 0 条。** PR #170 的浏览器测试使用原创演示遭遇与 checkpoint fixture，不构成原作剧情复刻证据。

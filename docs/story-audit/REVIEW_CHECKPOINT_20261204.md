# 本轮仓库与 IF 6607 证据复核（2026-12-04）

## 仓库状态（本轮实时读取）

- 仓库：`mjw3177109/newjingyong2`，默认分支 `main`。
- `main`：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- 开发分支 `feature/html5-qstyle-foundation`：`b0d3f159d4021464a231e994a5476154b97575b1`。
- PR [#1](https://github.com/mjw3177109/newjingyong2/pull/1)：open、Draft、base=`main`，head 与开发分支一致；334 个文件，+22,287 / -0。
- 仓库最近 push：2026-11-25T23:22:26Z；本轮读取时未发现 11 月 25 日之后的新提交。
- 最新 head 的 Push Actions [#45720863297](https://github.com/mjw3177109/newjingyong2/actions/runs/45720863297) 与 PR Actions [#45720871176](https://github.com/mjw3177109/newjingyong2/actions/runs/45720871176) 均 completed/success。Push 运行的 html5-tests、browser-smoke、swf-inventory、ffdec-java8-probe 四项作业均成功；FFDec 步骤真实执行成功。

## SWF 与 FFDec 证据

本轮从开发分支递归 Git tree 确认 `jin.swf` 存在，文件大小 24,206,878 bytes，Git blob SHA 为 `7ac95c272a71c06a86dc7dc772c647a0d1410f60`。注意：Git blob SHA 不是文件 SHA-256。

本轮下载并独立解包最新 Push Actions #45720863297 的三个脱敏工件：

| 工件 | Artifact ID | ZIP SHA-256（与 GitHub digest 一致） |
|---|---:|---|
| if6607-structure-evidence | 15071228749 | `fcb9dd85e33b4e281c6d615534a36fcaef121ec8d1fc219e86883d5ecd4bbd51` |
| if6607-push-type-evidence | 15070884525 | `d37d5a0c290f5c85ec1047d4bddee66271e6f0148ea6521641d9b861692caa5b` |
| if6607-predecessor-boundary-evidence | 15071119091 | `7b78b79c902249d77411c7563fcdbb644a297a0ee0a3bcba9ec6fc3c734d07da` |

实际读取的结构 JSON 再次确认：

- `source_swf_sha256`：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- `action_sha256`：`d1004ec542e6a47d89f882b6bc5e4bbfca5156d4ce03fa9d65646c61f45f5760`
- 根时间轴 frame 55 / DoAction ordinal 9 / IF offset 6607。
- fall-through offset 6612；branch offset 6623；relative displacement 11。
- 静态窗口：6612 Push；6622 SetVariable；6623 Push；6628 GetVariable；6629 Push；6637 Less2。
- Push 类型工件：6612 类型代码 [8,7]（两个值）；6623 类型代码 [8]；6629 类型代码 [7]。只核验编码类型，不公开或推断字面值。
- predecessor 工件：IF 6607 的直接前驱为 6606 / opcode 12；SetVariable 6622 的直接前驱为 6612 / opcode 96。

## 语义边界与剧情对照表

三个工件均明确标记 `static-only` 或 `unknown`。本轮未取得操作数实际字面值、变量名、条件栈来源、运行时可达性，也未在相同初态下分别执行两条分支。因此：

- `condition_stack_origin=unknown`
- `assignment_stack_origin=unknown`
- `true_path_effects=unknown`
- `false_path_effects=unknown`
- 已核实原作剧情事件：**0**
- 可映射至 HTML5 的原作事件：**0**

本轮只确认结构和工件完整性，不把 Push / SetVariable 的静态相邻关系解释为任务旗标、NPC、地图、道具或战斗效果。正式对照表仍以 [README.md](README.md) 的空原作事件表为准；原创演示事件不计入原作复刻。

## 下一阶段的最小有效工作

1. 在具备原始内容访问权的隔离环境中，按上述双哈希锚点读取完整 AVM1 操作数与常量池引用。
2. 对 IF 条件做跨基本块栈追踪，证明条件值来源及 SetVariable 的目标和值；不能只依据相邻指令猜测。
3. 在相同初始状态下分别执行真假路径，记录可观测状态差分，并由独立复核者确认。
4. 只有满足上述证据门禁后，才在正式剧情/事件表新增一行并实现 HTML5 对应事件与回归测试。

本轮未修改 `main`，未公开反编译源码、对白、美术或音频；PR 继续 Draft。原作改编和商业发布授权仍需单独确认。

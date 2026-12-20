# FFDec Java 8 真实执行与双导出复核（2026-12-19）

## 本轮结论

PR #67 的最新提交 `73a8dcf5d858ab477cc16d51d489431008a14afe` 已触发 GitHub Actions：

- [Actions run #50443263800](https://github.com/mjw3177109/newjingyong2/actions/runs/50443263800)：`completed / success`。
- 四个 Job 均成功：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`。
- FFDec Job ID：`155644324095`；步骤 4「Check legacy FFDec CLI on original SWF (private ephemeral export)」成功，步骤 5–15 的脱敏证据生成/上传步骤均成功。
- 日志明确记录 Java 8 环境（Zulu JDK 8.0.514）、FFDec CLI 两次退出码均为 0。
- 两次独立导出各得到 4,560 个脚本文件；来源 SWF SHA-256 均为 `d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`。
- 双导出比较结果为 `stable`，内容变化脚本数为 0。日志指纹显示 `a_b_different`，但脚本内容比较稳定；日志差异原因仍未知，不将日志差异解释为脚本差异。

## 可复核工件

以下均为 GitHub Actions 脱敏工件，不包含反编译脚本全文、原始对白、美术或音频：

| 工件 | Artifact ID | 大小 |
|---|---:|---:|
| ffdec-source-free-script-index | 17292080031 | 254,573 bytes |
| ffdec-source-free-review-queue | 17291925590 | 9,784 bytes |
| ffdec-source-free-syntax-evidence | 17291596436 | 11,485 bytes |
| ffdec-source-free-frame-jumps | 17291865771 | 10,584 bytes |
| ffdec-source-free-reproducibility | 17292015314 | 658 bytes |
| ffdec-source-free-stable-audit-set | 17291746017 | 9,711 bytes |
| ffdec-source-free-drift-diagnostics | 17292015318 | 532 bytes |

[查看全部工件及运行日志](https://github.com/mjw3177109/newjingyong2/actions/runs/50443263800)

## SWF 身份与证据边界

- GitHub main 上 `jin.swf` 的 Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`（这是 Git Blob SHA，不是文件 SHA-256）。
- FFDec 导出日志中的源文件 SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`。
- 本次执行证明：该工作流所取的原始 SWF 可由 FFDec CLI 在 Java 8 下导出，并且两次导出脚本索引稳定。
- 本次执行不证明任何特定脚本已完成语义审计；稳定导出不等于剧情、事件、地图、数值或战斗机制已确认。

## 剧情/事件对照表状态

原作事件表继续为空，已语义核实原作剧情事件 **0 条**，可映射到 HTML5 的原作事件 **0 条**。

IF 6607 仍仅是结构候选。条件栈来源、变量名/值、真假分支的运行时副作用、地图归属均未完成独立核实。不得把匿名脚本索引、Opcode 邻接关系或原创试玩事件登记为原作剧情证据。

## 下一步

1. 在授权隔离环境中，从匿名候选队列选择单个脚本，按源 SWF SHA-256、脚本内容 SHA-256 与 FFDec 版本锁定对象。
2. 仅在私有环境追踪完整 AVM1 操作数、常量池和控制流；公开材料仅记录哈希、偏移、脱敏摘要。
3. 对候选条件在相同初态下分别核验真假路径及可观察副作用。
4. 只有经独立复核且权利范围明确后，才新增原作事件表条目和 HTML5 对应测试。

本记录不包含原始反编译源码或受保护素材；不修改 main，不改变游戏运行时代码，不代表取得改编或商业发布授权。

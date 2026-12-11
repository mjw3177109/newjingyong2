# 2026-12-08 多敌人网关 CI 失败复核与夹具修复

## 本轮发现

PR #7 最新可查询的 PR workflow run：48213249262（run 2027），关联提交 c836e7121e716bca30bf11f5ea2822fd973ff19a。

- `html5-tests`：failure，454 项中 452 pass、2 fail。
- 失败用例：`victory sets the engine quest flag and skips enemy retaliation` 与 `completed-quest rematch requires returning beside the elder`。
- `browser-smoke`：success。
- `swf-inventory`：success，包含真实 jin.swf 的结构性、操作码/深度索引和 IF 6607 结构交叉检查。
- `ffdec-java8-probe`：skipped（PR 事件不执行该 job）；本轮没有新的 FFDec Java 8 执行证据。

## 根因

不是生产引擎代码崩溃，而是两项新测试构造了不符合 `parseSave()` 契约的“completed”存档：

1. 仅将 quest 改成 completed 并设置 banditBeaten，未同时设置 herbTaken 与清心草/竹纹短剑奖励。
2. 胜利用例模拟返回老人后，也没有模拟老人交互完成任务的合法后置状态。

`parseSave()` 正确拒绝了这些不可能由正式流程产生的状态；测试错误地期待网关接受它们。

## 最小修复

提交 `eb1ed4a4c9f7b05a4d09a1e58a39a015b1d2e8a0`：

- 仅修改 `tests/multi-enemy-engine-gateway.test.mjs`。
- 两个 completed-quest 测试夹具补齐 `herbTaken=true`、清心草和竹纹短剑。
- 胜利用例显式模拟“返回老人并完成任务”的独立步骤。
- 未放宽 `parseSave()` 校验，未修改 main。

## 待验收

本修复已推送到 `feat/multi-enemy-battle-core-v1`。必须等待该提交的新 Push/PR Actions；本记录不预先宣称测试通过。

## SWF/剧情边界

本轮从 main 读取的 `jin.swf` Blob SHA 为 `7ac95c272a71c06a86dc7dc772c647a0d1410f60`。本轮 SWF inventory job 成功，但 FFDec Java 8 job skipped。剧情审计表仍记录已语义核实原作事件为 0；不得把 IF 结构、操作码或原创试玩事件当作原作剧情证据。

## 下一阶段

1. 验收 eb1ed4a 的 Node 全量测试、Chromium、SWF inventory。
2. 在允许执行的 Push workflow 中单独确认 FFDec Java 8 探针，不用 PR job 的 skipped 代替。
3. 修复测试通过后再评估多敌人 UI/存档的真实接线；先核实 main.js 是否已调用网关，避免仅凭模块存在宣称可玩。

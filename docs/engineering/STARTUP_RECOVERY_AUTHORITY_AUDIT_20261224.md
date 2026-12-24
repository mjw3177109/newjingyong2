# 2026-12-24 启动恢复权威边界审计

## 结论

当前分支的浏览器恢复能力已覆盖竹径双键恢复、群战 session 恢复和村庄拾取的只读 World Session 投影；但**普通手动存档尚未接入页面启动时的自动恢复**。PR #112 的 Chromium 测试验证的是刷新后读取存档并在测试脚本中显式调用 `restoreLegacyVillageSession()`，不是验证页面启动自动恢复，也不是把 World Session 设为权威状态。

本报告是对分支 `fix/legacy-village-restore-sidecar-shape-v1`、HEAD `a4b24a97b281352c331dfea2fedf6d34ff859604` 的代码审计，不修改运行时代码。

## 直接代码证据

| 证据文件 | 可复核事实 | 影响 |
| --- | --- | --- |
| `src/main.js` | 启动时先执行 `inspectLegacyRecoveryStorage(browserStorage)`，随后 `let state=initialState()` | 普通游戏状态默认从新游戏初始值开始 |
| `src/main.js` | `recoveryPlan.candidates.multiEnemy` 存在时，将其 checkpoint、eventHistory、techniqueProgression 和 combat encounter 装入内存 | 群战恢复属于启动恢复路径 |
| `src/main.js` | `recoveryPlan.candidates.bamboo` 存在时，从已验证的 bamboo entry 恢复村庄 checkpoint | 竹径恢复属于启动恢复路径 |
| `src/legacy-recovery-storage-preflight.js` | 只读取 bamboo session、bamboo entry、multi-enemy session 三个键 | 普通手动存档键不在该 preflight 快照内 |
| `src/main.js` | 普通手动存档键为 `jianghu-q-save-v1`；`load()` 由 `#load` 按钮触发 | 普通手动存档需要玩家显式点“读取进度” |
| `src/browser-checkpoint.js` / `src/demo-progress-checkpoint.js` | 提供严格的 checkpoint 解码与版本校验 | 可复用现有解析器，不应另造宽松 JSON 解析 |
| `tests/browser_legacy_village_session_restore.py` | 页面刷新后断言 localStorage 原始字节不变，再通过测试代码动态 import 并调用恢复桥 | 证明恢复桥在浏览器中可用，不证明 UI 启动时自动读取普通存档 |

## 当前状态来源与启动行为

1. 普通游戏 checkpoint：`jianghu-q-save-v1`，由手动保存写入，当前页面启动路径没有将其作为初始状态自动解码。
2. 竹径入口与 session：`BAMBOO_ENTRY_STORAGE_KEY`、`BAMBOO_SESSION_STORAGE_KEY`，由启动 preflight 成对校验。
3. 群战 session：`MULTI_ENEMY_SESSION_KEY`，由启动 preflight 校验 session、checkpoint、战斗快照、遭遇白名单、玩家 HP 和入口位置。
4. 村庄 World Session：`restoreLegacyVillageSession()` 从调用者提供的 legacy state 与 region sidecar 构建只读投影；它本身不读浏览器 Storage，也不负责启动时选择权威状态。

因此，当前不能宣称“World Session 已接管启动”或“普通存档刷新自动恢复”。准确表述是：部分区域 session 在启动时恢复；普通手动存档仍通过显式读取入口恢复；村庄 World Session 仍是由命令桥临时构建的只读投影。

## 不应直接切换 authority 的原因

- 普通存档与竹径入口快照可能代表不同时间点；竹径 entry 是进入区域时保存的返回点。
- 群战 session 内嵌 checkpoint 与 combat save，必须联合校验，不能只恢复游戏 checkpoint。
- 手动存档、导入、重开、竹径成对键、群战终态键之间存在清理/覆盖顺序约束。
- 当前恢复代码采用 fail-closed 与精确读回/补偿回滚；启动协调器不能在读取失败时静默回退到新游戏并覆盖唯一存档。
- World Session projection 当前拒绝 dialog、普通战斗、竹径 session 和群战 encounter 等非安全状态，不能强制作为所有启动状态的唯一模型。

## 下一阶段最小实现顺序

### P0 — 只读启动计划，不改写存档

1. 扩展 preflight，使其在同一捕获阶段读取普通存档键及现有三个区域恢复键；每个键只读一次。
2. 对普通存档使用 `decodeDemoProgressCheckpoint()`，兼容已支持的旧 envelope 版本；不接受畸形或超限数据。
3. 输出显式计划：`fresh`、`manual-save`、`bamboo-session`、`multi-enemy-session` 或 `blocked`。若多个互斥来源同时存在且没有已验证的优先规则，必须 `blocked`，不得猜测优先级。
4. 对 `blocked` 保留原始键并锁定输入；不得删除、覆盖或自动修复用户数据。

### P1 — 单一启动协调器

1. 仅消费 P0 的不可变快照，不在恢复过程中重新读取 Storage。
2. 按显式恢复计划构建一次运行时状态；所有状态解析都复用现有严格 decoder。
3. 保持 Legacy Canvas checkpoint 为当前权威状态；World Session 仅在状态满足投影前置条件时构建为只读派生视图。
4. 启动成功前不调用 `paint()` 的可玩路径，不允许用户输入提前改变状态。
5. 不自动清理任何有效键；清理只能属于经过测试的显式事务。

### P2 — 必须新增的浏览器验收

- 普通手动存档：保存 → 整页刷新 → 自动恢复任务/背包/装备/事件历史/招式进度。
- 旧版合法 checkpoint：兼容读取且不改变原始字节。
- 普通存档损坏/超限：blocked，原始字节保持不变，不进入新游戏。
- 普通存档与竹径双键并存：按已定义规则恢复或 fail closed，不允许错位区域。
- 普通存档与群战 session 并存：验证 checkpoint 与 encounter 绑定；不允许旧终态覆盖新进度。
- Storage 读取异常：blocked，不清键、不伪造新游戏。
- 所有场景在 Chromium 实际执行；Node 单测仅作补充。

## 原作 SWF 证据边界

本次启动架构审计不增加任何原作剧情证据。仓库剧情审计表当前明确记录：

- `verified_story_events=0`
- `ready_for_html5_mapping=0`
- 结构候选 IF 6607（根时间轴第 55 帧 / DoAction 9 / 顺序后继 6612 / 分支目标 6623）仍为未验证结构候选。
- FFDec Java 8 导出成功、脚本数量、操作码窗口和分支坐标都不能替代条件栈来源、真假路径副作用及运行时复核。

原作事件对照表保持空白；原创演示事件不得冒充原作事件。未确认改编及商业发行权利前，不发布含第三方受保护剧情的商业成品。

## 验收原则

本报告只记录已从代码直接观察到的启动行为与下一阶段门禁。任何实现都必须以单独 PR 提交，并通过 Node、Chromium、SWF Inventory、FFDec Java 8 的实际执行结果验收；Skipped 不计成功。
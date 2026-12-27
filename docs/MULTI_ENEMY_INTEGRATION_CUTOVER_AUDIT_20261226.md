# 多敌人战斗接入当前 HTML5 主开发线：2026-12-26 集成审计

## 本轮已复核的仓库锚点

- 仓库：`mjw3177109/newjingyong2`
- 默认分支 main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 主开发分支：`feature/html5-qstyle-foundation`
- 主开发分支相对 main：952 ahead / 0 behind（GitHub Compare API）
- 本审计分支基于主开发分支 HEAD：`9480e928c32ac74f28cf6948c61444a43381b937`
- 本轮最新装备浏览器测试 PR #136：`9bdbfcb5c4f1b4fc24f6d1cfdfac6a5cb5a03d4b`

## 本轮实际验收结果

PR #136 的 Push run [51927849200](https://github.com/mjw3177109/newjingyong2/actions/runs/51927849200) 与 PR run [51927863035](https://github.com/mjw3177109/newjingyong2/actions/runs/51927863035) 均 completed / success。逐项读取 Job Steps 后确认：

- `html5-tests`：success
- `browser-smoke`：success；包含真实 Chromium 装备存档失败回滚、装备刷新恢复、实际伤害变化、卸下后刷新恢复
- `swf-inventory`：success；包含原始 SWF 结构、根时间轴索引、IF 6607 结构/操作数类型/前置指令、精灵时间轴和深度索引等步骤
- `ffdec-java8-probe`：success；Java setup 与原始 SWF 私有临时导出步骤实际执行成功

装备测试中的竹纹短剑、攻击 12/16、敌人 28 HP 均是原创 Demo 夹具，不是原作数值。

## 多敌人功能分支与当前主开发线的真实差异

GitHub Compare：

`feature/html5-qstyle-foundation...feat/multi-enemy-battle-core-v1`

返回：

- status：diverged
- multi-enemy 分支 ahead：249
- multi-enemy 分支 behind：1
- merge base：`5582dc8726d04a113ae1de85fbac83386b531dbb`

差异文件明确涉及 `src/engine.js`、`src/main.js`、`index.html`、`package.json`、存档模块、浏览器测试和大量 Node 测试；不是一个可以安全直接合并的单文件功能分支。

### 已读取的源码事实

当前主开发线（本轮装备 PR 的源码）：
- `src/engine.js` 使用 `SAVE_VERSION = 2`。
- combat 精确 schema 为 `enemyHp / enemyMaxHp / guard`。
- `battle()` 仍按单敌人快照结算。
- 装备属性通过 `attackDamage(state)` 计算，并已由 PR #136 的 Chromium 测试验证。

多敌人功能分支：
- 引入 MP 字段和 V3 存档迁移。
- 增加 `src/multi-enemy-battle.js`、回合计划、敌方阶段、session storage、engine gateway、combat controller 等模块。
- `multi-enemy-engine-gateway.js` 通过 `parseSave(JSON.stringify(state))` 校验状态，再调用多敌人回合控制器。
- `MULTI_ENEMY_BATTLE_CORE_V1.md` 明确承认多敌人核心与当前正式单敌人引擎尚未完成统一接入；部分行动计划只生成敌方行动意图，不代表已执行 AI 或完整战斗。
- 分支自身的 Chromium 测试覆盖独立敌人 HP、目标选择和刷新恢复，但该证据属于该分支，不能转移声称为当前主开发线已验收。

## 集成决策：不直接合并 249 个提交

当前两个分支的存档 schema、战斗状态边界、UI 接线和 CI 测试集合均有差异。直接合并可能覆盖当前已验证的 World Checkpoint 事务、装备属性和单敌人回归。

下一步采用最小迁移序列：

1. 以当前主开发线为基准，先移植纯函数遭遇模型与 turn planner（不改 `engine.js`、`main.js` 和存档）。
2. 在当前 Node 测试体系中验证敌人 ID、目标选择、存活队列、全灭条件和不可变快照。
3. 新增引擎拥有的结构化多敌人转移 API；保留旧 `battle()` 单敌人存档读取契约。
4. 将多敌人遭遇状态纳入唯一 World Checkpoint 的事务边界，禁止独立 sidecar 与权威存档出现双写不一致。
5. 最后接入 Canvas 目标选择与敌方阶段，并运行 Chromium 故障注入、刷新恢复、胜负/逃跑测试。
6. 在 Push 与 PR 两种触发方式下，Node、Chromium、SWF Inventory、FFDec Java 8 均实际成功后，才将该迁移批次标为验收。

## 原始 SWF 与剧情证据边界

当前可复核的原始文件身份与结构来源见 [SWF_SOURCE_EVIDENCE_20261030.md](../SWF_SOURCE_EVIDENCE_20261030.md)：

- SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- CWS / SWF 8 / 12 FPS / 10,851 帧
- 43,587 tags、2,468 DoAction、243 FrameLabel、372 DefineSprite

这些是结构统计，不是剧情事件。IF 6607 的栈来源与真/假分支副作用仍未完成语义核验；已语义核实原作事件数仍为 **0**。本轮成功的 SWF Inventory 和 FFDec Java 8 工作流仅证明探针/结构审计执行成功，不升级为剧情语义证据。

不得将原创 Demo 的人物、地图、任务、装备、战斗数值填入原作事件对照表。未确认改编与商业发行权利前，不发布包含第三方受保护剧情的商业成品；不复用原 SWF 美术、音频或可识别素材。

## 本轮结论

PR #136 的装备—战斗联动在两套 CI 中均已通过。多敌人已有可复用的纯函数模块和浏览器测试，但其分支与当前主开发线严重分叉，且仍存在存档 schema / 引擎接入差异。下一步应做小批量移植，而不是合并整条历史分支。

## 2026-12-26 18:25 UTC 增量复核：PR #146 输入快照与当前接入边界

### 仓库锚点更新

- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- `feature/html5-qstyle-foundation`：`9480e928c32ac74f28cf6948c61444a43381b937`
- Compare API：952 ahead / 0 behind；比较结果文件上限 300，故本审计只引用 ahead/behind，不把返回文件数解释为完整差异文件总数。
- PR #146 head：`45fcf9f99e52b2d7d0687562a742ceb112cd2c40`，base 为 PR #145 分支 `feature/multi-enemy-adapter-hostile-state-guards-v1`；PR #146 仍为 Open / Draft，未合并。

### PR #146 的双触发 CI 复核

- PR run [51989427112](https://github.com/mjw3177109/newjingyong2/actions/runs/51989427112)：completed / success。
- Push run [51989421750](https://github.com/mjw3177109/newjingyong2/actions/runs/51989421750)：completed / success。
- 两次运行的 Node、Chromium、SWF Inventory、FFDec Java 8 四个 Job 均 completed / success；PR run 的四个 Job ID 分别为 160743964432、160743964607、160743964659、160743964720。
- Chromium 步骤实际执行 HTML5 浏览器冒烟、NPC Canvas 点击与刷新。
- SWF Inventory 实际执行根时间轴 DoAction、IF 6607 前置指令与 Push 类型、深度/精灵放置、条件边与本地控制流等 source-free 结构审计。
- FFDec Java 8 Job 实际执行原始 SWF 私有临时导出，并只上传 source-free 脚本索引、语法证据、可重复性与哈希漂移诊断。部分可选第三次导出诊断因输入文件不存在而未生成工件；不将其记作剧情解析失败或成功。

### 本轮重新读取的适配器事实

- `src/multi-enemy-engine-adapter.js` 将普通数据记录、玩家、装备、背包和命令转换为快照；拒绝访问器、非普通对象、稀疏/访问器背包及可观察到的 Proxy trap 异常。
- 攻击伤害由当前引擎 `attackDamage()` 计算；适配器再将严格的 `{ targetId, damage }` 命令传给纯多敌人 reducer。
- 当前适配器返回的是 reducer 结果快照；它没有在 `src/engine.js` 内提交玩家 HP / 背包变化，也没有把遭遇状态写入 World Checkpoint。它是引擎与纯规则之间的适配层，不是完整战斗事务。
- 当前主开发线 `src/engine.js` 仍使用 `SAVE_VERSION = 2`，战斗字段为单敌人 `enemyHp / enemyMaxHp / guard`。多敌人结果不能直接写进现有单敌人 combat 字段。

### 已明确的下一道实现门禁

在接 Canvas 前，先新增一个**纯函数、无持久化副作用的世界状态转移边界**，输入为经过校验的 World Checkpoint 与多敌人命令，输出必须同时包含：
1. 新玩家 HP / 背包（服药时）；
2. 新遭遇快照 / 回合 / 胜负状态；
3. 一次性奖励或事件标记的待提交描述（不在 reducer 内直接写 Storage）；
4. 可由现有 World Checkpoint 事务一次提交的完整新 checkpoint。

Node 测试需覆盖：攻击、格挡、服药消耗/治疗、无效服药不推进敌方回合、胜利不反击、失败终止、重复结算不重复发奖、输入不变。随后再用 Chromium 故障注入验证 Storage 写入失败时 UI 与权威 checkpoint 均回滚。禁止另建并行多敌人 sidecar 作为第二权威存档。

### 原始剧情证据状态（未改变）

本轮 SWF Inventory / FFDec 成功只证明结构探针和私有导出流程成功。现有剧情对照表仍为 0 条已语义核实原作事件；IF 6607 条件栈来源与真假分支状态副作用仍 unknown。没有新增原作地图、角色、对白、战斗数值映射。


## 2026-12-26 12:24 PST 每小时增量复核：分支命名与事务模块范围纠偏

### 仓库状态（GitHub API 实测）

- 默认分支：`main`，HEAD `f960b9a7405faca04ca313606ab1b236d85ed4bf`（提交日期 2026-10-30，提交说明“金庸群侠传第一版”）。
- 主开发线：`feature/html5-qstyle-foundation`，HEAD `9480e928c32ac74f28cf6948c61444a43381b937`。
- GitHub Compare：主开发线相对 main 为 952 ahead / 0 behind（与上方基准一致）。
- PR #145、#146 均 Open / Draft / 未合并；PR #137 仍 Open / Draft。PR #146 head 为 `45fcf9f99e52b2d7d0687562a742ceb112cd2c40`，base 为 PR #145 分支，不是 main。
- PR #146 的 Push run `51989421750` 与 Pull Request run `51989427112` 均 completed / success。对 PR run 的 jobs/steps 逐项读取，Node、Chromium、SWF Inventory、FFDec Java 8 四个 Job 及其实际步骤全部 success；FFDec 的原始 SWF 私有临时导出和 source-free 证据上传步骤实际执行成功。

### 新发现：一个分支名称与实际功能范围不一致

GitHub Compare 对 `feature/html5-qstyle-foundation...feat/combat-victory-checkpoint-transaction-v1` 返回：

- ahead 11 / behind 0，merge base 正好是当前主开发 HEAD。
- 变更文件仅涉及 `src/npc-quest-checkpoint-transaction.js`、`src/main.js`、NPC quest 浏览器/Node 测试、package 与 workflow。
- 读取该分支的 `src/npc-quest-checkpoint-transaction.js`，实际导出的是 NPC 任务奖励/检查点事务；不是多敌人战斗胜利事务。
- 因此分支名 `feat/combat-victory-checkpoint-transaction-v1` 不能作为“战斗胜利检查点事务已经实现”的证据。不得仅凭分支名把它接入多敌人战斗。需要后续单独核验该事务函数的输入/输出、Storage 提交位置、失败回滚和重复奖励防护，并明确其实际服务于 NPC 任务流程。

### 当前多敌人接入边界（再次确认）

- 当前主开发线的 `src/engine.js` 仍为 `SAVE_VERSION = 2`，战斗状态仍是单敌人 `enemyHp / enemyMaxHp / guard`。
- PR #146 只提供装备状态读取与多敌人纯 reducer 之间的输入快照适配，不提交玩家 HP / 背包与 World Checkpoint。
- 多敌人核心、敌方阶段、玩家回合、装备适配均有独立 PR；这些 PR 仍未合并到主开发线。
- 不能把多个堆叠 PR 的 green CI 当成主开发线已包含这些功能，更不能称为浏览器完整战斗已完成。

### SWF / FFDec 证据边界

- 原始文件身份及结构仍以 `docs/SWF_SOURCE_EVIDENCE_20261030.md` 为准：SHA-256 `d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`；CWS / SWF 8 / 12 FPS / 10,851 帧 / 43,587 Tags / 2,468 DoAction。
- 本轮 PR #146 的 SWF Inventory 对 IF 6607 的边界、Push 类型、前置指令、控制流和精灵/深度关系检查成功；FFDec Java 8 私有临时导出成功。
- 本轮未下载解包新的 FFDec Artifact 逐条审查原始脚本；因此没有新增剧情语义发现。剧情审计表仍为 0 条已语义核实原作事件，IF 6607 条件栈来源及真/假分支效果仍 unknown。
- 结构统计、操作码类型窗口和导出成功不能替代事件条件、变量语义、地图归属、运行时双分支效果的独立核验。

### 下一批实施门禁

1. 先把 NPC 任务事务与多敌人战斗事务分开命名、分开测试，不以旧分支名称推断能力。
2. 在当前主开发线上设计真正的 `multiEnemyTurn -> checkpoint candidate` 纯函数，输出玩家 HP、背包、遭遇状态、胜负与一次性奖励描述；不在 reducer 内直接写 Storage。
3. 复用现有 World Checkpoint 唯一提交入口；验证 Storage 写失败时 UI 与 checkpoint 一致回滚。
4. 对药品、武功、逃跑分别加入 Node 状态转移测试，再做 Chromium 实际点击/刷新/故障注入。
5. 任何进入原作剧情映射的记录，必须先有私有 FFDec 脚本定位、条件栈来源、真假路径副作用、独立复核和权利范围证据。当前 ready_for_html5_mapping 仍为 0。


## 2026-12-26 13:22 PST 增量复核：World Checkpoint 事务与战斗胜利浏览器用例

### 本轮新增源码核验

检查了分支 `test/combat-victory-checkpoint-atomicity-v1`，该分支相对当前主开发线 `feature/html5-qstyle-foundation` 为 45 ahead / 0 behind。读取了以下真实文件：

- `src/world-checkpoint.js`：定义 `jianghu-world-checkpoint-v1` 聚合信封，当前包含 `gameCheckpoint`、`regionSession`，并验证游戏/竹径区域入口位置配对。
- `src/world-checkpoint-storage.js`：使用单一键 `newjingyong2:world-checkpoint:v1`；写入后精确读回；写入/读回失败时尝试恢复先前值。
- `src/world-checkpoint-bootstrap.js`：优先读取 World Checkpoint；若该键存在但损坏则 fail closed，不回退到旧存档；仅当键不存在时尝试旧版迁移。
- `tests/browser_combat_victory_world_checkpoint.py`：Chromium 用例先准备原创 Demo 战斗存档，再注入 Storage 静默写入失败，验证失败时胜利事件标记不泄漏；恢复 Storage 后击败敌人，检查胜利标记与战斗终态共同写入并在刷新后恢复。

### 必须保留的边界

- `world-checkpoint.js` 文件头明确说明它是序列化接缝，尚不是运行时权威状态拥有者。
- `world-checkpoint-storage.js` 文件头明确说明尚未接入 Canvas runtime。
- 该分支的 World Checkpoint 测试和 PR #133 的浏览器胜利事务用例，属于各自分支证据；不能推断当前主开发分支已包含这些变更。
- `test/combat-victory-checkpoint-atomicity-v1` 相对主开发线 45 ahead / 0 behind，虽然没有 behind，但仍是独立分支；必须先核对其完整 PR 依赖链、CI 和文件差异，再决定移植，不能仅按分支名合并。
- 本轮没有读取该分支对应的完整 Actions 运行及所有 Job Steps，因此不在本审计中宣称其浏览器事务用例已通过。

### 对下一阶段实施顺序的修正

1. 先确认 PR #133 的 head/base、最新 commit 与 Node/Chromium/SWF Inventory/FFDec Java 8 的实际运行结果。
2. 将 World Checkpoint codec/storage/bootstrap 的成熟部分作为独立基础层评估；它当前仍未接管 Canvas runtime。
3. 再审查 PR #133 的战斗胜利事件账本提交顺序，确认失败时内存状态与持久化状态一致。
4. 在当前主开发线上建立一条从已验证 World Checkpoint 基础分支出发的最小移植链；不要把 45 个提交整体带入，也不要把多敌人战斗 reducer 与存档提交混成一个未经验证的大改动。
5. 通过 Node、真实 Chromium Storage 故障注入、刷新恢复，再执行 SWF Inventory 与 FFDec Java 8，方可标记本批集成验收。

### 原作 SWF / 剧情状态

本轮读取的是原创 HTML5 Demo 的 World Checkpoint 和测试代码，不是原始 SWF 的剧情语义证据。未下载并独立解包本轮 FFDec 工件，也未获得 IF 6607 条件栈来源或真/假分支副作用的新证据。已语义核实原作事件数保持 **0**；不得将 Demo 的试炼者、战斗 HP、胜利标记或存档行为登记为原作剧情/数值。


## 2026-12-26 13:24 PST 复核补充：PR #133 的战斗胜利事务 CI 已完成

### PR / commit / Actions 证据

- PR #133：`test: commit combat victory and event marker atomically`，Open / Draft；[PR #133](https://github.com/mjw3177109/newjingyong2/pull/133)。
- 对应浏览器测试分支当前 head commit：`ae4d8ea36266b7e4af59c542867229362b4bc3c6`（提交说明：`ci: run combat victory checkpoint regression in Chromium`）。
- Pull Request run [51908648790](https://github.com/mjw3177109/newjingyong2/actions/runs/51908648790)：completed / success。
- Push run [51915388525](https://github.com/mjw3177109/newjingyong2/actions/runs/51915388525)：completed / success。
- 逐项读取 PR run 的四个 Job Steps：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe` 均 success；浏览器步骤明确包含 `Verify combat victory commits to the world checkpoint`；FFDec 步骤明确包含 `Check legacy FFDec CLI on original SWF (private ephemeral export)`。
- Push run 的四个 Job 均 success；抽查的 Node 静态/单测、Chromium 实际游戏与战斗胜利事务、SWF header/tags inventory、FFDec 私有临时导出步骤均 success。

### 本轮验证到的真实行为

PR #133 的说明与 `tests/browser_combat_victory_world_checkpoint.py` 一致：在原创 Demo 战斗中注入 World Checkpoint Storage 静默写入失败，确认失败时战斗状态保持旧检查点、胜利事件标记不提前泄漏；恢复 Storage 后再完成胜利，验证战斗终态和事件标记共同持久化，并在刷新后恢复。

这是**PR #133 所在分支**的真实 Chromium 验收证据，不代表当前主开发线或 PR #146 的分支已经包含 World Checkpoint runtime cutover。World Checkpoint codec/storage 文件自身仍声明尚未接管 Canvas runtime；必须继续核验 PR #133 的 base/head 与依赖链后，才可判断它是否真正把这项事务接到对应运行时。

### 修正本审计上一节的状态

上一节记录“尚未读取该分支对应的完整 Actions 运行及所有 Job Steps”是当时状态。本次已补读 PR run 四个 Job 的 Steps，并补读 Push run 四个 Job 的关键 Steps；两次运行均成功。该更新只提升**原创 Demo 的战斗胜利检查点事务测试**的 CI 证据等级，不提升原作剧情语义核实数量。

### 原始 SWF / 剧情状态

本次 FFDec Java 8 私有临时导出成功仍只是工具执行与结构证据。没有独立读取能证明 IF 6607 条件栈来源或真假分支副作用的新原始语义证据。原作已语义核实事件数继续为 **0**。


## 2026-12-26 14:24 PST 增量复核：遭遇输入也必须快照

### 当前仓库与 PR 状态（GitHub API 实测）

- `main` HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- `feature/html5-qstyle-foundation` HEAD：`9480e928c32ac74f28cf6948c61444a43381b937`；Compare 为 952 ahead / 0 behind。
- 分支搜索首批返回 100 条并带有 cursor；第二页再返回 48 条。本次至少确认仓库分支目录有 148 条结果，不能只看第一页。
- 当前相关 PR：#137、#146、#145、#144、#142、#141、#140、#138 等仍 Open / Draft；#143、#139、#123 等为 Closed。#146 仍为堆叠 PR，base 是 PR #145 分支，不是 main。
- PR #146 上一轮已记录的 head `45fcf9f99e52b2d7d0687562a742ceb112cd2c40` 的 Push run `51989421750` 与 PR run `51989427112` 均 completed / success；本轮复查仍为 success。

### 新发现：PR #146 原先只快照了 player/equipment/inventory/command，未快照 encounter

重新读取：
- `src/multi-enemy-engine-adapter.js`
- `src/multi-enemy-combat-controller.js`
- `src/multi-enemy-battle.js`
- `tests/multi-enemy-engine-adapter.test.mjs`

发现适配器虽然把玩家状态和命令转换为普通数据快照，但把调用者传入的 `encounter` 原样交给纯 reducer。遭遇对象、`enemies` 数组或敌人记录若含 getter、稀疏数组、非普通原型或可观察到的 Proxy trap 异常，仍可能在 reducer 的校验/计算过程中被读取；且输入遭遇没有在适配器边界形成独立快照。这是上一版“所有 reducer 输入均为快照”声明不完整的边界。

### 已实施的最小修复（PR #146 head 新提交）

- `src/multi-enemy-engine-adapter.js` 新增基于属性描述符的 `readDenseArray` 与 `readEncounter`。
- 对遭遇顶层记录、敌人数组、每个敌人记录、回合队列分别生成快照；拒绝访问器、稀疏数组、非普通记录及检查期间抛错的对象。
- 快照后调用 `isValidMultiEnemyEncounter` 做既有规则校验，再把快照交给回合 reducer。
- 新增两项 Node 回归：遭遇/敌人 getter 必须 fail closed；稀疏敌人阵容拒绝且合法遭遇会深层脱离输入对象。
- 代码提交：`4c49ad1d78fea24a3fbc758708ee5c44807084ab`（适配器）；`863550f02e74244b7a44b366305e45d5ddeaab6a`（测试，当前分支 HEAD）。
- 两个文件已从 GitHub 重新读取，确认内容与提交后的 blob SHA 一致。

### CI 状态与验收边界

- 对新 head `863550f02e74244b7a44b366305e45d5ddeaab6a` 查询 Push 与 Pull Request workflow runs 时，GitHub API 当前尚未返回关联 run；因此本次代码修复**尚无新 CI 结果**，不能标记 Node/Chromium/SWF Inventory/FFDec Java 8 通过。
- 上一 head 的双触发 CI 通过不能替代新提交的 CI。等待新 head 对应的 Actions 运行并逐项检查四个 Job 与关键 Steps。
- 该修复仍只强化隔离多敌人适配器输入，不代表多敌人已经接入当前 Canvas / World Checkpoint，也不改变原作数据状态。

### 原始 SWF / FFDec

- 原始结构证据继续以 `docs/SWF_SOURCE_EVIDENCE_20261030.md` 和 `docs/story-audit/README.md` 为准；本轮没有下载并独立解包新的 FFDec Artifact。
- 当前已语义核实的原作事件仍为 **0**；IF 6607 条件栈来源与真假分支副作用仍为 unknown。不得把静态 opcode 窗口、导出成功或原创 Demo 夹具登记为原作事件/地图/数值。

### 下一步

1. 等待新 head 的 Push / PR Actions 出现，检查 Node、Chromium、SWF Inventory、FFDec Java 8 的实际结果。
2. 若有失败，读取 Job 日志定位后再做最小修复；不能用上一 head 的成功结果代替。
3. 下一条功能工作应进入统一 World Checkpoint 状态转移边界，避免继续无限堆叠只在适配器层的安全补丁。


## 2026-12-26 15:17 PST：PR #146 新 head 最终验收

### 仓库状态复核
- 当前默认分支 `main`：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- 当前 HTML5 开发线 `feature/html5-qstyle-foundation` 相对 main：952 commits ahead / 0 behind；本轮未修改 main。
- 当前开放 PR 搜索结果中，#146 仍为 Draft，head 为 `feature/multi-enemy-adapter-data-snapshot-v1`，最新 head `863550f02e74244b7a44b366305e45d5ddeaab6a`。其 PR 描述明确声明仅为适配器输入快照，不是 Canvas 或 World Checkpoint 集成。

### 最新 head 的 Actions（本轮重新查询并读取 Jobs/Steps）
- [PR run #52017858838](https://github.com/mjw3177109/newjingyong2/actions/runs/52017858838)：completed / success。
- [Push run #52017853471](https://github.com/mjw3177109/newjingyong2/actions/runs/52017853471)：completed / success。
- 两次运行均有四个 Job 实际 completed/success：
  - `html5-tests`：Static parse and unit tests、illustration asset check 均 success。
  - `browser-smoke`：实际 headless Chromium 游戏冒烟、NPC Canvas 点击与刷新均 success。
  - `swf-inventory`：真实 jin.swf 结构扫描、IF 6607 结构检查、Push 类型/前驱指令、根时间轴/精灵/深度/控制流索引和 source-free 工件上传均 success。
  - `ffdec-java8-probe`：Java setup、原始 SWF 私有临时 FFDec 导出、脱敏脚本索引/语法证据/复现性工件上传均 success。
- 以上结果只验收 PR #146 的适配器快照提交和工作流门禁；不等于多敌人已接入开发线 Canvas / World Checkpoint，也不证明原作剧情语义已恢复。

### 原作证据状态（本轮重新读取仓库文件）
- `docs/story-audit/README.md` 当前表格仍无已核实 source_event_id；原作语义核实事件为 0。
- 结构事实继续以 `docs/SWF_SOURCE_EVIDENCE_20261030.md` 为来源：SWF8/CWS、12 FPS、10,851 帧、43,587 Tags、2,468 DoAction、372 DefineSprite、243 FrameLabel。结构计数不等于剧情、地图、NPC、数值或战斗规则。
- IF 6607 的条件栈来源及 true/false 分支状态效果仍为 unknown；本轮 SWF/FFDec 成功只证明工具链执行与结构审计步骤成功，不升级为剧情语义证据。

### 集成决定与下一阶段
- 不把 PR #146 的分支合并到主开发线：它只提供输入快照/拒绝非法数据边界，未提供 World Checkpoint 事务。
- 下一项代码工作应在当前 HTML5 开发线创建独立集成分支：定义一个纯函数多敌人 World State transition，输入需来自已验证的 player/inventory/encounter 快照，输出单一 checkpoint candidate；先覆盖 attack/guard/potion 与胜负终态，不先接 Canvas。
- 然后复用唯一 World Checkpoint storage 的写入、回读、回滚协议；胜利奖励、玩家 HP、背包消耗、遭遇终态必须同一次提交，拒绝双写或 UI 先行发布。
- 该集成工作完成前，多敌人仍标记为规则层/适配器阶段，不能宣称正式可玩。


## 2026-12-26 16:21 PST 增量复核：最新 CI 完成与默认分支基线核对

### GitHub 当前状态（本轮 API 查询）
- main HEAD：f960b9a7405faca04ca313606ab1b236d85ed4bf。
- feature/html5-qstyle-foundation 相对 main：952 ahead / 0 behind（Compare API）。
- 开放 PR 搜索返回 #137、#146、#145、#144、#142、#141、#140、#138 等；#146 仍 Open / Draft，head 为 feature/multi-enemy-adapter-data-snapshot-v1，head SHA 863550f02e74244b7a44b366305e45d5ddeaab6a。
- 本轮检查 main 的 package.json 返回 404，而开发分支存在 package.json 并声明 jianghu-q-html5、Node >=18、npm test 与 npm run check。因此本轮不把 main 当作可运行 HTML5 工程基线；项目源码实际位于开发分支。该 404 只说明该路径在 main 不存在，不推断 main 的其他内容。
- Compare 返回的变更文件列表受 GitHub 比较 API 响应规模限制；952 ahead 是提交计数，不是文件数，也不能据此直接合并。

### PR #146 最新 head 的双触发 Actions（重新查询并读取 Job/Steps）
- PR run https://github.com/mjw3177109/newjingyong2/actions/runs/52017858838：completed / success。
- Push run https://github.com/mjw3177109/newjingyong2/actions/runs/52017853471：completed / success。
- 两次运行四个 Job 均 completed / success：html5-tests、browser-smoke、swf-inventory、ffdec-java8-probe。
- PR run 的实际步骤包含 Node 静态解析/单测、headless Chromium 游戏冒烟与 NPC Canvas 点击/刷新、原始 jin.swf source-free 结构/IF 6607 审计、Java 环境 setup 后 FFDec 对原始 SWF 私有临时导出及 source-free 工件上传。
- 工件列表本轮重新读取，含主时间轴、精灵时间轴、根精灵放置/深度、IF 6607 结构/Push 类型/前置边界、FFDec 脚本索引/语法/复现性与日志指纹等。只核验工件元数据，未下载解包其全部内容，不把它们升级为剧情语义证据。
- PR #146 描述正文仍保留旧的“Actions 尚未返回”文字，与最新 GitHub Actions API 结果不一致；本审计以最新 run 查询为准。

### 代码与集成边界复核
- 本轮重新读取 PR #146 的 src/multi-enemy-engine-adapter.js 与对应 Node 测试：遭遇顶层记录、敌人密集数组、敌人记录和 turn queue 均经属性描述符快照；拒绝访问器/稀疏数组/异常检查；合法结果与输入对象隔离。
- 开发主线 feature/html5-qstyle-foundation 的 src/engine.js 仍为 SAVE_VERSION = 2，保留单敌人 combat schema；其 package.json 的 check 列表没有包含多敌人适配器文件。多敌人适配器位于独立 PR 分支，不能把 PR #146 的通过结果视为主开发线已接入。
- 本轮尝试从主开发线读取 src/world-checkpoint.js、src/world-checkpoint-storage.js、src/world-checkpoint-bootstrap.js 均返回 404；此前审计中这些模块属于独立 checkpoint 分支证据，不应描述为当前开发线已存在或已接管 Canvas。
- 下一步先核对 PR #133 / World Checkpoint 分支的准确 base/head 与依赖，再按单文件/纯函数移植到开发线；不批量合并 952 个提交，也不假设 World Checkpoint 模块已经在开发线。

### 原始 SWF 与剧情状态
- 本轮 swf-inventory 和 FFDec Java 8 job 均实际成功，证明原始 SWF 结构探针和私有临时导出工作流成功。
- 本轮只读了已提交的剧情审计表及 SWF 结构报告；未下载解包本轮 FFDec 脚本索引并逐条语义审查。
- jin.swf 结构锚点仍为 SHA-256 d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30、SWF 8/CWS、12 FPS、10,851 帧、43,587 tags、2,468 DoAction、372 DefineSprite、243 FrameLabel。以上不是地图/剧情/数值映射。
- IF 6607 条件栈来源及真假分支状态副作用仍 unknown；已语义核实原作事件数仍为 0，ready_for_html5_mapping=0。

### 下一步执行
1. 以 PR #146 双触发 8/8 成功作为适配器输入快照验收，不扩大其功能声明。
2. 查明 PR #133 / checkpoint 分支准确 base/head、文件清单和 Actions，再挑选最小可移植事务函数。
3. 在开发线增加纯函数 World State candidate 并把它纳入 npm run check / Node tests；确认通过后再接唯一存档写入/回读/回滚。
4. 在取得 IF 6607 栈来源与双分支可观测副作用的独立证据前，不登记任何原作事件映射。


## 2026-12-26 17:20 PST 增量复核：PR #146 真实 CI 与 FFDec 三次导出差异

### 仓库 / PR 基线
- 仓库默认分支 main HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- HTML5 主开发线 `feature/html5-qstyle-foundation` HEAD：`9480e928c32ac74f28cf6948c61444a43381b937`；本轮重新读取分支 API，HEAD 未变化。
- PR #146 head：`863550f02e74244b7a44b366305e45d5ddeaab6a`，base 是 `feature/multi-enemy-adapter-hostile-state-guards-v1`，不是 HTML5 主开发线。该 PR 是堆叠式适配器修复，不能将其描述为已进入主开发线。
- 仓库默认分支为 main；main 的 `package.json` 返回 404，HTML5 工程仍在 feature/html5-qstyle-foundation。

### PR #146 新 head Actions 已完成（纠正 PR 正文旧状态）
- PR run [52017858838](https://github.com/mjw3177109/newjingyong2/actions/runs/52017858838)：head SHA 与 PR #146 最新 head 完全一致，completed / success。
- Push run [52017853471](https://github.com/mjw3177109/newjingyong2/actions/runs/52017853471)：head SHA 与 PR #146 最新 head 完全一致，completed / success。
- 两次运行的 `html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe` 四个 Job 均 completed / success；实际 Steps 已读取。Chromium 执行 HTML5 游戏冒烟及 NPC Canvas 点击/刷新；FFDec job 执行 Java setup 与原始 jin.swf 私有临时导出。
- PR #146 描述中“Actions lookup ... has not returned ... remain pending”已过时，现已以以上实际 run/head_sha/Job 证据纠正。

### 本轮独立下载并解包 SWF / FFDec source-free 工件
- PR run Artifact `if6607-structure-evidence`（ID 17939246188）已下载并解包。JSON 直接确认：source SWF SHA-256 `d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`；根时间轴 frame 55 / DoAction tag ordinal 9；IF offset 6607；fallthrough 6612；branch 6623；relative displacement 11；condition_stack_origin、true_path_effects、false_path_effects 均为 unknown；verified_story_events=0。
- FFDec reproducibility Artifact（ID 17938902336）已下载并解包。两次 Java 8 / FFDec 导出均索引 4,560 scripts，但 comparison_status 为 `divergent`：A/B manifest SHA-256 分别为 `88102979baa80a81ede9b16f1ca0e4184cb3ee25c8f5edf08fb65a22b778b944` 与 `f32ff8093652ded2afcaa39481dc2e1bc5147c8a109da5a2effd296442c41b7a`；路径集合一致，但 1 个共同匿名路径的内容哈希变化；候选统计 literal_jumps 83 vs 69、simple_guards 3 vs 2。
- 同轮三次导出 triage Artifact（ID 17938199278）已下载解包：A/B/C 均 4,560 scripts，三份整体 manifest 全部不同；路径集合 4,560 完全一致，2 个共同匿名路径内容不同，其中一个模式 A=B、另一个 A=C；无路径成员变化。第三次导出 quarantine Artifact（ID 17938642957）显示 99 个双导出候选中保留 98、隔离 1。上述只证明同一 CI 环境的导出内容存在差异，尚不能判定根因（FFDec 非确定性、运行环境/时序或输入因素均未被证实）。
- 所有产物仅以匿名 path/content hash 和统计数核对；未读取、提交或公开反编译源码、原始路径、对白、美术或音频。

### 对原作事件审计的影响
- 本轮新增的是 IF 6607 的结构边界证据和 FFDec 导出可重复性反证，不是剧情语义证据。
- 原作语义核实事件数仍为 **0**；IF 6607 的条件栈来源及真假分支状态效果仍 unknown。不能映射为 HTML5 事件，也不能从 opcode 类型推断变量或剧情。
- 下一步应先隔离 FFDec 漂移：固定 JAR/Java 版本、locale/timezone、文件排序、导出参数和临时目录；对匿名变化候选做重复导出与字节级 hash 定位；确认可复现/稳定基线后，才进入私有授权环境的语义审查。

### 下一步集成门禁
1. PR #146 仅作为输入快照安全补丁验收；它的 base 仍是前置适配器 PR 分支，不是 HTML5 主开发线。
2. 另起以 `feature/html5-qstyle-foundation` 为 base 的小批量移植 PR；不要合并整条历史分支。
3. 优先建立纯函数 World State transition，再接入已核实的 World Checkpoint storage；攻击/格挡/服药、终态和一次性奖励必须形成一个 checkpoint candidate。
4. 在新分支 Node 与 Chromium 故障注入通过前，不宣称多敌人已接入正式 Canvas 运行时。

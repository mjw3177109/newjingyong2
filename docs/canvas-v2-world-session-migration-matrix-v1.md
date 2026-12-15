# Canvas V2 → World Session V1 迁移矩阵（审计基线）

状态：**字段盘点完成；生产接管未实现**。本文基于本分支 `src/main.js`、`src/legacy-canvas-world-projection.js`、`src/legacy-world-extension-sidecar.js`、`src/world-save-bundle.js` 与 `src/multi-enemy-session-storage.js` 的实际代码。只描述仓库原创演示状态，不是 jin.swf 数据。

## 1. 当前内存状态与持久化来源

| 状态源 | 代码证据 | 当前持久化方式 | World Session V1 处理 | 接管门禁 |
|---|---|---|---|---|
| `state`（村庄游戏状态） | `src/main.js` 的 `initialState()`、`update()`、`save()`、`load()` | `jianghu-q-save-v1`，Demo checkpoint envelope | 投影为 position/player/inventory/flags/regionStates/combat/dialog | 仅允许 combat=null、dialog='' 的村庄状态；先校验坐标和所有字段 |
| `eventHistory` | `src/main.js`、`applySavedEvent()` | 随 Demo checkpoint / 竹径入口 checkpoint | Legacy Extension Sidecar | 必须与 game checkpoint 同版本恢复，不能单独前进 |
| `techniqueProgression` | `src/main.js`、招式学习与战斗结算 | Demo checkpoint；群战 checkpoint | Legacy Extension Sidecar | 必须与角色资源、招式状态同事务提交 |
| 装备 `state.equipment` | `src/main.js`、引擎状态 | Demo checkpoint | Legacy Extension Sidecar 的 equipment | 读取时校验装备 ID 与拥有物品一致；当前 projection 只做结构/JSON 校验，不证明游戏规则有效 |
| 任务与旗标 | `state.quest`、`state.flags` | Demo checkpoint | World Session flags（quest + legacy flags） | 迁移前后逐字段相等；禁止丢弃未知旗标 |
| 竹径 `bambooSession` | `enterBambooPass/moveBambooSession/leaveBambooPass` | `bamboo-session-storage.js` 独立 key | 当前 projection 明确拒绝非 null bambooSession | 必须与 `newjingyong2:bamboo-entry:v1` 配对原子迁移；任一键缺失/无效即 fail-closed |
| 竹径入口快照 | `persistBambooEntry()` / `decodeBambooEntry()` | `newjingyong2:bamboo-entry:v1` | 需映射为来源区域 checkpoint / region state | 不能只迁移当前竹径位置；必须保留返回村庄所需的完整快照 |
| 群战遭遇 `multiEnemyEncounter` | `src/main.js` 战斗命令处理 | `multi-enemy-session-storage.js`：checkpoint + combatSave 双部分 | 当前 projection 明确拒绝非 null multiEnemySession | 必须验证 encounter catalog、HP 关联、玩家 checkpoint、招式进度并提供成对回滚 |
| 群战 UI 模式 | `multiEnemyTechniqueMode` | volatile（不持久化） | 不进入持久化世界状态 | 刷新后可重置为 false；不得把 UI 选择当作战斗事实 |

## 2. 已实现模块的真实边界

- `projectLegacyCanvasVillage()` 是纯投影器；要求严格的 game/player 键集合，拒绝战斗、对话、竹径 session 和群战 session。
- `createLegacyWorldExtension()` 只承载 equipment、journal、eventHistory、techniqueProgression；限制 JSON 数据形状和 64 KiB 大小。
- `serializeWorldSaveBundle()/saveWorldSaveBundle()` 将 worldSession + extension 放进单 key envelope，校验后写入并读回；checksum 仅用于检测意外损坏，不是防篡改签名。
- `bootstrapWorldSessionRuntime()` 能初始化/恢复 World Session，并对不完整 legacy bamboo key 对 fail-closed；但目前没有从 `main.js` 调用。
- `multi-enemy-session-storage.js` 仍独立维护群战双部分记录；Bundle 尚未接管它。

## 3. 禁止直接切换的原因

当前 Canvas 启动路径仍分别恢复竹径、村庄 checkpoint 和群战 session；手动存档也明确禁止在竹径中执行。直接让 World Session 成为唯一权威会在以下场景丢失或错配数据：

1. 竹径位置与村庄返回快照不一致；
2. 群战 encounter 与角色 HP / checkpoint 不一致；
3. equipment、journal、eventHistory、techniqueProgression 未同步；
4. 旧 checkpoint 与新 bundle 写入顺序不一致，刷新时可能恢复到不同时间点。

因此在生产入口接线前，不得清除任何旧 key，不得把单一村庄投影当作完整迁移。

## 4. 分阶段验收门禁

### Gate A — Read-only shadow projection
- 在不写 Storage、不改变 Canvas 内存状态的情况下构造投影候选。
- 对比旧状态与候选：坐标、HP/MP 上限、银两、背包顺序、quest、flags、equipment、journal、eventHistory、techniqueProgression。
- 任一字段缺失、未知字段、校验失败或坐标不合法时，候选必须拒绝。
- 测试断言原对象、全部旧 Storage key 均未改变。

### Gate B — 完整旧状态事务
- 村庄：V2 checkpoint → World Session + Sidecar → Bundle → 重新读取，字段逐项相等。
- 竹径：区域 session + 配对入口快照一起迁移；注入任一 key 写入/读回失败，旧值逐字节保留。
- 群战：checkpoint + combatSave + encounter catalog + HP 关联一起迁移；注入部分写入失败，旧值逐字节保留。
- 所有旧 key 仅在新 Bundle 读回验证成功、恢复路径验证成功后才允许进入单独清理阶段。

### Gate C — Canvas shadow runtime
- Canvas 启动时只读恢复 Bundle，和旧恢复结果并行比较；旧路径仍为唯一权威。
- 浏览器 E2E 覆盖村庄、竹径往返、群战中刷新、装备/招式/事件记录、损坏 Bundle、Storage quota/security 故障。
- 连续多轮 CI 通过且审查差异后，才允许单独 PR 提议切换权威状态。

## 5. 原作资料与权利边界

本矩阵中的地图、角色、任务、战斗、存档字段均来自仓库原创演示代码。它们不能计入原作剧情、地图或数值恢复。原作事件只有在 FFDec 导出脚本的来源地址、完整条件栈、变量读写及真假分支副作用均被独立复核后，才能进入带证据的对照表。不得根据 opcode 数量、帧标签或字符串猜测剧情。改编和商业发行权利未确认前，不发布含第三方受保护剧情的商业成品。

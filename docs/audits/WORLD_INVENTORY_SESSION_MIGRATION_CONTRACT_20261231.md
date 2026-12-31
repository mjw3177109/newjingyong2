# World / Inventory Session 统一存档迁移契约（2026-12-31）

## 状态与目的

本文是基于两个已存在 PR 的源代码审计，不代表已经完成两条分支的代码合并。目的是阻止把不同运行时的存档直接拼接，造成坐标、任务阶段或奖励丢失。

审计基线：

- World runtime：PR #205，HEAD `9066fcd895f4eb7e10329f3b649ad6a7d2a4bab1`，base PR #192 的 `feat/mainline-canvas-playable-slice-v1`。
- Inventory runtime：PR #198，HEAD `15f5e2c5020bb53bca04861f69ec5dda0b7260aa`，base `feat/inventory-session-codec-contract-v1`。
- 本文分支从 PR #205 精确 HEAD 创建；没有修改 main，也没有把 PR #198 的代码假装成 PR #205 的祖先。

## 源码事实

### World session（PR #205）

来源：`src/world-session.js`（Blob SHA `47e53ec3737f63d90cdb4c2d46c544be5f067e83`）。

- 存储键：`jianghu-mainline-world-session-v1`。
- 顶层格式：`{ version: 1, world, interaction }`。
- `world` 字段：整数 `x`、`y`、`steps`；坐标按该 runtime 的 `WORLD.width/height` 校验。
- `interaction` 字段：`quest`、`message`；quest 允许 `not-started`、`accepted`、`item-found`、`completed`。
- 写入先 setItem 再 getItem 精确比较；失败返回 false。调用方在成功后才发布新运行时状态。

### Inventory session（PR #198）

来源：`src/inventory-session-codec.js`（Blob SHA `35296f71a1c2db52c986c869000830f1653a514a`）和 `src/game-state.js`（Blob SHA `dc94237f4deea04f6da546a9e9f94acbac169ed8`）。

- 存储键：`jianghu-demo-inventory-session-v1`。
- envelope：`{ version: 1, kind: "inventory-world-session", state: <V2 save envelope> }`。
- V2 state 包含 player（x/y/hp）、silver、herbs、inventory（items/equipment）、metKeeper、quest、message。
- inventory runtime 的 quest 允许 `unstarted`、`active`、`completed`。
- codec 会校验并迁移旧 `jianghu-demo-v1`；它不读取 PR #205 的 world session key。

## 不可直接映射的字段

| World runtime | Inventory runtime | 迁移判断 |
|---|---|---|
| `world.x/y` | `state.player.x/y` | 字段名近似，但必须先证明地图尺寸、原点、障碍布局及坐标语义相同；当前未证明 |
| `world.steps` | 无对应字段 | 直接迁移会丢失步数 |
| `not-started` | `unstarted` | 词义近似，仍需状态不变量验证 |
| `accepted` | `active` | 可作为候选映射，须验证任务前置/后置条件 |
| `item-found` | 无独立状态（inventory runtime 将拾取与完成合并为其演示任务流程） | 不得静默折叠为 active 或 completed |
| `completed` | `completed` | 需同时核对奖励是否已发放，避免重复奖励 |
| `interaction.message` | `state.message` | 可保存显示文本，但不能把文本作为任务真值 |
| 无 | HP、银两、库存、装备 | World snapshot 不包含，迁移不得覆盖已有 inventory session |

结论：两个 key 代表两个不同 runtime 的快照。直接把 JSON 对象合并、复制坐标或仅按 quest 字符串转换都不安全。

## 目标统一 envelope（设计契约，尚未实现）

后续统一实现应使用一个新版本化权威键，例如 `jianghu-game-session-v2`，并明确包含：

- `schemaVersion`：严格版本号；
- `runtimeId` / `worldDefinitionId`：识别地图与规则版本；
- `world`：位置、探索计数及世界标志；
- `quests`：稳定任务 ID、阶段、条件事实和奖励领取标记；
- `inventory`：物品数量与装备槽；
- `player`：HP/属性；
- `combat`：可选战斗快照及终态；
- `revision`：单调递增检查点序号。

所有写操作必须以完整下一状态为单位：validate → serialize → setItem → read-back/verify → publish。失败时 UI 与内存不得领先于最后一次成功持久化快照。重置也必须写入一个明确的初始快照或执行可验证清理，不能只清内存。

## 迁移策略

1. 启动时分别读取两个旧 key；绝不以一个 key 的缺失推断另一个 key 可覆盖。
2. 对每个旧快照分别执行其原 codec 的严格验证。
3. 若两个 key 同时存在且内容不一致，标记为冲突，不自动选“较新”者（两个格式没有共同 revision）。
4. 只有在 worldDefinitionId、坐标映射、任务状态映射及奖励幂等性均有测试证明后，才允许迁移。
5. 迁移写入新 key 并 read-back 验证成功后，才标记迁移完成；旧 key 暂时保留作回滚来源。
6. 对 `item-found`、已领取奖励、正在进行的战斗等无法无损映射的状态，必须 fail closed 并保留原始快照，不得猜测。
7. 迁移脚本不得把原创 demo 的任务、角色或奖励写成原作剧情证据。

## 必须补齐的验收测试

- 两个旧 key 均缺失：建立合法初始 session。
- 只有 world key：无损保留 world 字段；对缺失的 inventory 字段使用经批准的初始模板，不覆盖任何已有数据。
- 只有 inventory key：无损恢复 inventory/player/quest。
- 两个 key 均存在且可兼容：迁移后完整 round-trip，旧 key 保留到迁移确认。
- 两个 key 冲突：明确冲突，不自动覆盖。
- `item-found` 状态：不得丢失或错误折叠。
- 重复启动/重复迁移：幂等，不重复发奖励。
- setItem 抛出 QuotaExceededError / SecurityError 或 read-back 不一致：不发布新状态，旧快照不变。
- 刷新恢复：world、quest、inventory、equipment、player 与 combat（若存在）来自同一个 revision。
- Chromium E2E 覆盖真实 UI 操作、刷新、失败回滚。

## 原作证据与版权边界

本契约只审计两个原创 HTML5 demo 的状态结构。它没有解析原作剧情、事件、地图或战斗数值，也不把 demo 数据映射为原作事实。当前原作 verified story events 仍为 0。所有美术、人物、场景、道具和 UI 继续原创；不复制 SWF 美术、音频或可识别素材。未确认改编与商业发行权利前，不发布包含第三方受保护剧情的商业成品。

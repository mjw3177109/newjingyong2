# 旧 Canvas 状态 → World Session V1 接入契约（原创演示）

审计日期：2026-12-13  
基线：`feat/region-route-navigation-e2e-v1`，commit `977d5255dfa6e3d7cdea9d2cdc75edc536d9b5d7`

## 目的与边界

本文件把真实读取到的 `src/main.js`、`src/engine.js`、`src/region-travel.js` 与 World Session V1 的字段边界固定下来，作为后续实现和测试的验收契约。这里的村庄、竹风山径、人物、物品、任务、数值全部是 HTML5 原创演示内容，不是从 `jin.swf` 提取的原作资料。

本提交不改运行时代码、不改变玩家存档，也不声称 Canvas 已接入 World Session。原因是游戏主循环分支与 World Session PR 链目前尚未形成一个共同、可构建的基线。

## 已从 Canvas 主循环确认的状态源

`src/main.js` 当前分别维护：

- `state = initialState()`：村庄 V2 游戏状态。
- `eventHistory`：原创演示事件历史。
- `techniqueProgression`：原创招式学习进度。
- `bambooSession`：独立竹径会话，结构由 `region-travel.js` 产生，包含 `regionId` 与 `position`。
- `bambooEntryKey`：独立保存村庄入口 checkpoint。
- `multiEnemyEncounter`：易失战斗对象；另有独立的群战 checkpoint/combatSave session。

`src/engine.js:initialState()` 的玩家字段为 `x,y,hp,maxHp,mp,maxMp,silver`；根状态还含 `version,quest,inventory,flags,equipment,combat,dialog,journal`。不能将整个旧对象直接塞入新 schema 并假定已完成验证。

## 字段映射契约（待实现）

| 旧 Canvas 来源 | World Session V1 目标 | 规则 |
|---|---|---|
| 村庄 `state.player.x/y` | `position.x/y` | 仅当活动区域确认为村庄时映射；必须通过目标 region 的 walkable 校验 |
| 竹径 `bambooSession.position` | `position` | 仅当完整竹径 session 与配对入口 checkpoint 均验证成功 |
| 村庄 / 竹径身份 | `activeRegionId`（创建输入使用 `regionId`） | 统一使用注册表中的稳定 ID；禁止同时写入冲突的两个身份字段 |
| `state.player.hp/maxHp/mp/maxMp/silver` | `player` | 数值范围和字段白名单由适配器显式校验，不允许默认补值掩盖损坏存档 |
| `state.inventory` | `inventory` | 仅迁移通过旧 schema 解码器验证的物品列表 |
| `state.quest` + `state.flags` + `eventHistory` | `flags` | 使用有版本的命名空间对象；不得丢弃任务阶段或事件历史 |
| 竹径 NPC / pickup 状态 | `regionStates['bamboo-pass']` | 只有在旧状态实际持有且经过验证时迁移；没有来源的状态不得推断 |
| `equipment`、`journal`、招式学习进度 | 暂无既定字段 | 在 schema 扩展或 sidecar 设计完成前，禁止静默丢弃或伪装已迁移 |
| `combat`、`dialog`、群战 session | 不进入 World Session | 战斗/对话期间拒绝地图转换；独立战斗 session 由独立生命周期管理 |

## 启动和迁移必须满足的事务顺序

1. 先读取所有旧键的原始值；Storage 读取异常即停止，不创建新游戏。
2. 分别使用现有 V2 checkpoint、竹径 session、群战 session 解码器验证；不得只凭某一个键推断完整状态。
3. 若竹径 session 存在，必须同时验证配对的 `bambooEntryKey`；任一缺失或无效时 fail-closed，保留原始键供恢复。
4. 构造候选 World Session；所有区域 ID、坐标、玩家资源、背包和任务旗标均通过目标 schema 校验。
5. 将候选写入新的 world key，读回并再次验证；只有完全一致才可切换内存权威状态。
6. 新世界存档提交成功后，才允许按迁移策略清理旧键；清理失败必须保留可诊断的迁移状态，不能假称迁移完成。
7. 浏览器刷新后必须只从已验证的权威 world key 恢复；不能再并行恢复旧 `bambooSession` 成为第二个权威状态源。

## 必须补齐的自动化验收

- village → world → reload：玩家坐标、HP/MP、银两、背包、任务旗标保持一致。
- bamboo → world → reload：区域、入口配对、位置及区域状态保持一致。
- 部分旧键、损坏 JSON、未知字段、非法坐标、Storage get/set/read-back/remove 故障注入：均不得覆盖唯一旧数据。
- 战斗中、对话中、存在不匹配群战 session 时：不得启动跨区迁移或把战斗状态写入世界快照。
- `equipment`、`journal`、`techniqueProgression` 的保存策略未实现前，迁移必须明确拒绝或使用有版本的扩展字段，不能静默丢失。
- Chromium 真实浏览器往返和刷新测试必须执行；Node 纯函数测试不能代替。

## 需要解决的跨分支集成阻碍

当前已核对的游戏主循环在 `feat/region-route-navigation-e2e-v1`；World Session Runtime/Bootstrap 位于另一串 `feat/world-session-*` / PR #21–#25 分支。PR #25 的 head 仅是 Bootstrap key 校验增量，其基线不是含 Canvas `src/main.js` 的游戏分支。把 Bootstrap 直接加入当前 main.js 会制造两个状态权威，并可能丢失旧存档字段。

下一步应先将两条开发链合成为一个明确的集成分支，再按本契约实现纯函数适配器和测试；通过后才接 Canvas 启动与移动/地图出口命令。不得为了减少 PR 数量而直接合并到 `main`。

## 原作审计与权利边界

本文件只讨论原创演示状态。当前 `docs/story-audit/README.md` 的原作剧情/事件表仍无已核实事件，已语义核实数量为 0。SWF 标签统计、IF 6607 的结构偏移或 FFDec 导出成功均不等于剧情、地图、条件或战斗语义已解析。原作剧情映射必须等待授权隔离环境中的条件栈、真假分支效果及独立复核证据；未确认改编和商业发行权利前，不发布含第三方受保护剧情的商业成品。

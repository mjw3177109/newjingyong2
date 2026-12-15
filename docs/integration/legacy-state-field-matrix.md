# Legacy Canvas → World Session 字段映射门禁

状态：审计基线，尚非迁移实现。本文只记录当前集成分支可直接确认的字段边界；不得据此宣称存档已统一。

## 已确认的运行时事实

- `src/region-world-session.js` 的 `createWorldSession()` 当前只返回 `schemaVersion`、`activeRegionId`、`position`、`player`、`inventory`、`flags`、`regionStates`。
- 同一构造器会克隆 player/inventory/flags/regionStates，并拒绝 combat/dialog 状态。
- 该文件没有把 equipment、journal、eventHistory、techniqueProgression 写入返回的 World Session。
- `src/main.js` 仍包含独立的 Canvas 状态、竹径会话和群战状态；竹径显示分支会禁用村庄保存按钮，并明确提示区域位置独立保存于本机、不写入 V2 存档。
- 存档投影与扩展 Sidecar 在不同 PR/开发链中提出；本分支尚未证明这些字段已由真实 Canvas Bootstrap/Storage 全链路接管。

## 字段映射矩阵

| Legacy 字段/状态 | World Session V1 当前承载 | 风险/处理 |
|---|---|---|
| player | player | 已有基础字段；仍需逐字段往返比较 |
| inventory | inventory | 已有数组；需验证顺序、重复物品与未知物品策略 |
| flags | flags | 已有对象；需验证全部事件标记保留 |
| active region / position | activeRegionId / position | 已有基础字段；需验证区域切换和 Registry 同实例 |
| regionStates | regionStates | 已有 NPC/pickup 子对象；动态实体仍需单独定义 |
| equipment | 无 | 迁移前必须由版本化扩展承载并做深比较 |
| journal | 无 | 迁移前必须保留顺序与内容，不可重建猜测 |
| eventHistory | 无 | 迁移前必须保留事件顺序/去重语义 |
| techniqueProgression | 无 | 迁移前必须保留已学招式及进度 |
| bamboo session + entry checkpoint | 不作为普通村庄字段 | 必须成对验证；不完整时 fail-closed |
| combat / dialog | 当前拒绝 | 保持拒绝，直到专门定义战斗/对话恢复契约 |

## 最小安全验收

1. 对同一合法 Legacy 输入执行 encode → migrate → decode，比较上述所有字段的深相等；不得只比较玩家坐标。
2. 对缺失/畸形/未知版本的扩展字段拒绝迁移，原始 Storage 键必须保持不变。
3. 目标键写入后必须读回并重新验证；只有验证成功后才允许清理旧键。
4. 清理任一旧键失败时，恢复两个原始旧值并清理目标键；若回滚也失败，返回明确的 unresolved 状态，不可显示“迁移成功”。
5. Chromium 验收必须覆盖刷新恢复、配对竹径存档、单键缺失、目标写入后抛错、旧键删除后抛错。
6. 在以上测试完成前，不切换 Canvas 主循环的权威状态，不删除旧存档键。

## 证据与边界

- 本文依据本分支 `src/region-world-session.js` 与 `src/main.js` 的当前源码审查。
- 原作 `jin.swf` 的剧情、地图、事件条件和战斗数值不属于本矩阵；此处全部是 HTML5 演示存档字段。
- 不从 SWF 美术/音频提取素材。未经确认改编与商业发行权利，不发布含第三方受保护剧情的商业成品。

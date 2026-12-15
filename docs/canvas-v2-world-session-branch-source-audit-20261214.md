# Canvas / World Session 集成基线核对（2026-12-14）

状态：**发现集成分支与迁移矩阵所引用文件不一致；禁止据此宣称已完成 Shadow Projection 或 Canvas 接管。**

本次核对目标分支：`feat/world-session-legacy-bootstrap-v1`。核对方式：GitHub Contents API 按明确 ref 读取文件；404 记为该 ref 上不存在，不用其他分支的同名文件补齐。

## 可直接读取的证据

| 路径 | 结果 | 证据 |
|---|---|---|
| `src/main.js` | 存在 | blob `726b81693f49c455b3705de5c5ca8e023f8e31f1` |
| `src/region-world-session-bootstrap.js` | 存在 | blob `b62c8ed407140e68e88c82e0200b6ba77c4982d3` |
| `package.json` | 存在 | blob `54eca26a48c295562861e9e46de0e28a1d82a6f5` |
| `src/legacy-canvas-world-projection.js` | 此 ref 返回 404 | 尚不能作为该分支实现证据 |
| `src/world-save-bundle.js` | 此 ref 返回 404 | 尚不能作为该分支实现证据 |

## 当前 Canvas 生产入口事实

读取到的 `src/main.js` 仍直接初始化并维护以下状态：

- `bambooSession` 与 `state`
- `multiEnemyEncounter` / `multiEnemyTechniqueMode`
- `eventHistory`
- `techniqueProgression`

启动路径先分别恢复群战、竹径及其入口快照；手动存档仍写入 `jianghu-q-save-v1`。竹径入口快照使用 `newjingyong2:bamboo-entry:v1`，群战仍通过独立的双部分 session storage 读写。该文件没有导入 World Session Bootstrap、World Registry、Legacy Projection 或 Save Bundle。

## Bootstrap 的实际边界

读取到的 `src/region-world-session-bootstrap.js` 负责检查 world / region / checkpoint 三个 key，并在旧区域键成对存在时调用 `migrateWorldSessionStorage`，随后创建 Runtime。它没有在自身内部读取 Canvas 的 `state`、`bambooSession`、群战遭遇或 Sidecar；不能把它描述为 Canvas 主循环接管。

## 本轮结论与门禁

1. 迁移矩阵文档列出的模块必须逐分支核对；不同 PR/分支上的同名实现不能拼接成一个已集成系统。
2. 下一步应先把投影器、Sidecar、Bundle 的真实提交基线与 Canvas/Bootstrap 基线统一，再编写只读 Shadow Projection。
3. Shadow Projection 的验收必须证明不改变旧内存对象、不写入或清除任何旧 Storage key，并逐字段比较候选与旧状态。
4. 在竹径双键和群战双部分存档没有完整映射及故障回滚前，不切换权威状态，不清理旧 key。

## 原作资料边界

本文件只审计本仓库原创 HTML5 演示代码与分支文件存在性，不包含原作剧情、地图、事件或战斗数据。SWF 结构计数和 FFDec 导出成功均不能单独证明事件语义。任何原作对照项仍须附脚本地址、完整条件栈、变量读写及真假分支副作用的可复核证据。

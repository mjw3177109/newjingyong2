# FFDec Java 8 可重复导出核验（2026-12-25）

## 核验范围

本记录只确认原始 `jin.swf` 在 GitHub Actions 的 Java 8 / FFDec 探针环境中可重复导出，并对两次导出的脱敏清单进行比较。**不代表原作剧情、地图、事件条件、角色数值或战斗语义已经解析。**

## 来源与执行记录

- Repository: `mjw3177109/newjingyong2`
- Source: `main/jin.swf`
- Source SWF SHA-256: `d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- GitHub Actions run: [#51754394180](https://github.com/mjw3177109/newjingyong2/actions/runs/51754394180)
- Job: `ffdec-java8-probe`
- Job conclusion: `success`
- Artifact: `ffdec-source-free-reproducibility` (Artifact ID `17836880272`)
- Artifact downloaded and independently unpacked in this review; member: `ffdec_reproducibility.json`

## 脱敏结果

| 指标 | Export A | Export B |
|---|---:|---:|
| Indexed scripts | 4,560 | 4,560 |
| Selected candidates | 100 | 100 |
| Literal jumps | 83 | 83 |
| Simple guards | 3 | 3 |
| Manifest SHA-256 | `88102979baa80a81ede9b16f1ca0e4184cb3ee25c8f5edf08fb65a22b778b944` | 同左 |

| 差异检查 | 结果 |
|---|---:|
| Paths only in A | 0 |
| Paths only in B | 0 |
| Common paths with changed content | 0 |
| Selected candidates only in A / B | 0 / 0 |
| Candidates with changed jump counts | 0 |
| Candidates with changed guard counts | 0 |

Artifact 中的 `comparison_status` 为 `stable`。这表示同一 CI 环境中的两次导出清单与所选候选内容一致；不能外推为跨 FFDec 版本、跨操作系统或跨时间环境的普遍确定性。

## 剧情语义状态

- `verified_story_event_count = 0`
- 已确认原作剧情/事件映射：**0 条**
- 可进入 HTML5 原作事件映射：**0 条**
- 条件栈来源、真假分支的运行时副作用、地图归属、变量含义及战斗效果：仍未核实。

4,560 个脚本索引、100 个匿名候选、83 个字面跳转与 3 个简单守卫均为结构/索引指标，不得当作剧情事件数量或剧情完成率。

## 下一步

1. 保持原始脚本和媒体在隔离环境内，不把反编译源码、对白、音频或美术素材写入公开仓库。
2. 以 SWF 哈希、脚本稳定标识及字节码偏移建立内部取证定位。
3. 对候选事件分别追踪条件栈来源、真假分支与可观察副作用，并由独立复核确认。
4. 只有在证据充分且改编/发行权利明确后，才建立对应的 HTML5 事件映射。

本记录不改变任何权利状态，也不授权发布第三方受保护剧情。

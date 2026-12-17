# 原始剧情/事件审计表（仅存可验证摘要）

本表只记录可溯源证据，**不公开原始 SWF 的反编译源码、音视频、美术素材**。结构性 SWF Tag 统计不等于已验证的剧情事件。

| source_event_id | 事件/条件摘要 | 原始证据定位 | 可信度 | HTML5 对应 | 验证状态 |
| --- | --- | --- | --- | --- | --- |
| （暂无） | 尚未通过 FFDec 脚本定位确认具体剧情/事件 | FFDec Java 8 导出成功，待私有脚本逐事件审计 | 未验证 | 不可映射 | 待核验 |

## 已核实的结构性事实（不是剧情）

| 结构项 | 实测数量 | 证据 |
| --- | ---: | --- |
| DoAction (SWF tag 12) | 2468 | [2026-10-30 SWF 结构报告](../SWF_SOURCE_EVIDENCE_20261030.md) |
| FrameLabel (SWF tag 43) | 243 | 同上 |
| DefineSprite (SWF tag 39) | 372 | 同上 |

## 原创演示事件（非原作）

| demo_event_id | 触发条件 | 结果 | 证据 |
| --- | --- | --- | --- |
| DEMO_QUEST_ACCEPT | 靠近竹隐老人，任务未开始 | 接受竹影试炼 | `src/engine.js`、`tests/engine.test.mjs` |
| DEMO_HERB_PICKUP | 靠近清心草，未采集 | 获得清心草，旗标更新 | 同上 |
| DEMO_TRIAL_ENTRY | 靠近试炼者，已接受竹影试炼（`quest=active`） | 进入原创试玩战斗；未接任务只提示先拜访老人 | `src/engine.js`、`tests/trial-entry.test.mjs`、[接取门禁修复](../TRIAL_ACCEPTANCE_GATE_20261102.md) |
| DEMO_TRIAL_VICTORY | 试炼战斗敌人 HP 降至 0 | 标记战斗胜利 | 同上 |
| DEMO_QUEST_COMPLETE | 已采草且已胜利，再次与老人交互 | 任务完成，银两 +30（仅一次） | 同上 |

以上 DEMO 项均为原创占位数据，不能作为 SWF 复刻进度。

## 后续逐事件登记格式

每条原作事件仅在**真实脚本证据**存在后登记：
- `source_event_id`：文件哈希 + SWF 时间轴/脚本定位 + 本地稳定编号
- `source_evidence`：FFDec 导出路径、行号或字节码偏移、脚本 SHA-256（不公开脚本全文）
- `trigger`：原作确认的地图/人物/任务旗标条件
- `effects`：已确认的变量变化、道具、战斗、传送、对话摘要
- `html5_event_id`：对应实现及自动化测试名称
- `confidence`：已证实 / 部分证实 / 未证实
- `rights_status`：原作剧情改编和发布授权确认情况

不得将未经核实的故事记忆或网络攻略当作已解析的 SWF 证据。

## FFDec 语法证据定位（未核实剧情）

新增 [FFDec 脱敏语法证据定位表 v1](SYNTAX_EVIDENCE_LEDGER_V1.md)：将前 100 个匿名候选的哈希与 FFDec 脚本语法行号对齐，自动核对脚本完整性。它**不提取**真实剧情语义，`source_event_id` 仍为空，**已核实原作剧情事件为 0 条**。

## 2026-10-30 新增原创装备玩法（不计入原作事件）

- 完成原创 `DEMO_QUEST_COMPLETE` 后一次性获得原创「竹纹短剑」，可通过背包按钮装备/卸下；攻击从 12 增至 16，战斗伤害与 UI 同步。
- 存档 schema 升级至 v2，允许读取既有 v1 浏览器存档；已完成原创任务的旧存档获得补发的演示武器。
- 新增装备及存档迁移测试，保持原作已核实剧情事件数为 **0**。武器名称、数值与获取条件完全属于原创演示，不代表原 SWF 证据。

## 2026-10-31 原创试玩野外服药与战斗防误消耗

- 新增行走状态下使用「回春散」：侧边栏按钮或 `H` 键，每次最多恢复 30 点气血，不能超过上限。
- 对话、战斗期间禁止通过野外入口服药；气血满值或无药时不消耗道具。战斗中气血满值时选择「服药」也不再浪费药品或敌方回合。
- 该变更仅属于**原创试玩的交互与资源安全改进**，不是从 `jin.swf` 核实的道具、数值或剧情；原作已核实事件数仍为 **0**。
- 验证入口：`npm run check`；用例位于 `tests/engine.test.mjs`。

## 2026-10-31 原创试玩存档状态一致性与战斗恢复日志

- 拒绝存档角色与仍在场的 NPC、药草、试炼者占据同一格；采集或胜利后，已移除对象的旧位置仍可正常读取。
- 拒绝重复清心草、任务已完成却缺少竹纹短剑、以及战斗发生在试炼者非相邻位置的异常存档。合法的 v1→v2 迁移继续保留。
- 战斗回春散日志现在显示**实际恢复量**，避免气血接近上限时误报恢复 30 点。
- 新增 4 项 Node 回归测试；运行 `npm run check`。所有逻辑仍为原创演示，不属于从 `jin.swf` 核实的事件或数值；原作已核实剧情事件仍为 **0**。

## 2026-10-31 原创试玩战斗存档门禁补强

- 发现 v2 存档允许把试炼者的 `enemyMaxHp` 伪造成 1–100 的其他值，或同时保存对话与战斗；这些状态无法由当前演示流程合法产生。
- 修复：战斗存档必须保持原创演示敌人固定最大气血 28，当前气血在 1–28 内；战斗和对话不可同时存在；玩家气血为 0 的检查点拒绝加载，因为演示失败流程会先恢复至 50。
- 增加 3 项 Node 回归测试，覆盖篡改状态拒绝及合法的 1 HP、防御状态存档兼容。原有 v1→v2 存档迁移不改动。
- 仅改进原创试玩数据完整性，**没有从原始 SWF 核实新的剧情、敌人数值或事件**；原作已核实事件仍为 **0**。

## 2026-10-31 原创试玩移动与玩家气血上限一致性

- 发现纯 JS 引擎的 `move(state, dx, dy)` 原本仅依赖 UI 传入合法方向，直接调用时允许斜走、一次移动多格或非有限数字，可能绕过地图碰撞并生成无法读取的存档。
- 现只允许每次恰好移动一个正交格，拒绝对角、跨格、小数、非有限数字和零位移；原有键盘与触屏的四方向操作保持不变。
- 发现存档解析器允许修改玩家 `maxHp` 为 1–100，但演示玩法从不改变最大气血，UI 也固定显示 100。现在拒绝非 100 的伪造上限，合法低气血存档仍可读取。
- 增加 2 项 Node 回归测试。**这属于原创 HTML5 试玩修复，不是原始 SWF 的移动规则或气血数值证据**；已语义核实原作事件仍为 **0**。

## 2026-11-01 原创试玩重新开始与本机存档清理

- 新增顶部「重新开始」入口，需明确确认才会清除当前浏览器的原创试玩存档并恢复初始状态；取消确认不改变当前游戏或本机存档。
- 如果浏览器存储不可用，保持当前游戏状态，不假装已经清除旧进度。手动导出的 JSON 文件不会被删除。
- Chromium 自动化新增取消、确认、刷新和旧存档无法再次加载的验证；**此功能完全属于原创试玩，不代表原作剧情、事件、地图或战斗数据已恢复**。已核实原作剧情事件仍为 0。

## 2026-11-04 第 55 帧候选与三次 FFDec 导出复核

- [第 55 帧结构候选与 FFDec 三次导出证据](ROOT_FRAME55_CANDIDATES_20261104.md)：记录本轮 Java 8 / FFDec 三次导出均成功、各 4,560 个脚本；A/B 内容映射 divergent、B/C equal；99 个匿名候选通过第三次内容哈希核对。
- 记录 13 个根时间轴第 55 帧 / DoAction 9 的 IF 候选坐标、分支后继与有限操作码提示。所有候选仍为 `unverified`，不含原始脚本、台词、素材或媒体。
- **已语义核实原作剧情事件仍为 0；ready_for_html5_mapping=0。** 三次导出一致性、字节码结构与操作码计数均不能代替条件栈、变量副作用、地图归属及运行时双路径核验。


## 2026-11-04 20:25 UTC 最新 CI 复核

- [Push Actions #41906141313](https://github.com/mjw3177109/newjingyong2/actions/runs/41906141313) 四个作业全部 **success**：HTML5 Node 测试、Chromium 浏览器冒烟、SWF 结构审计、Java 8 + FFDec 探针。
- 第 55 帧 13 个 IF 已全部进入结构 packet、opcode windows、handoff、cross-check 与 reconciliation；详细坐标和 Artifact 链接见 [ROOT_FRAME55_CANDIDATES_20261104.md](ROOT_FRAME55_CANDIDATES_20261104.md)。
- FFDec 三次导出各 4,560 个脚本；A/C 相同、B 为本轮 outlier，1 个同路径脚本内容不同；99 个稳定候选均通过第三次内容哈希复核。仍不代表脚本语义已核实。
- **原作剧情事件仍为 0 条，ready_for_html5_mapping=0**。原创试玩事件、角色数值和地图不能计入原作复刻率。


## 2026-11-04 最新完整 CI（Push #41906667212）

- 当前开发分支 head `583de49` 的 [Push Actions #41906667212](https://github.com/mjw3177109/newjingyong2/actions/runs/41906667212) 四项作业全部 success：Node **117/117**、Python **252/252**、Chromium 浏览器冒烟 success、Java 8 + FFDec success。
- 本轮重新确认根帧 55 / DoAction 9 的 13 个 IF 全部进入 packet、opcode windows、handoff 和 reconciliation；所有候选仍未核实剧情语义。
- 本轮 FFDec 双导出 stable：各 4,560 脚本、100 稳定候选、0 排除、83 字面跳转/3 简单守卫。与同日较早 divergent 的 #41906141313 对照，说明漂移是间歇观察，根因仍未知。
- **已语义核实原作剧情事件仍为 0，ready_for_html5_mapping=0。**


## 2026-11-04 权利范围与公开证据字段门禁强化

- 发现旧版 `validate_story_audit.py` 允许记录附加未声明字段；这会让原始对白、脚本片段、原始路径或媒体链接意外混入公开审计 JSON，而旧校验仍可能通过。
- 现改为严格字段白名单，并限制证据摘要为短单行文本；未知字段（例如 `source_text`、`raw_actionscript`、`dialogue`、`source_path`、`media_url`）一律拒绝。
- 新增 `rights_scope` 和 `rights_evidence_ref`：`authorized` 必须附具体证据引用；`publication_ready=true` 还必须有 `adaptation_and_distribution` 范围、已验证事件和具体 HTML5 映射。仅分析、仅改编或仅发行的权限均不能通过完整发布门禁。
- 机器门禁只能检查字段与状态，不能替代对授权主体、期限、地域、平台、商业使用和再许可条款的人工法律审查。

## 2026-11-04 21:27 UTC 最新 Push 验收（提交 b3279c7）

- [Push Actions #41916211704](https://github.com/mjw3177109/newjingyong2/actions/runs/41916211704) 四个作业全部 **success**；Node **117/117**、Python **259/259**、Chromium 浏览器冒烟 success、SWF 结构审计 success、Java 8 + FFDec success。
- 最新脱敏 reconciliation：候选 **13**、私有审查证明 **0**、权利证明 **0**、已核实原作事件 **0**、可映射事件 **0**。13 条均仍为结构候选。
- FFDec 两次独立导出各 4,560 脚本，内容比较 stable；匿名候选 100、排除 0、稳定字面跳转 83、简单守卫 3。日志指纹虽不同，但导出内容哈希一致；日志差异原因仍未知。
- [PR Actions #41916220641](https://github.com/mjw3177109/newjingyong2/actions/runs/41916220641) success；PR 触发的 FFDec job 按工作流规则 skipped，Push 触发的 FFDec job 已实际执行并通过。

## 2026-11-08 IF 6607 语义验收门禁与 CI 复核

- [提交 cdaf147 的 Actions #42471138833](https://github.com/mjw3177109/newjingyong2/actions/runs/42471138833) 已返回 `completed/success`；该结论只证明该次自动化流程通过，不证明 IF 6607 已核实剧情语义。
- 审计对象限定为根时间轴第 55 帧 / DoAction 9 / IF 偏移 6607；历史结构记录：顺序后继 6612、跳转目标 6623。以上仅为结构候选，**不得推断地图、NPC、对白、任务或战斗效果**。
- 第一条可映射原作事件的必要证据：①注明 `jin.swf` 文件哈希、FFDec/Java 8 版本与导出批次；②在授权隔离环境中取得真实 AVM1 动作流及偏移一致性；③核对 IF 前的栈来源、变量读取、运行时调用和可能的副作用；④分别记录条件真/假两条路径的可观测状态变化及复现步骤；⑤双导出内容哈希一致或明确解释差异；⑥经独立复核后填写脱敏事件摘要、HTML5 对应测试与权利证明。
- 任一项缺失时，状态保持 `unverified`，`ready_for_html5_mapping=0`。不得把 `literal_candidate`、单次 CI 成功或脱敏结构统计升级为真实剧情事件。
- 下一轮优先针对以上证据门禁补齐真实隔离执行记录，而不是继续机械增加 AVM1 opcode 白名单。原作已语义核实事件数仍为 **0**。


## 2026-11-19 IF 6607 真实 SWF 结构验收（非剧情验收）

- [Actions #1500 / run 44471462745](https://github.com/mjw3177109/newjingyong2/actions/runs/44471462745) 对提交 `f4945fdefb39f9df689195c4a8f91e67ad6e2ac8` 返回 `completed/success`。该工作流包含真实 `jin.swf` 探针以及独立的结构断言；工作流整体成功表明这些步骤没有报错。
- 同一运行生成 `if6607-structure-evidence`，Artifact ID `14504845045`，580 字节，SHA-256（ZIP 工件摘要）`6aa66b2acb588c7fe5ad5e01232549c6f8c1088879d8e661187fb23c186350d2`；[工件所在运行](https://github.com/mjw3177109/newjingyong2/actions/runs/44471462745)。**本次仅核实工件元数据和 CI 结论，尚未解包独立读取 JSON。**
- CI 断言检查 `source_swf_sha256` 与当前 `jin.swf` 一致、根帧 55 / 全局 DoAction 9 / IF 6607、顺序后继 6612、跳转目标 6623、相对位移 11；同时要求 `condition_stack_origin`、`true_path_effects`、`false_path_effects` 为 `unknown` 且 `verified_story_events=0`。这些属于结构检查，不构成原作剧情事件语义证据。
- **已核实原作剧情事件仍为 0，ready_for_html5_mapping=0。** 下一步须在授权隔离环境中对 IF 前栈来源与真假路径的变量/地图/战斗副作用分别取证并独立复核；在此之前不得映射成原作事件，也不得发布受保护剧情的商业成品。

## 2026-11-19 08:23 UTC：首次独立解包 IF 6607 CI 原始 JSON 工件

- [Actions #1502 / run 44478560415](https://github.com/mjw3177109/newjingyong2/actions/runs/44478560415) 在提交 `12ee110b4a0e147a576dcbf743175f66baf4d6c5` 上四项作业均成功。下载并**实际解包** `if6607-structure-evidence` Artifact ID `14507716100`（ZIP 580 字节），而非只看元数据。
- JSON schema `avm1-if-structure-v1`；`source_swf_sha256=d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`；`action_sha256=d1004ec542e6a47d89f882b6bc5e4bbfca5156d4ce03fa9d65646c61f45f5760`。根时间轴帧 55 / 全局 DoAction 9 / IF 6607 / 顺序后继 6612 / 跳转目标 6623 / 相对位移 11 均直接来自解包内容。
- 包含 IF 本身的 13 个 opcode 窗口（前 12 条指令 + 末尾 IF `9d`；仅指令类型，**未读取操作数/字符串**）：`96,1c,1d,96,1c,1d,96,1c,1d,96,48,12,9d`；其中 `96` 为 Push、`1c` 为 GetVariable、`1d` 为 SetVariable、`48` 为 Less、`12` 为 Not。这只证明该窗口存在变量访问和布尔运算的**结构线索**，不能判定实际变量名、条件含义或真假分支副作用；且窗口仅为有限截取，不代表完整栈溯源。
- JSON 原值 `condition_stack_origin=unknown`、`true_path_effects=unknown`、`false_path_effects=unknown`、`verified_story_events=0`。**仍不得创建原作事件映射；ready_for_html5_mapping=0。** 下一步在授权隔离环境中按该双哈希锚点分析操作数与双路径运行状态，并独立复核。

## 最新仓库与工件复核

- [2026-12-04 仓库状态与 IF 6607 工件独立复核](REVIEW_CHECKPOINT_20261204.md)：记录本轮 main/开发分支/PR/Actions 状态、三个最新脱敏工件的 SHA-256，以及仍未证实的条件栈与双分支效果。该记录不增加已核实原作剧情事件数量。


## 2026-12-11 原创群战服药接入（非原作机制）

- 新增原创演示命令 `multi-enemy-drink`：引擎验证合法遭遇、任务/位置门禁、存档状态、药品库存及气血未满后，扣除一包「回春散」，按最多 30 点且不超过气血上限的规则先治疗，再执行一次敌方阶段。
- 群战服药由统一 `dispatchCombatCommand` 进入，不接受 UI 提交治疗量；存档失败时 UI 恢复操作前内存状态。
- 新增 Node 测试覆盖正常治疗、上限截断、无药/满血拒绝、非法遭遇/位置拒绝、输入快照不可变及命令字段白名单。
- 以上名称、药品、治疗值、敌方回合规则均为原创演示，不来自 `jin.swf`，不得计入原作机制复刻率。原作已语义核实剧情事件仍为 **0**。


## 2026-12-11 群战撤离 Chromium 故障注入验收（原创试玩，非原作语义）

- PR #10 的提交 `f42f3110419b75e6385978131f94e0efffbb7458` 对应 Push Actions [#48791258645](https://github.com/mjw3177109/newjingyong2/actions/runs/48791258645) 与 Pull Request Actions [#48791275109](https://github.com/mjw3177109/newjingyong2/actions/runs/48791275109)，两次均为 `completed/success`。
- 两次运行的四个 Job 均成功：`html5-tests`、`browser-smoke`、`ffdec-java8-probe`、`swf-inventory`。浏览器 Job 明确执行步骤 `Exercise real multi-enemy retreat, storage rollback and refresh` 并成功。
- 专属 Chromium 脚本 `tests/browser_multi_enemy_flee.py` 覆盖：`Storage.removeItem` 抛错、删除成功后读回抛错并恢复旧序列化 session、正常撤离后 session 清除、刷新后不复活；同时检查撤离失败时旧 combatSave/checkpoint 保持一致。
- FFDec Java 8 Job 本轮实际运行原始 SWF 的私有临时导出步骤并成功；SWF Inventory Job 完成 IF 6607 结构探针、Push 操作数类型/前驱结构、偏移一致性及相关脱敏检查。以上只证明工具执行和结构检查通过，不证明 IF 6607 条件栈或真假分支语义。
- 本轮新增浏览器验收仅针对原创 HTML5 演示撤离与本机 session 存储事务，不代表原作 SWF 撤退机制。原作已语义核实剧情事件仍为 **0**，不得映射为原作剧情或计入原作复刻率。


## 2026-12-17 PR #41 最新 Head 的双事件 CI 与 SWF/FFDec 结构复核（非剧情语义验收）

- 本次复核固定在 Head `ed5b745b07f9cef7a0e17b85784040cf1ef0675d`（PR #41，Base `fix/bamboo-quarantine-startup-gate-v1`）。[Push Actions #49967430093](https://github.com/mjw3177109/newjingyong2/actions/runs/49967430093) 与 [PR Actions #49967436203](https://github.com/mjw3177109/newjingyong2/actions/runs/49967436203) 均为 `completed/success`；各自四个 Job（`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`）全部成功。
- 两套 Chromium Job 均实际执行 `Exercise persistent Bamboo quarantine startup gate and refresh`，且成功；同一 browser-smoke 还执行原创试玩的 NPC 点击、群战目标/击败/防御/服药/撤离、武功与范围技能刷新测试。Storage 写入故障单元场景由该 Head 的测试脚本覆盖；不能据此声称浏览器拒绝写入后 marker 可跨刷新持久化。
- 两套 `ffdec-java8-probe` 均实际执行 `Check legacy FFDec CLI on original SWF (private ephemeral export)` 并成功，后续仅上传 source-free 证据。两套 `swf-inventory` 均执行 IF 6607 实际 SWF 结构探针、Push 类型/前驱指令、偏移交叉核对、局部控制流与匿名复核队列等步骤并成功。
- 这些结果证明本 Head 的测试和结构取证流水线执行成功，不等于 IF 6607 条件栈、变量语义、真/假分支效果或具体地图/人物/战斗规则已被解释。审计表中的原作事件行仍为“暂无”；**已语义核实原作剧情事件仍为 0，ready_for_html5_mapping=0**。原创试玩数据不计入原作映射。
- 后续必须在获准的隔离审查环境中完成 IF 6607 的完整栈溯源、操作数与变量读写副作用核验、真假两路状态差分和独立复核；在证据齐备前保持 `unverified`，不填造剧情/地图/数值/战斗摘要。


## 2026-12-17 提交 `4ac4cd5` 的双事件 CI 验收（仅审计文档）

- 审计文档提交：`4ac4cd5ae6afd42d9dcadbc2ed81faaa3a84a523`，仅更新本文件，不修改游戏运行代码或 `main`。
- 同一 Head 的 Push Actions [#49991175353](https://github.com/mjw3177109/newjingyong2/actions/runs/49991175353) 与 Pull Request Actions [#49991182056](https://github.com/mjw3177109/newjingyong2/actions/runs/49991182056) 均已返回 `completed/success`。
- 此次验收只确认该文档提交触发的两种事件工作流成功；不把它外推为新剧情解析成果，也不替代逐 Job/Step 的独立复核。
- `jin.swf` 的文件身份仍以 main 上既有 blob SHA `7ac95c272a71c06a86dc7dc772c647a0d1410f60` 为锚点。本轮 GitHub 文件读取接口对 SWF 二进制返回非 UTF-8 响应，未能在当前会话下载并重新运行 FFDec；本条不声称本轮重新执行了 Java 8 导出。
- 已语义核实原作剧情事件仍为 **0**，`ready_for_html5_mapping=0`。DoAction/FrameLabel/DefineSprite 数量、IF 6607 的位置与 opcode 窗口仍只是结构证据；条件栈和真假分支副作用未核实，不得映射为原作事件。

# 2026-12-11 群战武功浏览器 V1 验收检查点

## 仓库状态（本次读取）

- 默认分支：`main`
- 本次核对的 main HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 本次核对的武功浏览器分支 HEAD：`7bd800537b86e02a01d7f852c3c55fd7e111c6b7`
- 开放 PR 搜索结果包含 #1–#12；#12 为群战武功浏览器增量，保持 Draft。
- 本次未修改 main，也未合并任何 PR。

## PR #12 最新提交的 CI 证据

提交：`7bd800537b86e02a01d7f852c3c55fd7e111c6b7`

| 触发 | Actions Run | 结论 |
|---|---:|---|
| Push | [48824345175](https://github.com/mjw3177109/newjingyong2/actions/runs/48824345175) | completed / success |
| Pull request | [48824359762](https://github.com/mjw3177109/newjingyong2/actions/runs/48824359762) | completed / success |

两次运行均有四个成功 Job：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`。这证明本提交的自动化步骤通过；不代表原作剧情语义已恢复。

较早提交 `82c43a08afee` 的 Push Run [48824075616](https://github.com/mjw3177109/newjingyong2/actions/runs/48824075616) 曾失败；后续提交 `5da01ab1`、`573c8750`、`15903a7e`、`9c4a2640`、`7bd80053` 的 Push 检查成功。保留该历史失败记录，不以最终成功覆盖失败事实。

## 当前实现边界（源码核对）

- `src/multi-enemy-technique-gateway.js`：已学习招式对单个显式存活目标结算；复用原创演示规则，消耗内力并推进敌方阶段。
- `src/combat-command-dispatcher.js`：存在严格字段白名单的 `multi-enemy-technique` 命令。
- `tests/multi-enemy-technique.test.mjs`：覆盖单目标隔离、内力消耗、无效输入拒绝和终结胜利。
- `tests/browser_multi_enemy_technique.py`：浏览器流程覆盖学习、进入群战、选定敌人、检查另一敌人未受伤、内力保存及刷新恢复。
- 当前仍是单目标招式；范围武功、多目标同时命中、招式等级成长尚未实现。

招式名称、内力、伤害、敌人和试炼规则均为原创演示数据，不来自 `jin.swf`。

## SWF / FFDec 证据边界

- 仓库默认分支根目录确有二进制 `jin.swf`。本次 GitHub 文本读取接口无法读取该二进制内容，因此本轮没有重新计算其文件哈希或本地解包。
- FFDec Java 8 与 SWF Inventory 两个工作流 Job 在上述 Push 和 PR 运行中均成功；这只证明 CI 中的导出/结构检查步骤通过。
- 最新审计记录仍以 IF 6607 为结构候选；条件栈来源、真分支效果、假分支效果仍未知。
- 已语义核实原作剧情事件：**0**。
- 可进入 HTML5 原作剧情映射的事件：**0**。

历史审计工件曾记录 SWF 哈希与 IF 结构数据；除非对当前 SWF 与对应工件重新核对，不把历史哈希冒充成本次新测结果。

## 下一阶段验收要求

1. 在浏览器中增加第二种范围武功前，先定义目标集合规则、合法目标过滤、伤害分配与敌方回合语义。
2. 对范围结算增加 Node 测试：重复 ID、死亡目标、空目标集、目标顺序稳定、伤害上限、最后一击胜利及奖励幂等。
3. 增加 Chromium 端到端：范围选择 UI、目标预览、确认施展、MP 持久化、每个敌人 HP、刷新恢复。
4. 原作审计继续独立进行；IF 6607 未完成条件栈和真假路径的双向运行证据前，不新增原作事件映射。
5. 未确认改编及商业发行权利前，不发布含第三方受保护剧情的商业成品。

本检查点只记录本次可直接复核的仓库与 CI 状态，不将原创试玩完成度计入原作剧情复刻率。


## 2026-12-11 22:xx UTC：后续分支状态更正（覆盖上文的历史快照，不改写历史）

本节是后续复核的增量更正。文档前半部分记录的是浏览器 PR #12 检查点当时的状态；不能再将其当作仓库当前状态。

### 当前仓库事实
- 当前 main HEAD：`f960b9a7405faca04ca313606ab1b236d85ed4bf`，本轮未修改。
- 当前开放 PR：#1–#16，共 16 个，全部保持 Draft；#13 是本检查点文档分支，#14–#16 是后续范围武功增量。
- PR #16：`feat/multi-enemy-area-technique-gateway-v1` → `feat/multi-enemy-area-technique-resolution-v1`，head `7179081802354f8b43489f3f0d7792b8c2e97ca9`。
- PR #16 的 Push #48878711099 与 PR #48878718643 均 completed/success；此前提交 `85bb9004` 的两次 CI 失败仍保留为历史记录，不以最终成功覆盖。
- 本次分支列表包含 `docs/technique-browser-ci-checkpoint-20261211`（本文件分支）、范围目标、计算、Gateway 三条分支，以及原单目标浏览器分支。

### 范围武功当前实现边界（按 Gateway 分支源码复核）
- `src/multi-enemy-area-targets.js`：提供 `all-living` 与 `frontline` 两种引擎目标策略。
- `src/multi-enemy-area-technique.js`：逐目标计算伤害与一次 MP 扣除。
- `src/multi-enemy-area-technique-gateway.js`：组合目标策略、招式学习校验、多目标命中、敌方阶段及胜负结算。
- `src/combat-command-dispatcher.js`：已接入严格字段白名单命令 `multi-enemy-area-technique`。
- **但 `src/main.js` 尚未调用该范围命令**；目前 Canvas 点击路径仍在单目标模式下调用 `multiEnemyTechnique(target.id)`，命令类型为 `multi-enemy-technique`。HTML 也只有单目标群战武功按钮。
- 因此：范围武功引擎与 Dispatcher 已有 Node 测试；范围武功浏览器 UI、Canvas 范围预览、Chromium 多目标施展与刷新恢复仍未完成。不得把 PR #16 的 Chromium 绿色误读为范围武功浏览器端到端通过；该 Job 验证的是工作流中已有的浏览器冒烟覆盖。

### SWF / FFDec 证据边界
- main Git tree 本轮再次确认 `jin.swf` blob SHA 为 `7ac95c272a71c06a86dc7dc772c647a0d1410f60`，`FFDec/ffdec.jar` blob SHA 为 `1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`。本轮 GitHub 文本接口不支持读取这两个二进制内容；未重新计算文件 SHA-256，也未在本轮本地运行 FFDec。
- PR #16 的 Push/PR Actions 均显示 FFDec Java 8 与 SWF Inventory Job 成功，证明 CI 对应步骤通过，不代表剧情语义已复核。
- main 的 Git tree 中本轮未找到 `docs/story-audit/README.md`；该审计文件可在 Gateway 开发分支读取。该开发分支表仍记载：已语义核实原作剧情事件 **0**，可映射事件 **0**。
- IF 6607 的条件栈来源、真假路径副作用、地图/事件/数值语义仍未知。结构统计与匿名语法候选不能计为剧情事件。

### 下一阶段唯一主任务
在新的集成分支上，把已测试的 `multi-enemy-area-technique` 命令接入 `src/main.js` 和 Canvas UI；增加全体/前排策略入口、命中目标预览、逐敌 HP 与 MP 显示、存储失败回滚，并新增 Chromium 端到端用例。完成前，范围武功只算引擎能力，不算浏览器可玩功能。

本更正只修订本检查点文档，不修改 main、不合并 PR，也不更改其他仓库或定时任务。

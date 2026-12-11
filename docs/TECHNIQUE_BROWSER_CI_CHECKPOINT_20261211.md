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

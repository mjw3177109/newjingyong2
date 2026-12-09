# 2026-12-09 多敌人命令分发接线审计

## 本轮基线
- main: `f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 开发分支：`feat/multi-enemy-battle-core-v1`
- 本轮代码提交：`af264a22`、`c1cb36c6`
- PR #7：Open / Draft；head 为本分支；base 仍为 `fix/technique-settlement-state-gates-v1`。
- 本轮没有修改 main，也没有更改 PR base 或合并 PR。

## 发现
此前 `combat-command-dispatcher.js` 仅接受旧版 `state.combat` 非空的单敌人 action/technique 命令。多敌人网关虽存在，但统一 UI 命令边界没有可调用的分支。

## 最小实现
- 新增 `multi-enemy-attack` 命令类型。
- 命令仅接收 `encounter`、`targetId` 两个业务字段；拒绝额外字段、非字符串目标及旧战斗同时活动。
- 分发器调用 `resolveMultiEnemyEngineAttack`，仍由网关校验引擎状态、批准敌人目录、距离、玩家伤害和回合结算。
- 返回统一结果外增加 `mode: 'multi-enemy'`，保留旧版 action/technique 路径。

## 测试
新增分发器测试：合法目标路由、伤害与敌方反击结果、输入快照不变、伪造敌人目录拒绝、额外字段拒绝、目标类型拒绝、旧战斗互斥。
代码已推送，等待本轮 Push Actions。当前尚无本轮测试通过证据，不提前宣称通过。

## 尚未完成
- `main.js` 尚未调用新命令；Canvas 多目标 UI 尚未接线。
- 本命令是普通攻击路径，不代表武功/防御/服药/逃跑已接入多敌人回合。
- 多敌人进行中状态的持久化恢复仍需完整生命周期验证。
- FFDec Java 8 本轮未执行；原作剧情语义核实仍为 0 条，参见 `docs/story-audit/README.md`。
- 本轮敌人名称、属性和伤害均为原创试玩数据，不是 `jin.swf` 解析结果。

## 下一步
1. 等待本轮 Push Actions 的 Node、Chromium、SWF Inventory、FFDec 结果。
2. 在 main.js 设计由引擎创建遭遇、UI 只提交 targetId 的入口，避免 UI 伪造遭遇属性。
3. 增加 Canvas 多目标显示及浏览器端到端验证。
4. 单独运行 Push 触发的 Java 8 + FFDec 探针，再审查 IF 6607 条件栈和双分支语义；未取得证据前不新增原作事件映射。

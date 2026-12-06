# 正式武功战斗接入契约 v1（2026-12-06）

## 审计基线

- 仓库：`mjw3177109/newjingyong2`
- 目标分支：`feature/demo-technique-progression-v1`
- 基线提交：`53cfe601dd7d76276e07a8f0dd92186783dc6ce2`
- PR：[#4](https://github.com/mjw3177109/newjingyong2/pull/4)，Open / Draft
- 本文只描述原创 HTML5 演示战斗的工程契约；不是 jin.swf 数据，也不构成原作剧情映射。

## 已直接检查的源码事实

1. `src/engine.js` 的 `SAVE_VERSION` 为 3，玩家状态含 `mp/maxMp`。
2. 当前 `battle(state, action)` 只接受字符串 `attack/guard/drink/flee`；其他 action 返回克隆后的原状态。
3. 普通战斗胜利路径在敌人 HP 降至 0 时设置 `flags.banditBeaten=true`、清空 combat，并区分首次试炼与再试，不重复发放任务奖励。
4. `src/demo-technique-combat-adapter.js` 是独立模块；它验证 V3 状态并调用 `castLearnedDemoTechnique`，但不负责正式胜利旗标/任务结算。
5. `src/main.js` 的 `combatAction(command)` 直接调用 `battle(previous, command)`；现有可见战斗控件为攻击、防御、服药、撤退，没有招式入口。
6. 武功进度通过 `encodeDemoProgressCheckpoint/decodeDemoProgressCheckpoint` 与事件历史封装后手动存取；它不是 game.player 的 MP 字段。

## 下一次代码实现的接口建议

不要让 UI 或 DOM 回调直接写 HP、MP、敌方 HP、任务旗标。正式引擎应拥有唯一的战斗状态转移与胜利结算路径。

建议新增独立纯函数入口（名称可调整，但返回契约需固定）：

```js
resolveTechniqueBattleTurn(state, progression, techniqueId)
  -> null                         // 非法状态、未学习、MP 不足、招式 ID 非白名单
  -> { state, progression, outcome }
```

其中：

- 输入不被修改；返回的 state/progression 不可与输入共享可变数组或对象。
- 只接受 V3 且满足正式战斗快照约束的状态。
- 必须通过 progression 白名单验证已学习招式；不能只验证规则表存在。
- 失败/无效施展返回 null，不能扣 MP、不能扣敌方 HP、不能消耗敌方回合、不能写 journal。
- 成功施展仅扣一次规则定义的 MP，并只计算一次装备攻击加成。
- 非致命施展最多触发一次与普通攻击一致的敌方反击；guard 减伤及 guard 消耗规则与现有战斗一致。
- 致命施展不得触发反击；必须复用现有胜利结算逻辑，设置 `flags.banditBeaten` 并保留首次奖励/再试不重复奖励语义。
- 玩家被反击击败时，必须复用现有失败恢复位置、HP 和日志规则。
- 返回的 progression 必须是经验证的不可变新值；若当前施展不改变学习集合，也要明确保持其值而非由 UI 自行推断。

实现时避免循环依赖：当前 adapter 从 engine 导入 `attackDamage/SAVE_VERSION`，因此不能简单地让 engine 反向 import adapter。应把共享的纯计算依赖下沉到无环模块，或将正式转移函数放在 engine 可直接调用的同层模块，并让 engine 与 UI 都依赖该模块。

## 必须增加的回归测试

### Node 纯逻辑
1. 未学习招式：完全 no-op。
2. MP 不足：完全 no-op。
3. 非法/原型链招式 ID：拒绝且不抛异常。
4. 合法非致命招式：MP 与敌方 HP 正确变化，反击恰好一次。
5. 装备加成只计一次。
6. guard 减伤且仅消费一次。
7. 致命招式：不反击，设置正式胜利旗标。
8. 首次胜利与再试：奖励最多发放一次。
9. 致命反击：复用既有失败恢复流程。
10. 输入 state/progression 不可变；返回值无共享可变引用。
11. 普通 attack/guard/drink/flee 的既有测试不回归。

### Chromium
1. 学习招式后 UI 状态更新。
2. 战斗中显示已学招式及 MP 消耗。
3. 未学/MP 不足按钮禁用且有可访问原因说明。
4. 施展后数值、战斗日志与敌人状态一致。
5. 胜利后任务旗标/结算正确，不能重复领奖。
6. 保存、刷新、恢复后学习进度与 MP 均保留。
7. 旧 V1/V2 存档迁移与现有普通战斗流程不回归。

## 原作证据与权利边界

- 原始剧情/事件对照表仍为 0 条已语义核实原作事件；不得把原创招式、NPC、数值或任务写成原作恢复结果。
- IF 6607 的条件栈来源与真假分支效果仍为 unknown。
- FFDec Java 8 CI 成功只证明探针/导出工作流成功，不等于剧情语义核实。
- 不公开反编译源码、对白、原 SWF 美术或音频；未确认改编及发行权利前，不发布含第三方受保护剧情的商业成品。

## 验收门槛

实现代码后，先跑 Node 全量测试，再跑 Chromium 端到端；Push 与 PR CI 的 Node、Chromium、SWF Inventory、FFDec Java 8 检查均通过，才可把该阶段标记为完成。PR #4 在上述验收完成前保持 Draft。

# 多敌人战斗接入当前 HTML5 主开发线：2026-12-26 集成审计

## 本轮已复核的仓库锚点

- 仓库：`mjw3177109/newjingyong2`
- 默认分支 main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 主开发分支：`feature/html5-qstyle-foundation`
- 主开发分支相对 main：952 ahead / 0 behind（GitHub Compare API）
- 本审计分支基于主开发分支 HEAD：`9480e928c32ac74f28cf6948c61444a43381b937`
- 本轮最新装备浏览器测试 PR #136：`9bdbfcb5c4f1b4fc24f6d1cfdfac6a5cb5a03d4b`

## 本轮实际验收结果

PR #136 的 Push run [51927849200](https://github.com/mjw3177109/newjingyong2/actions/runs/51927849200) 与 PR run [51927863035](https://github.com/mjw3177109/newjingyong2/actions/runs/51927863035) 均 completed / success。逐项读取 Job Steps 后确认：

- `html5-tests`：success
- `browser-smoke`：success；包含真实 Chromium 装备存档失败回滚、装备刷新恢复、实际伤害变化、卸下后刷新恢复
- `swf-inventory`：success；包含原始 SWF 结构、根时间轴索引、IF 6607 结构/操作数类型/前置指令、精灵时间轴和深度索引等步骤
- `ffdec-java8-probe`：success；Java setup 与原始 SWF 私有临时导出步骤实际执行成功

装备测试中的竹纹短剑、攻击 12/16、敌人 28 HP 均是原创 Demo 夹具，不是原作数值。

## 多敌人功能分支与当前主开发线的真实差异

GitHub Compare：

`feature/html5-qstyle-foundation...feat/multi-enemy-battle-core-v1`

返回：

- status：diverged
- multi-enemy 分支 ahead：249
- multi-enemy 分支 behind：1
- merge base：`5582dc8726d04a113ae1de85fbac83386b531dbb`

差异文件明确涉及 `src/engine.js`、`src/main.js`、`index.html`、`package.json`、存档模块、浏览器测试和大量 Node 测试；不是一个可以安全直接合并的单文件功能分支。

### 已读取的源码事实

当前主开发线（本轮装备 PR 的源码）：
- `src/engine.js` 使用 `SAVE_VERSION = 2`。
- combat 精确 schema 为 `enemyHp / enemyMaxHp / guard`。
- `battle()` 仍按单敌人快照结算。
- 装备属性通过 `attackDamage(state)` 计算，并已由 PR #136 的 Chromium 测试验证。

多敌人功能分支：
- 引入 MP 字段和 V3 存档迁移。
- 增加 `src/multi-enemy-battle.js`、回合计划、敌方阶段、session storage、engine gateway、combat controller 等模块。
- `multi-enemy-engine-gateway.js` 通过 `parseSave(JSON.stringify(state))` 校验状态，再调用多敌人回合控制器。
- `MULTI_ENEMY_BATTLE_CORE_V1.md` 明确承认多敌人核心与当前正式单敌人引擎尚未完成统一接入；部分行动计划只生成敌方行动意图，不代表已执行 AI 或完整战斗。
- 分支自身的 Chromium 测试覆盖独立敌人 HP、目标选择和刷新恢复，但该证据属于该分支，不能转移声称为当前主开发线已验收。

## 集成决策：不直接合并 249 个提交

当前两个分支的存档 schema、战斗状态边界、UI 接线和 CI 测试集合均有差异。直接合并可能覆盖当前已验证的 World Checkpoint 事务、装备属性和单敌人回归。

下一步采用最小迁移序列：

1. 以当前主开发线为基准，先移植纯函数遭遇模型与 turn planner（不改 `engine.js`、`main.js` 和存档）。
2. 在当前 Node 测试体系中验证敌人 ID、目标选择、存活队列、全灭条件和不可变快照。
3. 新增引擎拥有的结构化多敌人转移 API；保留旧 `battle()` 单敌人存档读取契约。
4. 将多敌人遭遇状态纳入唯一 World Checkpoint 的事务边界，禁止独立 sidecar 与权威存档出现双写不一致。
5. 最后接入 Canvas 目标选择与敌方阶段，并运行 Chromium 故障注入、刷新恢复、胜负/逃跑测试。
6. 在 Push 与 PR 两种触发方式下，Node、Chromium、SWF Inventory、FFDec Java 8 均实际成功后，才将该迁移批次标为验收。

## 原始 SWF 与剧情证据边界

当前可复核的原始文件身份与结构来源见 [SWF_SOURCE_EVIDENCE_20261030.md](../SWF_SOURCE_EVIDENCE_20261030.md)：

- SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- CWS / SWF 8 / 12 FPS / 10,851 帧
- 43,587 tags、2,468 DoAction、243 FrameLabel、372 DefineSprite

这些是结构统计，不是剧情事件。IF 6607 的栈来源与真/假分支副作用仍未完成语义核验；已语义核实原作事件数仍为 **0**。本轮成功的 SWF Inventory 和 FFDec Java 8 工作流仅证明探针/结构审计执行成功，不升级为剧情语义证据。

不得将原创 Demo 的人物、地图、任务、装备、战斗数值填入原作事件对照表。未确认改编与商业发行权利前，不发布包含第三方受保护剧情的商业成品；不复用原 SWF 美术、音频或可识别素材。

## 本轮结论

PR #136 的装备—战斗联动在两套 CI 中均已通过。多敌人已有可复用的纯函数模块和浏览器测试，但其分支与当前主开发线严重分叉，且仍存在存档 schema / 引擎接入差异。下一步应做小批量移植，而不是合并整条历史分支。
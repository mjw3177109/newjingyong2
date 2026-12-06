# 武功系统正式引擎集成阻断清单（2026-12-06）

## 本轮审计锚点

- 仓库：`mjw3177109/newjingyong2`
- 开发分支：`feature/demo-technique-progression-v1`
- 审计时 HEAD：`333223229eabbeff871701f70bc9af80708a7b1a`
- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- PR：[#4](https://github.com/mjw3177109/newjingyong2/pull/4)，open / draft
- PR base：`fix/demo-technique-id-lookup`（`7f420542a5856dfce93c300986f29b6245091d92`）
- 与 PR base 比较：30 commits ahead，0 behind

## 最新 CI 证据

同一 HEAD 的 Push run [47617771188](https://github.com/mjw3177109/newjingyong2/actions/runs/47617771188) 与 PR run [47617775314](https://github.com/mjw3177109/newjingyong2/actions/runs/47617775314) 均为 completed / success。PR run 四个 Job：`html5-tests`、`browser-smoke`、`ffdec-java8-probe`、`swf-inventory` 均成功。Chromium 步骤实际覆盖 NPC Canvas 点击与刷新；这不是武功 UI 的浏览器验收。

历史失败必须保留：提交 `4fa93dbb` 的 Push #47612510958 和 PR #47612512191 均 failure；随后 `3332232` 的有界 journal 断言修复版本通过。

## 源码确认的集成缺口

审计 `src/engine.js`、`src/main.js`、`src/demo-technique-combat-adapter.js`：

1. `initialState()` 玩家字段为 `x/y/hp/maxHp/silver`，没有 MP。
2. `parseSave()` 严格验证 V2 顶层与 player 精确字段集合；不能只给对象塞入 MP 而不迁移 schema。
3. `battle()` 当前白名单仅为 `attack/guard/drink/flee`，没有 `technique`。
4. `main.js` 的 `combatAction()` 仍把命令交给引擎 `battle(previous, command)`；UI 绑定仍是 attack、guard、drink、flee。
5. 武功进度通过独立的 `demo-event-envelope` 附加字段保存/读取/导入导出；它不是引擎玩家资源 schema，也不表示 MP 已持久化为玩家状态。
6. 适配器仍是独立转换层；不能把“适配器单测通过”描述为玩家已经能学习或施展武功。

## 下一批最小实现顺序

1. 新增独立、纯函数的 V2→V3 save migration：旧存档缺 MP 时使用显式默认值；拒绝额外字段、非整数、负数和超过上限值；保留原 V1→V2 迁移。
2. 将 `mp/maxMp` 加入正式玩家状态及严格 V3 schema；所有状态转换保持不变量。
3. 在引擎 `battle()` 增加 technique 命令：未学/MP 不足不消耗回合；成功消耗 MP、执行伤害、若敌人死亡则走既有胜利旗标并禁止反击。
4. 在 main/UI 显示当前 MP 与可用招式，按钮只调用引擎命令，不从 UI 直接修改 HP/MP。
5. 增加 Chromium 端到端：旧 V2 导入→迁移→学习→施展→保存→刷新→恢复→再施展；同时保留普通攻击/防御/服药/撤退回归测试。

## 原始 SWF 证据边界

本轮读取 `docs/story-audit/README.md`：结构性事实包括 DoAction 2468、FrameLabel 243、DefineSprite 372；IF 6607 结构证据及历史 FFDec 导出数量不能证明剧情语义。正式表仍为“暂无”已核实原作事件。原作事件计数维持 0，不能将原创 DEMO 事件或招式数据映射为原作内容。

本轮未重新执行 FFDec，因此不新增导出结果。未经权利确认，不公开反编译脚本/对白/素材，不发布第三方受保护剧情的商业成品。

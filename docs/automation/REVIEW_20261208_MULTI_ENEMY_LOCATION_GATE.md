# 本轮开发记录：多敌人遭遇入口位置门禁（2026-12-08）

## 本轮检查基线

- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 开发分支：`feat/multi-enemy-battle-core-v1`
- PR #7：Open、Draft，base `fix/technique-settlement-state-gates-v1`
- 本轮开始时 PR head：`ea1294aa98f0e2e9471fb1f088524c89f30d595b`
- main...开发分支：ahead 1101 / behind 0（本轮开始时比较结果）
- 未修改 main，未合并 PR。

## 发现的问题

检查 `src/multi-enemy-engine-gateway.js` 后发现，网关只检查任务状态为 `active` 或 `completed`，但没有复用旧引擎的场景入口约束。因此，直接调用网关的代码可以在地图任意位置启动多敌人遭遇；这与 `src/engine.js` 中的正式试玩规则不一致。

## 最小修复

- `quest=active`：必须位于原创试炼者 `ACTORS.bandit` 相邻一格。
- `quest=completed`：再次挑战必须位于原创竹隐老人 `ACTORS.elder` 相邻一格。
- 门禁失败返回 null，不计算伤害、不推进敌方回合、不创建存档。
- 仅复用仓库原创试玩地图坐标；这些坐标不是 jin.swf 的地图数据。

修改文件：
- `src/multi-enemy-engine-gateway.js`
- `tests/multi-enemy-engine-gateway.test.mjs`

新增回归覆盖：
- 任务进行中但远离试炼者时拒绝进入。
- 完成任务后远离老人时拒绝再次挑战。
- 回到老人相邻格后允许原创试玩再次挑战。
- 原有胜利连续回合测试显式模拟玩家返回老人身边。

## 测试与 Actions 证据

本轮提交后需以新 head 的 PR Actions 为准；本记录创建时尚未取得新提交的运行结果。

提交前最近一次已查询的 PR Actions：
- Run：[#48205083142](https://github.com/mjw3177109/newjingyong2/actions/runs/48205083142)
- Node 测试：success
- Chromium headless 游戏运行、NPC Canvas 点击与刷新：success
- SWF source-free inventory 与 IF 6607 结构探针：success
- FFDec Java 8 job：skipped（PR 事件工作流规则），不能写成 FFDec 本轮成功。

## 原始 SWF 证据边界

- main 中 `jin.swf` Git blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- 文件可从 GitHub 读取；本轮没有在当前执行环境重新运行 FFDec Java 8。
- 已有结构统计：DoAction 2468、FrameLabel 243、DefineSprite 372。
- `docs/story-audit/README.md` 明确：原作语义核实事件 0，可映射事件 0；IF 6607 条件栈来源及真假分支效果仍未知。
- 不把原创试玩的地图坐标、任务条件、角色、战斗数值登记为原作数据。

## 下一步

1. 轮询本轮新 head 的 Push/PR Actions，确认 Node、Chromium、SWF inventory 与 FFDec job 的真实结论。
2. 将多敌人网关接入浏览器 UI 前，先设计遭遇创建/恢复的唯一入口，避免 UI 直接构造 encounter。
3. 再处理防御、服药、逃跑及已学习原创武功的目标选择；伤害仍由引擎计算。
4. 在适用改编与商业发行权利得到确认前，不发布包含第三方受保护剧情的商业成品；所有人物、场景、道具、UI 均使用原创 Q 版国风素材。

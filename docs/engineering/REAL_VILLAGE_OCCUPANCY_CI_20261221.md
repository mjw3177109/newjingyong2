# 真实村庄占位规则 CI 验收记录（2026-12-21）

## 范围

本记录只覆盖原创 HTML5 Demo 的 `demo-village` Registry 与 typed-actor occupancy 规则，不代表从 `jin.swf` 恢复了原作地图、剧情、NPC 或战斗数据。

目标提交：
- `eaee533b1e9c28cc4513140cee86c2e2fcb9c732` — 在可信 World Registry 位置验证中阻止 NPC / enemy 占位格。
- `cec9882f4c6eac9a6351f6264bfbffc9a18e006a` — 增加回归测试：NPC 与敌人不可站立，pickup 格可站立。

## 可复核的源码事实

- `src/demo-village-region.js` 从 `src/demo-data.js` 与 `src/region-travel.js` 导入地图数据。
- `src/demo-data.js` 声明地图为 25×15，四个对象为 elder、merchant、herb、bandit。
- `src/region-world.js` 的 `validateWorldPosition` 检查地图边界、障碍、主要 NPC，以及 `actors` 中 kind 为 `npc` 或 `enemy` 的占位对象；pickup 不阻止玩家进入。
- `tests/demo-village-region.test.mjs` 包含对应回归断言。

## GitHub Actions 证据

目标提交 `cec9882f4c6eac9a6351f6264bfbffc9a18e006a` 的工作流结果：

| 事件 | Run | 结论 |
| --- | --- | --- |
| push | [50981035471](https://github.com/mjw3177109/newjingyong2/actions/runs/50981035471) | success |
| pull_request | [50981037642](https://github.com/mjw3177109/newjingyong2/actions/runs/50981037642) | success |

PR run 的四个 Job 均完成且 success：
- `html5-tests`
- `browser-smoke`
- `swf-inventory`
- `ffdec-java8-probe`

Chromium 步骤包含实际 HTML5 游戏、NPC Canvas 点击与刷新，以及现有多敌人战斗相关浏览器流程。FFDec Job 的步骤 `Check legacy FFDec CLI on original SWF (private ephemeral export)` 成功；上传的是 source-free 证据，不公开原始脚本或素材。

## 结论与限制

- 本次 typed actor occupancy 修复在 push 与 PR 两条 CI 流程均通过。
- 这证明当前测试覆盖范围通过，不代表 World Session 已接管 Canvas，也不代表全量地图交互已经完成。
- `docs/story-audit/README.md` 当前仍记录已语义核实的原作剧情事件为 **0**。
- IF 6607 的条件栈来源、变量语义及真假分支副作用仍未核实；不得据结构证据创建原作剧情映射。
- 未确认改编及商业发行权利前，不发布包含第三方受保护剧情的商业成品。

## 下一步

1. 把 pickup 采集状态做成独立、可持久化的对象状态，不再仅允许玩家走入格子。
2. 用 Chromium 验证拾取后对象隐藏、背包计数更新、刷新后不重复领取。
3. 之后再将 NPC / enemy 的活动状态纳入 World Session 影子投影；保持旧 Canvas 状态为权威，直到逐字段一致性测试通过。

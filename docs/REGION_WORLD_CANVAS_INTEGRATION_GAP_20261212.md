# 跨地图接入差距审计（2026-12-12）

## 本轮核验范围

- 分支列表：GitHub branch search 返回 20 条，仍有游标（cursor 非空），因此不是全量分支统计。
- PR：当前开放 PR 搜索返回 #20、#19、#18 等；#20 为 Draft，标题为“竹风山径路径规划：最短可行路线回归测试”。
- 审计分支：`feat/region-route-navigation-e2e-v1`。
- `src/region-world-travel.js` blob：`5ecec1a3199d82e768d8e47446ad3033d6193955`。
- `src/main.js` blob：`726b81693f49c455b3705de5c5ca8e023f8e31f1`。
- `jin.swf`（main）blob：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- `FFDec/ffdec.jar`（main）blob：`1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`。

## 关键发现：跨地图纯函数尚未接入主游戏循环

直接检查 `src/main.js` 的 import 列表：

- 已接入 `region-travel.js` 的 `enterBambooPass / moveBambooSession / talkBambooSession / leaveBambooPass`。
- 尚未 import `region-world.js` 或 `region-world-travel.js`。
- 当前竹径会话有单独的 `bambooSession`、`bamboo-entry:v1` 存储键。
- `save()` 在 `bambooSession` 存在时明确提示先返回村庄，山径探索暂不支持存档。

因此，世界地图注册表与 `travelWorldSession()` 目前属于已测试的数据/状态转换层，**不能称为 Canvas 已可跨地图往返，也不能称为跨地图存档已完成**。本轮不修改主循环，避免在未厘清现有 bambooSession、旧存档与 combat session 生命周期前引入双重状态源。

## 对应 CI 证据

提交 `065503025b36303a6f4cdeb64eeb591bf59e2d8a`：

- Push run [49015890195](https://github.com/mjw3177109/newjingyong2/actions/runs/49015890195)：completed / success。
- PR run [49015894942](https://github.com/mjw3177109/newjingyong2/actions/runs/49015894942)：completed / success。

两次运行均包含 html5-tests、browser-smoke、swf-inventory、ffdec-java8-probe 四项成功。Push Chromium 步骤覆盖现有 NPC、群战目标/失败/防御/服药/撤离/单体招式/范围招式及刷新；**没有**名为跨地图往返的浏览器步骤。FFDec Java 8 对原始 SWF 的私有临时导出步骤成功，SWF Inventory 结构检查成功；这些不等于剧情语义解析成功。

## 原作证据边界

当前 `docs/story-audit/README.md` 的原作事件表仍为“暂无”，已语义核实原作剧情事件为 0。DoAction 2468、FrameLabel 243、DefineSprite 372 是结构统计，不是剧情事件。IF 6607 的条件栈来源及真假分支效果仍未知。不得将原创竹风山径、石阶小院、NPC、敌人或战斗数值登记为原作事实。

## 下一步实施顺序

1. 定义统一的 world session schema，明确 `regionId / position / per-region NPC state / per-region pickup state`。
2. 写纯函数迁移：旧 bamboo session → 新 world session；拒绝不完整或互相矛盾的存档。
3. 让 Canvas 绘制和输入处理只读取一个活动 region/session，避免同时存在 bambooSession 与 worldSession 两个权威状态。
4. 出口交互先构造候选快照，验证目标入口和存储写入/读回成功后再提交内存状态；失败时回滚。
5. 增加真实 Chromium 往返、刷新恢复、存储故障回滚测试。
6. 完成上述验证后，再考虑合并到更高层开发分支；不自动合并 main。

本文件只记录实现边界和验证证据，不包含原始 SWF 脚本、对白、美术或音频内容。

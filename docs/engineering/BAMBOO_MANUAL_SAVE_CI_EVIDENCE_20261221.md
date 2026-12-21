# 2026-12-21 竹径手动存档适配器事务验收记录

## 本轮基线

- 仓库：`mjw3177109/newjingyong2`
- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`（本轮未修改）
- 验收对象：PR #79
- PR head：`37c6bf9852d6feea28d60fbd4f092cbc41db39af`
- PR base：`5427c27f5b3790ac3f25342b1552c003fdf2a2b3`
- Actions：[#50741933527](https://github.com/mjw3177109/newjingyong2/actions/runs/50741933527)

## CI 结果

Actions run `50741933527` 已完成：

| Job | 结果 | 说明 |
|---|---|---|
| html5-tests | success | Node 静态解析与单元/集成测试步骤成功；原创插画文件检查成功 |
| browser-smoke | success | Chromium 实际 HTML5 游戏冒烟、NPC 点击与刷新、多敌人战斗/武功/撤退及存档回滚流程成功 |
| swf-inventory | success | 对原始 SWF 执行 source-free 结构索引、IF 6607 结构探针、分支边界及证据一致性检查成功 |
| ffdec-java8-probe | skipped | 本次 PR 工作流未执行 FFDec Java 8；不得描述为本次 FFDec 导出通过 |

## 新增集成测试覆盖

文件：`tests/bamboo-manual-save-adapter-transaction.integration.test.mjs`

该测试将生产适配器 `saveBambooManualProgress()` 与生产事务 `commitBambooRecoveryPair()` 连接，使用可控 Storage 验证：

1. 双键保存后分别读回入口检查点和区域 Session。
2. 第二个键写入失败时恢复两个旧值，并返回回滚结果。
3. 补偿失败时锁定运行时，且不报告保存成功。

这验证的是适配器与双键事务的 Node 集成，不等于真实用户浏览器中已完成竹径手动保存后的页面重载恢复。该浏览器级专项流程仍需独立测试。

## 原始 SWF 与剧情语义边界

当前正式审计表：[`docs/story-audit/README.md`](../story-audit/README.md)。

已记录的结构事实包括 DoAction 2468、FrameLabel 243、DefineSprite 372，以及 IF 6607 的结构锚点。结构索引和 source-free opcode/control-flow 检查不能证明剧情语义。

- IF 6607 条件栈来源：unknown
- 真分支效果：unknown
- 假分支效果：unknown
- 已语义核实原作剧情事件：0
- 可映射原作事件：0

本轮没有重新运行 FFDec Java 8，也没有新增原作剧情、地图、数值或战斗机制映射。任何后续映射必须附原始 SWF 哈希、FFDec/Java 版本、脚本/偏移定位、条件栈来源、真假路径可观测效果和独立复核记录。

## 当前工程缺口与下一步

1. 为竹径手动保存增加专门的 Chromium 端到端流程：进入竹径、手动保存、页面重载、恢复位置及入口快照，并验证两个键一致。
2. 在浏览器环境中注入第二键写入失败和补偿失败，验证 UI 提示与运行时锁定。
3. 将竹径区域状态与村庄状态迁移到统一 World Session；在此之前不删除旧 bambooSession 或旧存档键。
4. 将战斗、对话、背包、装备、武功和任务历史纳入迁移契约，逐项验证不丢失。

本记录只归档本次 Actions 实际证据，不代表 Canvas 已由 World Session 接管，也不代表完整 1:1 复刻。

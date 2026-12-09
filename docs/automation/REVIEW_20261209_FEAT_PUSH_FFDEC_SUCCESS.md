# 2026-12-09：feat Push 全链路 CI 与 FFDec 复核

## 分支与 PR 基线

- 默认分支 main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- 开发分支：`feat/multi-enemy-battle-core-v1`。
- GitHub compare：main...开发分支 ahead **1155** / behind **0**。
- PR #7：Open / Draft，base 为 `fix/technique-settlement-state-gates-v1`；未合并。
- 本记录仅追加到指定开发分支，不修改 main，不调整 PR base。

## CI 触发修复后的新证据

修复提交 `c58ed45b6406c958b935ae0736dcdb5b1eac8aa8` 的 Push 事件现已返回成功运行：

- [Push Actions #48397569237](https://github.com/mjw3177109/newjingyong2/actions/runs/48397569237)：四个 job 均 completed/success。
  - `html5-tests`：success
  - `browser-smoke`：success
  - `swf-inventory`：success
  - `ffdec-java8-probe`：success
- 后续同一工作流链路 [Actions #48397612410](https://github.com/mjw3177109/newjingyong2/actions/runs/48397612410) 的 job 查询也确认四项均 completed/success；FFDec job 中 Java 8 setup、原始 SWF 私有临时导出、脱敏可复现性证据上传步骤均 success。

这验证了此前 `feat/**` Push 过滤器遗漏的问题已修复，FFDec job 不再被跳过。FFDec 导出仅在 runner 私有临时目录执行；不公开脚本、对白、原始路径或媒体。

## 不能从该 CI 推导的结论

- FFDec job success 证明本次自动化探针/导出步骤成功，不代表人工逐个解释了脚本语义。
- SWF Inventory 的 IF 6607、AVM1 前驱、Push 类型及控制流证据仍属静态结构证据。
- 当前剧情审计表仍登记：DoAction 2468、FrameLabel 243、DefineSprite 372；这些是结构计数。
- IF 6607 的条件栈来源、运行时可达性、真/假分支效果仍未确证。
- 已语义核实原作剧情事件仍为 **0**，可映射原作事件仍为 **0**。本轮不增加事件条目，不把 FFDec 导出成功误报为剧情复刻。

## 浏览器验收边界

`browser-smoke` success 是现有通用浏览器冒烟；它没有覆盖群战入口完整点击流程、两名敌人独立 HP、玩家受击、刷新恢复及胜负清理。因此多敌人浏览器 E2E 仍未验收。

源码审查确认群战存档写入/清理具有快照与失败回滚尝试，但浏览器 Storage 不提供事务保证；若回滚写入本身也失败，不能承诺旧值一定恢复。后续需在浏览器测试中覆盖该双重故障并给玩家可见的恢复失败提示。

## 下一阶段

1. 增加 Chromium 专用群战 E2E：入口门禁、逐个目标攻击、双方 HP、反击、刷新恢复、胜利/失败清理。
2. 增加 LocalStorage 故障注入：写入后 read-back 失败、删除后 read-back 失败、回滚写入再次失败。
3. 对 FFDec 脱敏导出索引中单个候选，逐条追踪栈来源、状态读取/写入、调用副作用及两条分支；由独立复核后才可登记原作事件。
4. 只有取得可追溯语义证据的事件才能进入 HTML5 映射；权利状态未确认前不发布含第三方受保护剧情的商业成品。

所有可玩美术继续使用原创 Q 版国风资产，不复用原 SWF 美术、音频或可直接识别素材。

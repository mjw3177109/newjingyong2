# 多敌人浏览器会话持久化 V1｜2026-12-09

## 本轮实现
- 新增 `src/multi-enemy-session-storage.js`：使用独立 key `newjingyong2:multi-enemy-session:v1` 保存版本化 envelope；严格检查字段、版本、UTF-8 字节上限，并验证写入 read-back。
- `src/main.js`：进入群战前先持久化经验证的普通游戏 checkpoint + 独立 combat-save envelope；攻击结算后先写入新状态，写入失败则回滚内存状态并拒绝本次动作；胜利/失败清除群战 session。
- 页面初始化时只在 checkpoint 可解码、combat save 可解析、敌人 roster 属于批准目录、玩家 HP 一致、无旧战斗/对话且仍处于允许的入口相邻位置时恢复；不匹配的孤立 session 会被清除。
- 手动读取普通存档和重新开始会清理独立群战 session，避免两套状态冲突。
- 新增 `tests/multi-enemy-session-storage.test.mjs`，覆盖有效往返、错误版本/超大输入拒绝、存储不可用和清理验证；`npm run check` 加入新模块语法检查。

## 本轮 CI 失败与修复
- 首轮 Actions #48323946947 的 html5-tests 报 7 项失败，原因是手动存档故障注入测试在 VM 中单独执行 `save()`，而新增的内存态保护引用了未注入的 `multiEnemyEncounter`，产生 ReferenceError。
- 已移除该不兼容的函数内 guard；独立群战 session 不与普通存档共享 key，故无需改变手动存档函数的测试契约。修复提交：`0e126a3eb4587fe0e3d91cb5b514b91f4dc60bd3`。
- 后续 Actions 仍需完成；不得把首轮失败记为通过，也不得把修复后尚未结束的运行记为通过。

## 当前验收限制
- 本轮没有本地 Node/Chromium 环境；以 GitHub Actions 最终结果为准。
- 本轮 CI 的 browser-smoke 现有步骤只覆盖原试玩/NPC 点击与刷新，不专门断言群战恢复；需要增加群战专项 Chromium E2E，验证遭遇恢复、敌人 HP、玩家 HP 和攻击后再刷新。
- Push 事件未取得本轮对应运行；PR 事件的 FFDec Java 8 作业会按 workflow 条件 skipped。原作 FFDec 证据不能以 skipped 代替。
- 原作剧情/事件审计表仍为 0 条语义核实事件；本轮新增存档数据均为原创演示 roster，不是 `jin.swf` 解析结果。

## 下一步
1. 等待修复提交的 Node/Chromium/SWF Inventory 结果。
2. 新增专用 Chromium 群战刷新恢复 E2E。
3. 再补多敌人武功、防御、服药、撤退与一次性奖励的引擎状态转移。
4. 只有在授权隔离环境有实际 Java 8 + FFDec Push 运行时，才更新原作脚本/剧情证据。

PR 保持 Draft，main 不修改、不合并。未确认必要改编和商业发行权利前，不发布含第三方受保护剧情的商业成品。

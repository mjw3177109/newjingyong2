# 2026-12-10 多敌人失败路径验收边界复核

## 本轮仓库状态

- 仓库：`mjw3177109/newjingyong2`
- 开发分支：`feat/multi-enemy-battle-core-v1`
- 与 `main` 比较：ahead 1168 / behind 0；main 基准 SHA `f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- PR #7：Open、Draft，未合并。
- 本轮未修改 main，也未合并任何 PR。

## 本轮真实 Actions 证据

- Push run [48495863718](https://github.com/mjw3177109/newjingyong2/actions/runs/48495863718)：completed / success。
- PR run [48495871289](https://github.com/mjw3177109/newjingyong2/actions/runs/48495871289)：completed / success。
- 两次运行的 `html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe` 均 completed / success。
- Push 的 FFDec job 确实执行了步骤 `Check legacy FFDec CLI on original SWF (private ephemeral export)`，并成功；PR run 也实际执行并成功，不是 skipped。
- Chromium job 的步骤明确包含 `Exercise real multi-enemy combat targeting and refresh`，本轮通过。

## 浏览器覆盖边界（按源码核对）

`tests/browser_multi_enemy.py` 当前完整流程实际覆盖：

1. UI 接取原创演示任务、采集草药并导航至入口；
2. 进入群战并持久化；
3. 两名敌人分别受击、对方 HP 不变；
4. 敌方反击降低玩家 HP；
5. 刷新后恢复两名敌人及玩家 HP；
6. 活动群战时入口禁用；
7. 先击败一名敌人、另一名继续存在；
8. 全部敌人击败后清理会话，刷新后不复活。

**该 Chromium 脚本目前只走胜利路径，没有实际触发玩家战败。** 因而 Actions 中 browser-smoke 通过不能表述为“浏览器战败 E2E 已通过”。

失败逻辑已有 Node 单元证据：`tests/multi-enemy-engine-gateway.test.mjs` 的 `defeat follows the demo recovery rule and omits an active-combat save` 将玩家 HP 设为 1，验证结果为 defeat、恢复 HP 50、坐标 (5,8)、`save === null`。这是引擎单元测试，不是浏览器 / LocalStorage 生命周期验收。

`src/main.js` 的 `multiEnemyAttack()` 在 victory 或 defeat 时将内存遭遇置空，再调用 `persistMultiEnemySession()` 清理独立会话；若保存/清理失败，会回滚本次内存状态。此路径目前仍需要浏览器端真实验证，特别是失败后的 UI、存储清除和刷新恢复。

## 原始 SWF / FFDec 证据边界

- `main/jin.swf` Git Blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
- 当前审计表 `docs/story-audit/README.md` 仍明确记载：DoAction 2468、FrameLabel 243、DefineSprite 372；这些是结构事实，不是剧情事件。
- 已语义核实原作剧情事件：**0**；可映射原作事件：**0**。
- FFDec Java 8 的本轮 Push 私有临时导出步骤成功；只上传脱敏结构、哈希与审计证据，不公开反编译源码、原始媒体或素材。
- IF 6607 的条件栈来源及真/假分支实际副作用仍未知，不得登记为原作剧情事件。

## 下一阶段

1. 为失败路径增加专门的 Chromium E2E：在合法任务/入口状态下构造可验证的低 HP 战斗检查点，触发真实敌方回合致败。
2. 断言战败提示、HP=50、位置=(5,8)、独立群战 session 被清除。
3. 刷新后断言旧群战不恢复；同时保留存储清理失败时的回滚测试。
4. 再接入群战武功、防御、服药、撤退，并逐项增加浏览器验收。
5. 原作剧情审计继续等待授权隔离环境中的私有脚本语义复核；在取得条件栈与双分支副作用的可复核证据前，事件数维持 0。

## 权利与素材边界

当前群战、敌人、坐标、名称和数值均为原创演示内容，不是从 `jin.swf` 恢复的数据。所有人物、场景、道具和 UI 继续使用原创 Q 版国风素材；未经必要改编及商业发行权利确认，不发布包含第三方受保护剧情的商业成品。


## 2026-12-10 03:25 PST：自动化复核补充（源码边界与最新 CI）

- 当前 main SHA：`f960b9a7405faca04ca313606ab1b236d85ed4bf`；开发分支 SHA：`3eac25a80dc2fad6d1253b5213b2daad101da947`；分支列表共 8 条。PR #7 仍为 Open / Draft，未合并。
- 最新 Push run [#48514093400](https://github.com/mjw3177109/newjingyong2/actions/runs/48514093400) 与 PR run [#48514103161](https://github.com/mjw3177109/newjingyong2/actions/runs/48514103161) 均为 completed / success。历史失败 #48478654152、#48478660441 保留为失败记录，不覆盖。
- 重新读取 `tests/browser_multi_enemy.py`：当前脚本完整走任务前置、双敌人独立 HP、敌方反击、刷新恢复、胜利清理；未包含玩家战败场景。故 browser-smoke 通过不等于战败浏览器验收通过。
- 重新读取 `src/main.js`：`multiEnemyAttack()` 对 victory/defeat 均先将内存遭遇置空，再调用 `persistMultiEnemySession()`；若清理失败，恢复攻击前的 state 与 encounter 并取消本次操作。该回滚路径尚无真实浏览器故障注入验证。
- 重新读取 `src/multi-enemy-engine-gateway.js` 与 `tests/multi-enemy-engine-gateway.test.mjs`：战败单测以玩家 HP=1、单个批准敌人攻击力 2 构造，断言 outcome=defeat、HP=50、坐标=(5,8)、save=null。此为引擎单测，不是 Chromium 生命周期测试。
- `docs/story-audit/README.md` 仍明确：DoAction 2468、FrameLabel 243、DefineSprite 372；已语义核实原作剧情事件 0、可映射事件 0。IF 6607 条件栈来源及真/假分支副作用未知。上述数量仅为结构事实。
- 本次连接可读取 GitHub 文本源码与 CI 元数据，但不能在此执行仓库的 Chromium/FFDec 本地 runner，也未下载/解包本轮 FFDec 工件；因此没有新增反编译语义证据，也没有声称本轮重新运行 FFDec。

### 下一项最小代码变更

为战败 E2E 建立专用、受限的测试夹具：只允许在 Playwright 测试环境中生成经 schema 验证的低 HP 检查点；不暴露生产 UI 调试入口、不允许自定义敌人身份/攻击力。随后通过真实 UI 敌方回合触发 defeat，断言提示、HP、坐标、会话清除与刷新不复活。再单独注入 `removeItem`/读回失败，验证 UI 与内存回滚保持一致。完成前继续保持 Draft。

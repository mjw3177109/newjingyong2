# 群战战败 Chromium E2E 实施卡（2026-12-10）

## 本轮源码核验范围

审计分支：`feat/multi-enemy-battle-core-v1`

核验文件：
- `tests/browser_multi_enemy.py`
- `src/multi-enemy-engine-gateway.js`
- `src/multi-enemy-session-storage.js`
- `docs/story-audit/README.md`

当前浏览器专项脚本只走胜利路线：创建群战、分别攻击两个目标、验证敌人 HP 独立、刷新恢复、逐个击败并确认会话清除。脚本没有构造玩家战败，也没有验证战败后刷新不复活。

引擎网关已有战败结算：HP 归 50、坐标设为 (5,8)、结果不创建 combatSave。存储模块的 clear 操作会先读取旧值、删除后读回；失败时尝试恢复旧值。这些是源码事实，不等于浏览器路径已验证。

## 测试实现约束

1. 只在 Playwright 测试环境构造低 HP 检查点；不得向生产 UI 暴露测试入口。
2. 低 HP 的主存档 checkpoint 与 combatSave 必须由同一合法状态生成，玩家 HP、位置、任务、对话状态及遭遇状态保持一致；禁止只改其中一个 JSON 字段。
3. 测试先通过真实任务流程进入群战，再由测试夹具在页面上下文中写入经过生产解析器可接受的同版本快照；重新加载后必须由生产恢复路径恢复战斗。
4. 通过真实 Canvas 目标点击触发敌方回合，直到 HP 降至 0；不可直接调用 `resolveMultiEnemyEngineAttack` 或伪造 defeat 返回值冒充 E2E。
5. 验证最终主存档玩家 HP=50、坐标=(5,8)，群战 session key 不存在；随后 reload，再验证 session key 仍不存在、UI 不显示活动遭遇。
6. 单独做存储故障注入：removeItem 抛错，以及删除后 getItem 抛错。断言旧会话被尽力恢复、攻击状态不提交；无法恢复时测试必须显式失败，不能把“清理失败”报告成成功战败。
7. 检查页面错误、控制台错误，并保留仅含原创演示 UI 的截图/日志；不上传原 SWF 脚本或素材。

## 建议的最小测试拆分

- `test_defeat_clears_session_and_restores_player`：真实 UI 战败、HP/坐标、会话清除、刷新不复活。
- `test_defeat_clear_failure_rolls_back_turn`：清理抛错时玩家与遭遇维持攻击前状态。
- `test_defeat_clear_readback_failure_restores_session`：删除后读回异常时恢复旧会话；无法恢复则明确报错。

## 通过门槛

只有上述浏览器测试在 Chromium 实际执行并由 Push 与 PR Actions 成功，才能把“战败浏览器闭环”标记为完成。Node 单测、静态源码检查或工作流中未执行/跳过的步骤均不算。

## 原作证据边界

`docs/story-audit/README.md` 当前记录已语义核实原作剧情事件为 0。SWF/FFDec 的结构工件和 IF 6607 指令窗口只提供静态结构证据；条件栈来源、变量含义、真/假分支副作用仍未知。本卡不增加原作事件映射，也不把原创试炼数据当作原作数据。

未经改编及商业发行权利确认，不发布包含第三方受保护剧情的商业成品；美术、人物、场景、道具和 UI 继续使用原创 Q 版国风设计。

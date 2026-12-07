# 2026-12-07 09:20 UTC：自动化轮次 11 — 分支、CI 与事件/战斗边界复核

## 本轮范围
仅检查 `mjw3177109/newjingyong2`，未修改 main、未合并 PR、未触碰其他仓库或自动化。

## GitHub 状态（本轮实时读取）
- 默认分支：`main`；仓库权限返回 push/admin。
- 分支列表：`main`、`feature/html5-qstyle-foundation`、`feature/demo-technique-rules-v1`、`fix/demo-technique-id-lookup`、`feature/demo-technique-progression-v1`、`feature/engine-technique-settlement-v1`、`fix/technique-settlement-state-gates-v1`，共 7 个。
- 开放 PR：#1 至 #6，共 6 个；均为 Draft / Open（PR #6 本轮单独核实）。
- PR #6：base `feature/engine-technique-settlement-v1`，head `fix/technique-settlement-state-gates-v1`；head SHA `f0ae56fae651181d97d9c04927d649dc883d4d12`；base SHA `af26892f0736b323ea1708ceb27e2ac771f3fc72`；33 commits、18 files、+523/-29；未合并，可合并性字段为 true，但仍保持 Draft。
- 默认分支 main SHA：`f960b9a7405faca04ca313606ab1b236d85ed4bf`。提交搜索当前返回 main 的该提交；不能据此推断开发分支没有新提交，PR #6 的 head SHA 才是本轮开发分支锚点。

## CI（针对 PR #6 当前 head SHA）
- Push run #47865003518：completed / success，4 个 job 全部成功。
- Pull-request run #47865020418：completed / success，4 个 job 全部成功。
- 两次均包含 `html5-tests`、`swf-inventory`、`browser-smoke`、`ffdec-java8-probe`。
- 本轮检查到的步骤显示：Node 静态解析与单元测试通过；Chromium 实际运行游戏、NPC Canvas 点击与刷新通过；SWF 结构/IF 6607 及相关源无关索引步骤通过；Java 8 + FFDec 对原始 SWF 临时导出步骤通过。CI 成功仅表示这些自动化步骤成功，不等于原作剧情语义已恢复。

## 本轮代码审查发现
1. `src/event-conditions.js` 与 `src/event-trigger.js` 已有原创 HTML5 事件条件/效果执行器：支持 all/any/not、比较操作、深度和路径白名单、事件历史、防重复、状态预检及快照式更新。文件头明确声明没有源 SWF 事件数据。因此本轮不重复新建事件 DSL。
2. `src/combat-command-dispatcher.js` 将普通动作与武功统一为 UI 命令边界；底层规则仍由 `engine.js` 所有。它是原创演示战斗逻辑，不是原作战斗数据。
3. 发现一个后续值得专门处理的可维护性风险：普通动作分支在战斗结束时通过检查 `flags.banditBeaten` 与玩家 HP 是否为 50 来推断 victory/defeat。这与当前演示引擎的固定检查点恢复规则相匹配，但属于隐式耦合；若未来调整恢复 HP/检查点，分发器的 outcome 推断可能失真。**本轮未擅自改引擎契约**，下一步应让 engine 明确返回终局原因（或以不可歧义的 transition metadata 表达），并为 victory/defeat/fled 分别增加测试。
4. `package.json` 的 `npm run check` 执行 Node 静态检查和测试；浏览器验收由独立 Chromium workflow job 完成。CI 绿灯不代替实际玩法内容完整度。

## 原作 SWF / 剧情对照表状态
本轮读取开发分支 `docs/story-audit/README.md`。表内原作事件行仍为“暂无”，已核实原作剧情事件为 0；结构统计 DoAction 2468、FrameLabel 243、DefineSprite 372 仅是结构事实。IF 6607 的条件栈来源、变量语义、真/假分支副作用仍未核实。不能将 FFDec 导出成功、opcode/offset 或结构候选升级为剧情事件。
- 原始文件定位：[jin.swf](../../jin.swf)
- 事件审计表：[README](../story-audit/README.md)
- FFDec Java 8 本轮 CI 步骤成功，但本轮没有在独立人工隔离环境中逐条读取导出脚本并确认语义；不得声称本轮新增剧情发现。

## 本轮结论与下一步
- 已完成分支/PR/CI 实时审计和事件/战斗实现边界复核。
- 本轮没有新增游戏逻辑代码；避免在没有复现用例时改动战斗结算契约。
- 下一轮优先：为战斗引擎增加明确终局原因元数据，消除 dispatcher 对固定 HP=50 检查点的隐式依赖；随后做多敌人回合模型。
- 原作事件映射仍为 0。继续只使用原创 Q 版国风人物、场景、道具和 UI；未确认改编及发行权利前，不发布含第三方受保护剧情的商业成品。

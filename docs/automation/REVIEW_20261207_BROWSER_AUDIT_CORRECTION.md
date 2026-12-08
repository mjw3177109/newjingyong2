# 2026-12-07 浏览器验收重新核对：事件存档已闭环，武功操作仍缺端到端覆盖

## 本轮核对范围

- 分支：`fix/technique-settlement-state-gates-v1`
- PR：#6（Open / Draft）
- 原始文件：`main:jin.swf`，Git Blob SHA `7ac95c272a71c06a86dc7dc772c647a0d1410f60`
- 本轮读取：`src/main.js`、`index.html`、`tests/browser_smoke.py`、`src/demo-technique-rules.js`、`src/demo-technique-combat-adapter.js`、`docs/story-audit/README.md`

## 更正：浏览器事件与存档闭环已有实际覆盖

此前审计把“事件触发—保存—刷新—恢复—重复触发”列为待实现，重新逐段读取 `tests/browser_smoke.py` 后确认，这个判断已经过时。现有 Chromium 脚本已经实际覆盖原创试玩的以下路径：

1. 经 UI 接取任务、采集物品、首次战斗胜利和完成任务；
2. 校验任务银两与竹纹短剑只发放一次；
3. 通过 UI 保存，读取 localStorage 中的 eventHistory；
4. 重新挑战，验证奖励数额、武器数量和里程碑 eventHistory 不增加；
5. 真实 reload 后读取存档，并再次挑战，确认奖励不重复；
6. JSON 导出/导入、取消导入、明确同意导入、再次保存、刷新和读取；
7. 移动端触屏存档及区域独立恢复路径。

这不是本轮新跑出的 CI 结果，而是对当前分支已提交测试源码的重新核读。对应的历史/最近 CI 必须以具体 Actions 运行记录为准。

## 当前仍缺的真实浏览器覆盖：武功 UI 全流程

`index.html` 已存在 `#learn-technique` 和 `#technique` 控件；`src/main.js` 已将学习按钮接到 `learnTechnique()`，施展按钮接到 `techniqueAction()`，并把 techniqueProgression 放入存档封套。

但当前 `tests/browser_smoke.py` 的完整流程主要验证普通攻击、任务、装备、事件历史和存档；尚未看到通过真实 UI 完成“学习招式→战斗中施展→内力/敌方气血变化→保存刷新恢复→继续施展”的断言。

下一项最小实现应扩展既有 Playwright/Chromium 脚本，不新增测试框架：
- 在合法任务状态、靠近老人且非战斗/非对话时学习原创演示招式；
- 验证银两扣除、已学状态及按钮可用状态；
- 进入原创演示战斗，施展招式并断言 MP、敌方 HP 和战斗结果；
- 保存并 reload，明确读取后验证 techniqueProgression 恢复；
- 再次施展，验证资源扣除和结果正确；
- 保留所有原有事件/存档断言，避免重排既有流程引入脆弱性。

招式名称、消耗与伤害均为原创演示数据，不是 `jin.swf` 的解析结果。

## 原始剧情取证边界

当前 `docs/story-audit/README.md` 的正式表格仍为暂无原作事件。SWF 结构统计（DoAction 2468、FrameLabel 243、DefineSprite 372）只说明文件结构。IF 6607 的栈来源、变量语义和真假分支效果尚未完成语义核验；因此本轮仍登记原作已核实剧情事件 **0 条**，不得映射原创试玩事件为原作剧情。

FFDec Java 8 的真实导出由本轮检查的 Push Actions 运行完成；本轮未在本地重新启动 FFDec，也未取得/人工阅读原始反编译脚本。公开证据继续只保留脱敏结构信息。

## 权利与发布

原作剧情的改编和发行授权尚未在本轮取得可审查证明。继续保持 PR Draft，不将含第三方受保护剧情的商业版本发布；所有人物、场景、道具、UI 和音频继续使用独立原创素材。

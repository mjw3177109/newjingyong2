# HTML5 武侠 RPG 主线迁移基线

> 核验日期：2026-12-30  
> 仓库：`mjw3177109/newjingyong2`  
> 本文是以 `main` 为基线的工程状态记录，不代表游戏已完成，也不把原创演示数据当作原作数据。

## 1. 本次核验的 main 基线

- 默认分支：`main`。
- main 当前已确认包含原始输入文件 `jin.swf` 与 `FFDec/ffdec.jar`。
- Git Blob SHA：
  - `jin.swf`: `7ac95c272a71c06a86dc7dc772c647a0d1410f60`
  - `FFDec/ffdec.jar`: `1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`
- 本次读取 main 的 `package.json` 返回 404；因此不能声称 main 已具备可直接运行的 npm/HTML5 工程。
- 当前可用的 HTML5 源码、测试与工作流位于开发分支/PR 链中。不得将这些内容误报为 main 已集成。

## 2. 原作证据状态

开发分支 `feature/mainline-story-evidence-ledger-20261228` 中维护了 `docs/story-audit/README.md`。该台账明确记录：

| 对象 | 状态 | 约束 |
|---|---|---|
| 原始 SWF 文件身份 | 已确认 | 以 Git Blob SHA 标识 |
| FFDec / Java 8 历史执行 | 有 Actions 记录 | 历史执行不等于本轮重新反编译 |
| IF 6607 | unverified | 条件栈、运行时值及分支副作用未闭环 |
| 原作地图语义 | 未验证 | 不建立猜测映射 |
| 原作事件条件 | 未验证 | 不把字面跳转候选计为事件 |
| 原作战斗数值 | 未验证 | 不使用原创演示数值冒充原作数据 |
| 已语义核实的剧情事件 | **0 条** | 未达到证据门槛的项目保持 unverified |

事件升级为 verified，至少需要源文件身份、FFDec/Java 版本、帧/标签/偏移边界、完整条件栈、真假分支副作用、字段语义依据、独立复核方法及授权范围记录。

## 3. HTML5 工程当前验收边界

开发 PR #186–#190 中的战斗模块属于原创演示实现。PR #189/#190 的 Chromium 测试覆盖浏览器刷新恢复和存储异常回滚；这不代表原作战斗规则、原作数值或剧情事件已经复刻。

PR #190 精确提交 `52c1e9a75019741422e4b89e4c2264678702f228` 的 CI 记录：
- Push run #52721207385：Node 与 Chromium jobs success。
- Pull Request run #52721216204：Node 与 Chromium jobs success。

上述测试只证明当前原创 demo checkpoint 行为。

## 4. 建议的 main 迁移策略

为避免把大量开发分支的历史提交整体带入 main，采用逐文件、可运行闭包迁移：

1. 盘点 HTML 入口、模块依赖、静态资源和测试依赖，确认每个文件来源分支与 commit。
2. 从 main 新建短生命周期分支，只迁移启动页面、最小运行时模块及原创占位资源。
3. 同一 PR 添加可重复的 Node 检查与 Chromium smoke test；不把 FFDec 检查设为无关 HTML5 PR 的虚假通过条件。
4. 每批迁移后从干净 checkout 执行构建/测试，记录精确 HEAD、命令、job 和结果。
5. 在基础页面可运行后，再按依赖逐批迁移探索、NPC 交互、对话/任务、背包/装备、战斗、存档模块。
6. PR 以 main 为 base；stacked PR 必须按依赖顺序审查，不跳过前置变更。

## 5. 美术、版权与发布门禁

- 人物、场景、道具、UI、图像及音频均使用新创 Q 版国风内容。
- 不复用 SWF 美术、音频或可直接识别的素材。
- 原始剧情/事件只在授权范围内进行结构和语义核验；没有充分证据的事件不得写成已解析。
- 在改编和商业发行权利确认前，不发布包含第三方受保护剧情的商业成品。

## 6. 下一阶段验收清单

- [ ] 记录 `feature/mainline-html5-playable-slice-20261228` 的精确 HEAD 与文件依赖清单。
- [ ] 形成 main-base 最小可运行 HTML5 文件集。
- [ ] 从干净 checkout 验证浏览器入口可加载。
- [ ] 建立 main-base Chromium smoke test。
- [ ] 将来源分支/commit 与迁移文件逐项关联。
- [ ] 原作剧情台账保持 0 verified，直至逐条满足证据门槛。

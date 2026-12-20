# 2026-12-19 16:21 PST 工程与来源审计检查点

> 本记录只登记本轮可直接从 GitHub API、仓库文件和 Actions 结果核验的事实。它不把 CI 成功等同于原作剧情语义已恢复。

## 仓库基线

- 仓库：`mjw3177109/newjingyong2`
- 默认分支：`main`（本轮未写入 main）。
- 原始文件 `jin.swf` 在 main 可读取；Git blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。这是 Git blob 标识，不是文件 SHA-256。
- `README.md`、`package.json` 在 main 的 Contents API 查询返回 404；因此不能宣称 main 已具备完整 HTML5 项目入口。
- 本轮分支搜索返回 74 条分支记录（首批 100 上限以内），包含 main、World Session、World Registry、Canvas、战斗和存档相关分支；该结果不代表分支全部已集成。

## PR 与验收

- PR #73：Open / Draft，标题“Fail closed when legacy inventory Storage getter throws”。
- PR #73 head commit：`868932eb20e30cc450a51451b7f5d02b1cff66a8`。
- 对应 Actions run [50547446708](https://github.com/mjw3177109/newjingyong2/actions/runs/50547446708)：completed / success。
- 四项 jobs 全部 success：`html5-tests`、`browser-smoke`、`swf-inventory`、`ffdec-java8-probe`。
- Chromium 实际执行了游戏启动、NPC 点击与刷新、群战目标/失败/防御/服药/撤离/武功及范围技能的浏览器回归步骤。
- SWF Inventory 执行了 IF 6607 结构探针、Push 操作数类型、前驱结构、偏移交叉核验及相关脱敏工件上传。
- FFDec Java 8 job 实际执行原始 SWF 的私有临时导出步骤并成功。
- 上述仅证明该提交的测试与审计工具执行成功，不证明原作剧情语义已核实；PR #73 仍未合并。

## 原作剧情/事件审计

审计表当前仍只有“暂无已核实原作事件”条目。结构定位、操作码窗口、分支偏移、双导出成功均不是剧情事件本身。

| 项目 | 当前结论 |
|---|---|
| 原作语义核实事件数 | 0 |
| IF 6607 条件栈来源 | unknown |
| IF 6607 真分支效果 | unknown |
| IF 6607 假分支效果 | unknown |
| 可映射至 HTML5 的原作事件 | 0 |
| 发布授权 | 未提供可核验授权证据 |

已知结构锚点仍仅限于审计台账记录：根时间轴第 55 帧、DoAction 9、IF 偏移 6607、顺序后继 6612、跳转目标 6623、相对位移 11。不得据此推断地图、NPC、任务、对白、战斗或数值。

## 下一阶段门禁

1. 先审查 PR #73 的 getter fail-closed 行为及空存储/部分读取门禁，不把“可读”误当作“可迁移”。
2. World Session 整合必须以单一可运行 Canvas 入口为验收对象，串联可信 World Registry、村庄动态占位和区域往返；不能仅以多个独立 Draft PR 作为完成证明。
3. 对 IF 6607，只有在获得授权的隔离环境中完成操作数/条件栈来源、变量读写、真假两条路径的可观测副作用、独立复核和稳定来源哈希后，才允许登记第一条原作事件。
4. 所有原创试玩事件、角色、地图、装备、技能与数值继续单独标记，不计入原作复刻进度。

## 权利与素材边界

继续使用新创 Q 版国风人物、场景、道具和 UI；不复用原 SWF 美术、音频或可直接识别素材。未核实相关改编及发行权利前，不发布包含第三方受保护剧情的商业成品。

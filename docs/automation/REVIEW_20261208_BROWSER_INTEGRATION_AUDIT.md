# 多敌人浏览器接线审计（2026-12-08）

## 本轮范围与证据

检查分支：`feat/multi-enemy-battle-core-v1`。

本轮直接读取并核对：
- `src/main.js`（blob `fb701aea33d46f120ee2cfb2628026d80881edf8`）
- `src/combat-command-dispatcher.js`（blob `cbf67b915f377c14e1cf0592c0853ea30d2ff3d4`）
- `src/multi-enemy-engine-gateway.js`（blob `ceb3fff9d1ada51754f6002dc38a7696c4982f78`）
- `src/multi-enemy-combat-controller.js`（blob `054eeb9578615764c3ad2b394850fc923bffbc02`）
- `src/multi-enemy-battle.js`（blob `49cded5fe88be525801b1d6174e9d3dde79505b4`）
- `index.html` 与 `package.json`。

## 发现：多敌人系统仍未进入浏览器操作链

源码证据显示：
1. `main.js` 导入的是 `dispatchCombatCommand`，没有导入 `resolveMultiEnemyEngineAttack` 或多敌人遭遇创建入口。
2. `main.js` 的 `combatAction()` 仍向旧分发器发送 `{ type: 'action', action }`；`techniqueAction()` 仍走旧武功分发。
3. `combat-command-dispatcher.js` 只接受旧版 `state.combat`，并只处理 `attack/guard/drink/flee` 与旧版 technique；没有多敌人命令分支。
4. `index.html` 的战斗面板只有旧版固定按钮，没有敌人列表、独立 HP 或目标选择控件。
5. 多敌人引擎网关当前只提供普通攻击路径；没有把防御、服药、逃跑、武功统一到多敌人遭遇的命令 API。

因此，已有多敌人规则、回合控制器、独立存档和普通攻击网关仍是可测试模块，**不能称为浏览器中已可玩的多敌人战斗**。

## 本轮验证状态

- 已完成源码静态核查及文件 blob SHA 记录。
- 未修改 `main.js`、HTML 或战斗分发器。
- 未运行本地 Node/Chromium。
- 本轮不宣称任何新测试通过。
- 已知 Actions #48228642015 的历史 job 结果：`html5-tests`、`browser-smoke`、`swf-inventory` success；`ffdec-java8-probe` skipped。该运行不是本轮新增提交的验证结果。

## SWF / FFDec 证据边界

`main/jin.swf` 的 Git blob SHA 已读取为
`7ac95c272a71c06a86dc7dc772c647a0d1410f60`。
GitHub Contents API 可读取其 base64 二进制内容，但本轮没有可执行 Java 8/FFDec 的本地 runner，也没有触发 Push 版 FFDec 工作流。不得将历史 FFDec 成功记录当成本轮执行。

剧情审计表仍记录已语义核实原作事件为 **0**。IF 6607 的条件栈来源、真假分支效果仍未知；不得据此创建原作事件映射。

## 下一批最小实现顺序

1. 先定义可信的原创遭遇配置（敌人 ID/名称/HP/攻击值不得由 UI 任意提交）。
2. 扩展统一 dispatcher：遭遇开始、目标攻击、防御、服药、逃跑、武功动作都由引擎验证并返回不可变状态。
3. 把遭遇状态与现有 checkpoint/save codec 组合，定义刷新恢复与旧存档兼容策略。
4. 在 `index.html` 增加多敌人目标列表及独立 HP 展示；`main.js` 只发送动作/目标 ID，不传伤害或敌人数值。
5. Chromium 端到端验证：开始遭遇、切换目标、行动、胜利/失败、保存、刷新恢复、旧版单敌人回归。

所有敌人、数值、地图与 UI 均继续使用原创 Q 版国风设计；不得复用 SWF 美术/音频/可识别素材。没有确认改编和商业发行权利前，不发布含第三方受保护剧情的商业成品。

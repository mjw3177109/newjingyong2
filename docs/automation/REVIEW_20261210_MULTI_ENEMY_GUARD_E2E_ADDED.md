# 2026-12-10 群战防御 Chromium 回归补齐

## 本轮实测基线

- main：`f960b9a7405faca04ca313606ab1b236d85ed4bf`
- 开发分支：`feat/multi-enemy-battle-core-v1`
- 比较结果：领先 main 1191、落后 0。
- PR #7：Open / Draft；当前 base 为 `fix/technique-settlement-state-gates-v1`，不是 main。本轮不擅自改动 PR base 或合并状态。
- 修复提交 `6e943593df7f526b21c67cd5da9159f1bdec5b1d) 的 Push Actions #48712601754 与 PR Actions #48712606746 均 completed/success；四项 jobs（Node、Chromium、SWF Inventory、FFDec Java 8）全部 success。

## 发现的问题

上一轮防御 UI 已有真实接线：`index.html#multi-enemy-guard`、`src/main.js#multiEnemyGuard` 调用正式 Gateway，写入群战会话并在持久化失败时回滚。但 CI 的两个群战 Chromium 脚本只覆盖攻击/战败，没有真实点击防御按钮。

## 最小实现

- 新增 `tests/browser_multi_enemy_guard.py`：按现有真实浏览器流程完成原创演示任务前置并进入群战；检查防御按钮可见、启用；真实点击后检查提示、玩家 HP 变化、遭遇状态推进；刷新后检查 HP 与遭遇完全恢复。
- 更新 `.github/workflows/validate.yml`：新增独立步骤 `Exercise real multi-enemy guard and refresh`，让 Push 与 PR 两种触发都运行此脚本。
- 生产游戏代码未修改；测试不注入生产测试钩子，不改变敌人伤害或 HP，不涉及原作数据。

## 本轮提交

- 测试脚本：`d990b2f9b12cf9e86918ba7d2f415c83bba4f216`
- CI 接线：`45f8025ad337ebe3d3c238a83f6430179cc2e67a`

## 验收状态

以上两笔提交刚刚推送，新的 Push / PR Actions 尚待完成。本文件不将此前 6e943 的全绿误记为本次新增 Guard E2E 已通过。下一步必须读取新运行的 browser-smoke Job，确认新增步骤本身成功；失败则按真实日志最小修复。

## 原作审计与权利边界

`docs/story-audit/README.md` 当前原作剧情语义事件为 0、可映射事件为 0。DoAction 2468、FrameLabel 243、DefineSprite 372 是结构统计，不是剧情恢复。IF 6607 的条件栈来源、真假分支效果仍未知。当前 FFDec Java 8 CI 成功只证明私有临时导出与脱敏结构审计步骤成功，不代表原作语义已核实。

所有新增内容仍是原创 HTML5 演示系统；继续使用原创 Q 版国风美术。未确认改编与商业发行权利前，不发布含第三方受保护剧情的商业成品。

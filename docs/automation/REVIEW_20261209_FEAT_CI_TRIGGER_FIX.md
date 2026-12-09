# 2026-12-09：feat 分支 CI / FFDec 触发修复

## 本轮基线与核验

- 默认分支：main，SHA `f960b9a7405faca04ca313606ab1b236d85ed4bf`。
- 开发分支：`feat/multi-enemy-battle-core-v1`。
- 本轮 compare：ahead 1153 / behind 0。
- PR #7：Open / Draft，base 仍为 `fix/technique-settlement-state-gates-v1`，head 为指定 feat 分支；未合并、未改 base。
- 仓库权限允许 push；本轮仅修改开发分支。

## 发现的真实 CI 缺陷

`.github/workflows/validate.yml` 的 push 分支过滤器仅包含 `main`、`feature/**`、`fix/**`，遗漏当前真实开发分支前缀 `feat/**`。

同一文件的 `ffdec-java8-probe` job 条件也只接受 `feature/` 与 `fix/`。因此：
- 当前 `feat/multi-enemy-battle-core-v1` 的 Push 不会触发该 workflow；
- 即使手动/其他方式触发，FFDec job 的 ref 条件也会跳过；
- PR 事件下的 FFDec job 同样因 head_ref 不匹配而 skipped。

这解释了此前长期没有该开发分支 Push FFDec 实际运行记录的原因。

## 最小修复

提交 `c58ed45b6406c958b935ae0736dcdb5b1eac8aa8`：

- push branches 加入 `feat/**`；
- FFDec push/workflow_dispatch ref 条件加入 `refs/heads/feat/`；
- FFDec 同仓库 PR head_ref 条件加入 `feat/`。

本次只修复 CI 触发范围，没有改 FFDec 导出命令、脚本内容处理或证据门禁。

## 修复前的最新可核验 CI

PR Actions [#48385789933](https://github.com/mjw3177109/newjingyong2/actions/runs/48385789933) 对先前 head `9d858fc02f698cae6b9cd5a688864757a0fecd80` 为 completed/success：
- `html5-tests` success；
- `browser-smoke` success，但仅覆盖原有 HTML5/NPC Canvas 与刷新，不是群战专用 E2E；
- `swf-inventory` success，执行了 IF 6607 结构、Push 类型、前驱、控制流和深度关联等 source-free 检查；
- `ffdec-java8-probe` skipped。

针对本次修复提交 `c58ed45` 查询 Push 与 PR workflow runs 时暂未返回运行记录。因此本次修复尚未获得 Actions 验收，不宣称 FFDec 已运行或通过。

## 原作证据边界

开发分支 `docs/story-audit/README.md` 仍记录：
- DoAction 2468、FrameLabel 243、DefineSprite 372：结构统计；
- IF 6607：结构证据存在；
- 已语义核实原作剧情事件：0；
- 可映射原作事件：0。

本轮没有执行 FFDec Java 8，也没有导出/核实原作剧情、地图、人物数值或战斗语义。结构索引不升级为剧情事实。下一次必须以本分支真实 Push run 中 `ffdec-java8-probe` completed/success、双次导出可复现性及脱敏证据工件为准。

## 下一步

1. 等待并核验提交 `c58ed45` 的 Push Actions，确认 FFDec job 实际启动。
2. 如 Push 仍无 run，检查 GitHub Actions 是否禁用了该分支触发或 workflow 权限，并使用 workflow_dispatch 作单次验证。
3. 增加专用 Chromium 群战 E2E：合法入口、两个独立目标 HP、玩家反击伤害、刷新恢复、胜负清理。
4. 对恢复写入失败等 LocalStorage 不可原子情形增加真实浏览器故障注入和明确用户提示。

继续只使用原创 Q 版国风人物、场景、道具与 UI。未经改编和商业发行权利确认，不发布含第三方受保护剧情的商业成品。

# 2026-12-28 FFDec Java 8 Push 重验触发说明

## 目的

本仓库 `.github/workflows/validate.yml` 的 `ffdec-java8-probe` job 有明确触发门禁：

- push / workflow_dispatch：仅当 ref 是 `refs/heads/feature/**`
- pull_request：仅当 head 分支名以 `feature/` 开头，且来自同一仓库

因此 `fix/multi-enemy-potion-ui-availability-20261227` 上的 PR #165 显示 FFDec job `skipped` 是工作流条件的预期结果；向 `fix/**` 或 `docs/**` 分支 push 也不会执行该 job。

## 本次重验

- 目标源提交：`62a91d7657a8d6484e5334bd55c7887dcd954a3b`（PR #165 当前审计记录对应提交）
- 本分支只增加本说明，不改游戏代码，不改变 main。
- 分支名采用 `feature/` 前缀，push 事件应满足 FFDec job 条件。
- 必须以本分支 push 后实际 Actions run 和 `ffdec-java8-probe` job 的 completed/success 为成功证据；仅有 workflow run 或 SWF Inventory success 不算 FFDec 成功。

## 安全边界

FFDec 脚本导出只允许在 runner 临时目录中执行，退出后删除；公开产物仅保留脱敏脚本索引、哈希和结构诊断。不得提交反编译源代码、原作对白、美术或音频。

本次 Push 只验证 Java 8 + FFDec 工具链，不会把 IF 6607 的静态结构升级为剧情语义。原作已语义核实事件数仍保持 0，直到条件栈来源、真假分支可观察副作用和独立复核全部成立。

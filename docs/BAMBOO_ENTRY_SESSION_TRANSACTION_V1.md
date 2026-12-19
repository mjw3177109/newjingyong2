# Bamboo Entry + Session 双键事务 V1

此模块为原创 HTML5 演示区的两个恢复键提供补偿式提交。浏览器 Web Storage 不提供跨键原子事务，因此不能称为真正 ACID 原子提交。

## 契约

- 两个键必须先完成快照读取；任一读取异常时不写入。
- 先写 Entry，再写 Session；每次写入后精确读回。
- 任一步失败，都按逆序尝试恢复两个键，并分别精确验证。
- saved：两个新值均验证成功。
- rolled_back：失败后两个旧值均恢复且验证成功。
- rollback_failed：至少一个旧值无法恢复或验证；调用方必须阻断继续游玩并保留诊断。
- snapshot_unavailable / invalid_payload：未开始写入。

## 边界

该模块目前是独立、可测试的事务原语，尚未接入 src/main.js 的进入竹径调用路径。不得据此宣称用户流程已获得双键事务保护。下一步必须将 persistBambooEntry() 与 Session 保存入口替换为此模块，并增加真实 Chromium 故障注入：第二键写入失败、Entry 回滚失败、刷新后 fail-closed。

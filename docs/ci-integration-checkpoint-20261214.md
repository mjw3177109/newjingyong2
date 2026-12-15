# 2026-12-14/15 集成基线与 CI 复核

## 核验时间
2026-12-14（America/Los_Angeles）；GitHub API 返回的更新时间为 2026-12-15 UTC。

## 分支与 PR
- `main`: `f960b9a7405faca04ca313606ab1b236d85ed4bf`，未修改。
- PR #31：Open / Draft；base `feat/world-session-legacy-bootstrap-v1`，head `feat/world-session-bootstrap-registry-gate-v1`；head SHA `419bb5dc7f0a2f2f15bd9ce6ef85c8e8c341255a`。
- PR #32：Open / Draft；head SHA `044e7d83dd782d9822d89e5a6ad2c0e88aa14034`。
- PR #24：Open / Draft；head SHA `b08149eefe5f77e973e5914dce6fca31a79f5917`。
- 本轮没有合并 PR，也没有向 main 写入。

## 按明确 ref 读取的代码证据
PR #31 head `feat/world-session-bootstrap-registry-gate-v1`：
- `src/region-world-session-bootstrap.js` 存在，blob `b62c8ed407140e68e88c82e0200b6ba77c4982d3`。
- `src/legacy-canvas-world-projection.js` 存在，blob `be255a73842d8f2c0c98692f1dde880407d447a5`。
- `src/world-save-bundle.js` 存在，blob `1580806ceb8b4c66061cbd45393f21350d887f11`。
- 同一 head 的 `src/main.js` 仍自行维护 `state`、`bambooSession`、`multiEnemyEncounter`、`eventHistory`、`techniqueProgression`，并分别恢复/保存；没有导入上述 Projection / Bundle / Bootstrap。因此模块在分支中共存，不等于 Canvas 主循环已接管。
- 曾尝试按猜测路径读取 `src/demo-world-registry.js`，该路径在该 ref 返回 404；不据此断言仓库没有 Registry 工厂，只记录该路径未经证实。

## Actions
针对 PR #31 head SHA `419bb5dc7f0a2f2f15bd9ce6ef85c8e8c341255a`：
- Push run [49445820777](https://github.com/mjw3177109/newjingyong2/actions/runs/49445820777)：completed / success。
- Pull Request run [49445826139](https://github.com/mjw3177109/newjingyong2/actions/runs/49445826139)：completed / success。

针对 PR #24 head SHA `b08149eefe5f77e973e5914dce6fca31a79f5917`：
- Push run [49454178833](https://github.com/mjw3177109/newjingyong2/actions/runs/49454178833)：completed / success。
- Pull Request run [49454186550](https://github.com/mjw3177109/newjingyong2/actions/runs/49454186550)：completed / success。

本记录只确认 Actions 工作流整体成功；未将历史 CI 结果外推为未运行分支的测试结果。

## 原始 SWF / FFDec
- `main/jin.swf` 的 Git blob SHA：`7ac95c272a71c06a86dc7dc772c647a0d1410f60`；Contents API 返回二进制响应，不能当作可读文本审计。
- `main/FFDec/ffdec.jar` 的 blob SHA：`1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`。
- 本轮没有在当前工具会话内启动 Java 8/FFDec 对 SWF 重新导出；只确认仓库文件身份，并复核前述 CI 对 FFDec Java 8 探针的成功记录。
- 剧情审计表仍为 0 条已语义核实的原作事件。DoAction 2468、FrameLabel 243、DefineSprite 372 是结构统计，不是剧情/地图/战斗语义证据。IF 6607 的条件栈与真假路径副作用仍为 unknown。

## 下一步门禁
1. 在同一集成 head 上实现只读 Shadow Projection，逐字段比较，不改旧内存对象、不写旧 Storage。
2. 先为竹径双 checkpoint 与群战双部分存档建立完整映射及失败回滚测试。
3. 只有 Node 与 Chromium 故障注入证明旧键不变、读回一致后，才允许逐入口切换 Canvas 权威状态。
4. 原作事件仍须有 FFDec 脚本定位、完整条件栈、变量读写、真假分支效果及独立复核；否则不映射到 HTML5 原作事件。

# IF 6607 静态操作数与主时间轴关联证据（2026-12-22）

## 范围与结论

本记录只保存 GitHub Actions 对仓库原始 `jin.swf` 生成的脱敏静态证据。它不包含 FFDec 反编译源码、字符串常量、对白、美术或音频，也不把结构线索解释为剧情。

**本记录没有核实任何原作剧情事件。** `verified_story_events=0`，`ready_for_html5_mapping=0`。条件栈来源、变量名/目标、赋值值、真假分支效果和运行时可达性仍未知。

## 来源锚点

- 仓库：`mjw3177109/newjingyong2`
- 原始文件：`jin.swf`
- SWF SHA-256：`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`
- Actions Push Run：[#51147105387](https://github.com/mjw3177109/newjingyong2/actions/runs/51147105387)
- 对应提交：`cd71fa2dcb96da000c8c3a73d54c093e42ab3675`
- FFDec Java 8 探针：该 Run 的 `ffdec-java8-probe` Job，completed/success。
- 以下摘要来自实际下载、解压并解析的 JSON 工件。

## IF 6607 静态证据

工件：`if6607-push-type-evidence`，Artifact ID `17585770953`。

- ZIP 内文件：`if6607_push_types.json`
- 解压后 JSON SHA-256：`f045a84f8cbc87b023896a3eed4eaf0c7b8f37cc5e92f8ae0bbeda4852858c6f`
- Schema：`avm1-push-types-v1`
- Scope：`static-only`
- 偏移 6612 的 Push 类型码序列：`[8, 7]`，共 2 个值；未导出字面值。
- 偏移 6623 的 Push 类型码序列：`[8]`，共 1 个值；未导出字面值。
- SetVariable 偏移：6622；该 opcode 已确认。
- 证据记录显示偏移 6612 的 Push 结束于该 SetVariable。
- `set_variable_target=unknown`、`set_variable_value=unknown`、`condition_stack_origin=unknown`。
- `verified_story_events=0`。

这些类型码和指令边界只证明存在静态 Push/SetVariable 结构。由于值、变量目标和完整栈来源均未提供，不得推断变量含义、地图、NPC、任务或战斗效果。

## 主时间轴结构关联

工件：`swf-main-timeline-evidence`，Artifact ID `17586145146`。

- ZIP 内文件：`swf_main_timeline_evidence.json`
- 解压后 JSON SHA-256：`4a3e7f8db58a38cd6c89e16913b16751ef772c16337b359c600177a3c5e11b42`
- Schema：`swf-main-timeline-evidence-v1`
- 声明帧数：10,851；观察到的 ShowFrame tag 数：10,851；匹配标志为 true。
- 主时间轴 Action tag：2,468。
- 主时间轴 FrameLabel：243。
- 带有结构证据的帧记录：2,396。
- 工件解释明确限定为结构 tag 位置，不证明剧情事件、地图、NPC 或战斗语义。

工件：`swf-root-action-depth-correlation`，Artifact ID `17586100303`。

- ZIP 内文件：`swf_root_action_depth_correlation.json`
- 解压后 JSON SHA-256：`727b448c27cc3975bee03a59eb0e9b033c747d1deff7d4e23a9d9b8039c5b571`
- 根时间轴 ShowFrame：10,851。
- 有 Action 或 Label 的帧：2,396。
- 有 sprite transition 的帧：2,690。
- 同时具有 Action/Label 与 sprite transition 的帧：1,930。
- Action 与 transition 同帧：1,913；Label 与 transition 同帧：148。
- `verified_story_events=0`。

同帧共现不是因果关系，不得把它解释为脚本触发、场景切换、地图事件或战斗事件。

## 根帧 55 / DoAction 9 的候选聚类

工件：`swf-root-if-structural-clusters`，Artifact ID `17586145105`。

- ZIP 内文件：`swf_root_if_structural_clusters.json`
- 解压后 JSON SHA-256：`fd9eae844d5fd643c56cc13904eac4979d6ddaf04397179bf99c400429c24018`
- 根帧 55 / DoAction ordinal 9：13 个 IF 结构候选。
- 其中一个重复偏移步长组包含 11 个候选，步长为 33。
- 工件明确警告：相同 Action、偏移步长和有限 opcode hint profile 只是导航提示，不证明共享谓词、剧情事件、运行时效果、地图或权利。
- `verified_story_events=0`，`ready_for_html5_mapping=0`。

## 当前事件对照状态

| source_event_id | 原始触发条件 | 原始效果 | HTML5 对应 | 状态 |
|---|---|---|---|---|
| 暂无 | 未核实 | 未核实 | 不可映射 | unverified |

## 下一步证据门禁

只有在有权利的隔离环境中完成以下工作，才可将候选升级为已核实事件：

1. 以 SWF 与 Action 哈希为锚点，确认 FFDec/Java 8 导出批次和动作偏移一致。
2. 追溯 IF 前完整栈来源、Push 操作数语义和被读取的变量。
3. 确认 SetVariable 的目标和值，不公开原始脚本或受保护字符串。
4. 分别证明 IF 两条路径的运行时可达性和可观测状态效果。
5. 双次导出复核并由独立审阅者确认。
6. 在取得相应改编及发行授权后，才评估是否建立 HTML5 对应映射。

在此之前，原作剧情事件数保持 0；本文件不改变游戏运行时代码，不构成原作剧情复刻或商业发布许可。

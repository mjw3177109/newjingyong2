# World Session / Canvas Integration Audit — 2026-12-23

## Scope

This is a source-grounded integration checkpoint. It does not claim that the whole RPG is integrated, that original-game parity is achieved, or that any original story event has been semantically verified.

## Repository snapshot

- Repository: `mjw3177109/newjingyong2`
- Default branch: `main`
- Main HEAD observed this run: `f960b9a7405faca04ca313606ab1b236d85ed4bf`
- Main still has no `package.json`; the runnable HTML5 foundation is on `feature/html5-qstyle-foundation`.
- Branch search returned 100 entries on page one and 11 on page two (111 existing branches before this audit branch was added).
- Open PRs include #109, #108, #107, #106 and the earlier World Session / pickup integration series. No PR was merged and main was not modified.

## Latest verified CI: retreat checkpoint

PR #109 head `f130e61f9ab426b8867f8edd7213afa488598ea7`.

- Push run [#51451980809](https://github.com/mjw3177109/newjingyong2/actions/runs/51451980809): html5-tests, browser-smoke, swf-inventory and ffdec-java8-probe all completed successfully.
- Pull-request run [#51451990746](https://github.com/mjw3177109/newjingyong2/actions/runs/51451990746): the same four jobs all completed successfully.
- Chromium actually executed retreat write-failure rollback, silent-write-drop rollback, terminal checkpoint persistence/reload, learned techniques, area techniques, and import-over-terminal-checkpoint.
- FFDec Java 8 actually ran the private ephemeral CLI export against the repository's original SWF; the SWF Inventory job also completed its structural probes.

PR #109 remains Draft and open. Its test-only change does not establish original-game story semantics.

## Pickup integration chain: compare and verify before cutover

The following branch comparisons were made against their exact stated parents:

| Step | Parent → child | Delta | Meaning |
|---|---|---:|---|
| Legacy bridge | `fix/bamboo-manual-save-browser-reload-v1` → `feat/legacy-canvas-village-pickup-bridge-v1` | 13 commits | Read-only adapter from legacy Canvas state to shadow World Session |
| Canvas pickup | bridge → `feat/canvas-village-pickup-persistence-v1` | 12 commits | Player-facing Canvas pickup plus checkpoint persistence and reload E2E |
| Storage failure E2E | Canvas pickup → `feat/canvas-pickup-storage-failure-e2e-v1` | 2 commits | Inject storage write failure and retry |
| Existing checkpoint rollback | failure E2E → `test/canvas-pickup-existing-checkpoint-rollback-v1` | 1 commit | Preserve exact pre-existing checkpoint on failure |

The pickup transition itself is pure and immutable; the Canvas integration is a separate layer. The PR #93 branch includes the visible interaction and persistence journey. PR #94 adds storage-failure browser coverage. PR #95 attempted to preserve an existing checkpoint, but its initial test injection kept failing during compensation too.

### Failure found and correction verified

The PR #95 head `8dcc0371643ee9e0e0d689649df4227c5b5d161d` failed both its Push and PR browser jobs:

- [Push run #51147079523](https://github.com/mjw3177109/newjingyong2/actions/runs/51147079523)
- [PR run #51136150536](https://github.com/mjw3177109/newjingyong2/actions/runs/51136150536)

The actual Chromium log showed the test expected a normal rollback notice but got the quarantine notice:
`采集存档回滚失败，游戏操作已锁定；请勿刷新或覆盖存档`.

Root cause: the injected `setItem` failure remained enabled during the compensating write, so the test accidentally forced rollback to fail as well.

PR #96 corrects the fixture to fail only the attempted pickup write, then permits the compensation write to restore the exact previous bytes. Its head is `cd71fa2dcb96da000c8c3a73d54c093e42ab3675`; both associated runs completed successfully:

- [Push run #51147105387](https://github.com/mjw3177109/newjingyong2/actions/runs/51147105387)
- [PR run #51147121265](https://github.com/mjw3177109/newjingyong2/actions/runs/51147121265)

This is an important test-fixture correction, not evidence that the entire World Session has replaced the legacy runtime.

## Cutover constraints derived from inspected diffs

1. Keep `src/main.js` on the guarded manual-save / bamboo-recovery baseline until each feature is ported and proven; do not replace it with a parallel World Session bootstrap.
2. Treat World Session pure transitions, legacy shadow projection, Canvas wiring, and Storage persistence as separate acceptance layers.
3. Preserve the existing `jianghu-q-save-v1` checkpoint and bamboo entry/session pair while the shadow model is being integrated.
4. A pickup success must update inventory and the region pickup flag together; repeated pickup must be idempotent.
5. A failed checkpoint write must leave both the live Canvas state and the exact prior checkpoint unchanged. If compensation cannot be verified, keep the runtime quarantined rather than claiming rollback.
6. Do not cut over NPC, pickup, combat, equipment, or travel as one bulk merge. Use one vertical slice and one exact base at a time.
7. Before merging any stacked PR, rebase/retarget only after its parent is accepted and rerun all four CI jobs on the resulting head.

## Recommended next vertical slice

The smallest useful next slice is **World Session pickup read projection after reload**, not another new feature:

- Start from the tested legacy manual-save baseline.
- Read the persisted legacy checkpoint and reconstruct the shadow World Session using the same trusted registry.
- Verify the projected region pickup flag and legacy inventory agree.
- Reject disagreement rather than choosing one side silently.
- Keep the legacy checkpoint authoritative until an explicit cutover gate passes.
- Add Chromium coverage for save → full reload → projection → duplicate pickup rejection, including a deliberately inconsistent checkpoint fixture.

This closes the remaining boundary between a persisted legacy pickup and a reconstructed shadow World Session without prematurely changing authority.

## Original SWF evidence boundary

The story audit ledger on `feature/html5-qstyle-foundation` still has an empty original-event table. It records:

- DoAction: 2,468
- FrameLabel: 243
- DefineSprite: 372
- IF 6607: root timeline frame 55 / DoAction ordinal 9; fall-through 6612; branch target 6623; relative displacement 11.

The latest structural audit and FFDec probe do not establish condition-stack origin, variable names/values, runtime reachability, or true/false branch effects. The audit ledger explicitly records **0 semantically verified original story events and 0 HTML5 mappings**. All village/NPC/pickup/combat examples in the feature branches are original demo content and must not be counted as original-game evidence.

No original SWF art, audio, dialogue, or extracted assets are added by this audit. Commercial publication of protected story content remains blocked until adaptation and distribution rights are documented.


## 2026-12-24 01:22 UTC refresh — repository and cutover delta

- Repository metadata still reports default branch `main`, public visibility, and admin/push permission. The branch search returned 100 entries on page one and 12 on page two: **112 branches** including `main` and this audit branch.
- The open-PR query shows #110 (this audit), #109–#102 and the pickup chain still open and Draft; no merge was performed. Main HEAD remains `f960b9a7405faca04ca313606ab1b236d85ed4bf`.
- PR #110 head commit `bdf784ef2bc673be6462612d74c6c4c7bb5e5c7d` has PR workflow run [#51472693629](https://github.com/mjw3177109/newjingyong2/actions/runs/51472693629): `html5-tests`, `browser-smoke`, and `swf-inventory` succeeded; `ffdec-java8-probe` was **skipped** by the PR-trigger policy. This documentation-only PR run is not evidence of a fresh FFDec execution. The push-trigger query for this docs commit returned no run.
- A fresh compare of `fix/bamboo-manual-save-browser-reload-v1` → `feat/canvas-village-pickup-persistence-v1` reports 25 commits ahead, 0 behind. The file delta includes modifications to `src/main.js`, `src/region-world-session.js`, and `src/region-world.js`, plus the Canvas pickup bridge/persistence modules and browser tests. This is a larger integrated delta than the 12-commit bridge→pickup child comparison above; these comparisons have different endpoints and must not be conflated.
- The compare confirms why a blind merge is unsafe: the pickup branch changes the live Canvas entry point as well as the shadow-session modules. Before any cutover, review those exact diffs against the current guarded manual-save baseline and run the full browser journey on the final stacked head.
- The main branch still does not contain the HTML5 foundation entry point; the exact compare `main` → `feature/html5-qstyle-foundation` is 952 commits ahead, 0 behind. Do not interpret that as 952 accepted RPG feature commits: it is a development foundation branch and remains unmerged.


## 2026-12-24 06:21 UTC refresh — PR #111 full validation

- Repository metadata confirms default branch `main`, public repository, and current admin/push permission. Branch search returned 100 entries on page one and 13 on page two: **113 branches** including `main`. Main remains `f960b9a7405faca04ca313606ab1b236d85ed4bf`; no main write or merge was performed.
- PR #111 remains open / Draft / unmerged; base is `feat/canvas-village-pickup-persistence-v1`, head is `fix/legacy-pickup-shadow-state-conflict-v1`, head SHA `02db38a21aa2f32462a225bafd6c8c9e1c5e66d4`, 8 commits, 2 files, +91/-1. It is a stacked change and must not be retargeted to main or merged independently of its parent chain.
- Push run [#51517413909](https://github.com/mjw3177109/newjingyong2/actions/runs/51517413909) and PR run [#51517419149](https://github.com/mjw3177109/newjingyong2/actions/runs/51517419149) both completed with all four jobs successful: `html5-tests`, `browser-smoke`, `swf-inventory`, and `ffdec-java8-probe`. Job-step inspection confirms Chromium executed real NPC Canvas clicks/refresh, herb pickup/persistence/reload, multi-enemy target/defeat/guard/potion/retreat/technique/area-technique reload scenarios; FFDec Java 8 executed the private ephemeral CLI export against the original SWF; SWF Inventory ran source-free IF 6607 boundary/Push/predecessor checks and related root timeline/depth/control-flow indexes.
- PR #111's diff calls the engine's exported `SAVE_VERSION` and `parseSave()` to validate the canonical save fields before projecting. The engine parser currently accepts/migrates V1 and V2 save envelopes to the current schema; the bridge itself requires the live Canvas runtime state to carry the current `SAVE_VERSION`. This is a runtime-boundary constraint, not a claim that old imported saves are unsupported: imported saves must first pass through the engine's migration path.
- The source-backed story ledger still has no original event row. The SWF structure report records CWS / SWF 8, 12 FPS, 10,851 root frames, 43,587 tags, 2,468 DoAction, 243 FrameLabel, 372 DefineSprite, 443 DefineButton2 and 43 DefineSound. These are structural counts only. IF 6607 remains frame 55 / root DoAction 9, fall-through 6612, branch target 6623, relative displacement 11; condition-stack origin and both path effects remain unknown. **Verified original story events: 0; HTML5 original-event mappings: 0.**
- Next technical gate remains a persisted legacy checkpoint → reload → trusted shadow projection → duplicate pickup rejection browser test, including an inconsistent sidecar fixture. Keep the legacy manual-save runtime authoritative until that vertical slice and the broader NPC/combat/equipment/travel state contracts pass independently.
- This audit update changes documentation only; it does not modify `main`, merge any PR, expose FFDec source/dialogue/media, or establish adaptation/distribution rights.


## 2026-12-24 06:23 UTC refresh — documentation PR CI trigger boundary

- The audit branch head `7180894a4bf73bb805bcd748d9f1fea66f07f247` triggered PR run [#51525995225](https://github.com/mjw3177109/newjingyong2/actions/runs/51525995225): `html5-tests`, `browser-smoke`, and `swf-inventory` completed successfully; `ffdec-java8-probe` was **skipped**. Job inspection confirms the skipped conclusion; it is not a fresh Java 8 / FFDec execution and must not be counted as four-of-four.
- The same run's three executed jobs succeeded. This is a documentation-only change on `docs/world-session-cutover-audit-20261223`; it does not change runtime behavior.
- The current repository snapshot still reports 113 branches (100 on page one, 13 on page two), main HEAD `f960b9a7405faca04ca313606ab1b236d85ed4bf`, and PR #111 open / Draft / unmerged. PR #111's separate code-head Push run [#51517413909](https://github.com/mjw3177109/newjingyong2/actions/runs/51517413909) and PR run [#51517419149](https://github.com/mjw3177109/newjingyong2/actions/runs/51517419149) remain four-of-four success, including actual FFDec Java 8 execution.
- Do not generalize FFDec success from PR #111 to this documentation PR. The workflow's branch/trigger policy can skip the FFDec probe on docs-only PR runs.



## 2026-12-24 08:23 UTC refresh — current run and branch-chain verification

- Fresh repository lookup confirms public repository `mjw3177109/newjingyong2`, default branch `main`, and owner push/admin permission. Branch search returned 100 entries on page one and 13 on page two: **113 branches including main**. Main HEAD remains `f960b9a7405faca04ca313606ab1b236d85ed4bf`. The exact compare `main` → `feature/html5-qstyle-foundation` remains 952 commits ahead / 0 behind; this is an unmerged development foundation, not 952 accepted game features.
- Current open PR search confirms #110 and #111 are still open / Draft, along with #109, #108 and the stacked feature chain. No PR was merged and main was not modified.
- PR #111's exact parent comparison `feat/canvas-village-pickup-persistence-v1` → `fix/legacy-pickup-shadow-state-conflict-v1` is 8 commits ahead / 0 behind and changes only `src/legacy-village-pickup-command.js` (+32/-1) and `tests/legacy-village-pickup-command.test.mjs` (+59). Its Push run [#51517413909](https://github.com/mjw3177109/newjingyong2/actions/runs/51517413909) and PR run [#51517419149](https://github.com/mjw3177109/newjingyong2/actions/runs/51517419149) are both completed/success with all four jobs successful. Job-step inspection confirms real Chromium NPC clicks/refresh, Canvas herb pickup/persistence/reload, multi-enemy combat/defeat/guard/potion/retreat/technique/area-technique reload tests, and a private ephemeral Java 8 + FFDec CLI export against the original SWF.
- Latest documentation PR run [#51535883157](https://github.com/mjw3177109/newjingyong2/actions/runs/51535883157) is completed/success for the three executed jobs: `html5-tests`, `browser-smoke`, and `swf-inventory`. Job inspection shows the browser job exercised the actual HTML5 game plus NPC Canvas clicks and refresh; the SWF job executed source-free inventory, IF 6607 boundary/Push/predecessor checks, root timeline/depth/control-flow indexing, opcode-window and review-queue consistency checks. **`ffdec-java8-probe` was skipped** on this docs-branch run; do not call this run four-of-four or a fresh FFDec execution. The separate PR #111 runs above are the fresh FFDec success evidence.
- The SWF source report and story ledger were reread from `feature/html5-qstyle-foundation`. The source fingerprint remains `d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`; the report records CWS / SWF 8, 12 FPS, 10,851 root frames, 43,587 tags, 2,468 DoAction, 243 FrameLabel, 372 DefineSprite, 443 DefineButton2 and 43 DefineSound. These are structural facts only. The story ledger still has no verified original-event row: **verified original story events = 0; HTML5 original-event mappings = 0**.
- IF 6607 remains a structural-only candidate: root timeline frame 55 / DoAction ordinal 9 / offset 6607 / fall-through 6612 / branch target 6623 / displacement 11. Condition-stack origin, operand meaning, variable identity/value, runtime reachability, and both branch effects remain unknown. The opcode windows and FFDec export success do not establish original map, quest, dialogue, item, combat, or story semantics.
- Next implementation gate remains legacy checkpoint reload → trusted World Session shadow projection → consistency verification → duplicate pickup rejection in Chromium, including an intentionally inconsistent sidecar/checkpoint fixture. Keep the legacy manual-save runtime authoritative until this vertical slice is independently proven; do not bulk-cut over NPC, combat, equipment, and travel.
- This update is documentation/evidence only. It does not alter runtime code, main, SWF assets, dialogue, audio, or extracted media; it does not establish adaptation or distribution rights.

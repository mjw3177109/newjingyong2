# 2026-12-29 HTML5 reset persistence regression

## Finding

The first playable Canvas slice reset its in-memory state but left the browser's `jianghu-demo-v1` localStorage checkpoint untouched. A reload could therefore restore the old progress after the player had selected “重新开始”.

## Minimal fix

- The reset action now removes the persisted demo checkpoint before reinitializing the in-memory state.
- The UI reports whether the saved checkpoint was cleared. If browser storage rejects removal, the game still resets in memory but explicitly warns that the saved checkpoint may return.
- Chromium smoke coverage now saves progress, changes state, loads the saved state, resets, asserts the storage key is absent, reloads the page, and checks that the original welcome state appears rather than resurrecting the old save.

## Validation

- Previous exact head `f1a16f7eaf91280aaa13fbaa094dce7eb0d51dca`:
  - Push run [52510665730](https://github.com/mjw3177109/newjingyong2/actions/runs/52510665730): success; Chromium job completed.
  - Pull request Node run [52510675957](https://github.com/mjw3177109/newjingyong2/actions/runs/52510675957): success.
  - Pull request Chromium run [52510676006](https://github.com/mjw3177109/newjingyong2/actions/runs/52510676006): success; Chromium install and browser smoke completed.
- New reset-fix head: `6465e7ec6dfe019e5c520fe8291b33d48f94c7b5`. At report creation, no Push or Pull Request workflow run had yet been returned for this exact head. The new reset regression must not be called CI-verified until Actions for this head finish successfully.

## Scope and source boundary

This change concerns only the original HTML5 demo's browser persistence. It does not claim original-game save compatibility, original story/event verification, or integration with the separate inventory/World Checkpoint branches.

The current evidence ledger records 0 semantically verified original story events; IF 6607 remains unverified. The demo's characters, map, dialogue, quest, item data and numerical values are original prototype content, not recovered `jin.swf` content. No SWF artwork, audio, script text or recognizable assets are introduced. No commercial release containing third-party protected story content is authorized by this change.

## Next steps

1. Wait for Push and Pull Request Actions on the exact updated PR head.
2. If both succeed, retain this reset fix as a verified slice-level regression repair.
3. Continue the checkpoint/inventory/combat integration as a separate, contract-first change; do not merge unrelated historical branches wholesale.
4. Keep FFDec/Java 8 semantic extraction as a separate evidence task. This round did not rerun FFDec.

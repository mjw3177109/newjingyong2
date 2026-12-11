# Browser multi-enemy integration checkpoint — 2026-12-09

## Repository state
- Default branch: `main`, SHA `f960b9a7405faca04ca313606ab1b236d85ed4bf`.
- Development branch: `feat/multi-enemy-battle-core-v1`, head `201f857e98ef779f088fc76ab0829e508208f4cc`.
- Compare `main...feat/multi-enemy-battle-core-v1`: ahead 1130, behind 0.
- PR #7 remains Open / Draft, base `fix/technique-settlement-state-gates-v1`, base SHA `f71bcd22da2c5a162e50538edb676ea2d61ed490`. This is a stacked PR; base was not changed and nothing was merged.

## Verified source inspection
The current development-branch `src/main.js` imports `dispatchCombatCommand`, but does not import or call:
- `createMultiEnemyEncounterForState`
- `resolveMultiEnemyEngineAttack`
- a multi-enemy encounter save/restore adapter.

The browser still persists `state`, `eventHistory`, and `techniqueProgression` through the existing demo-progress checkpoint. The bamboo region uses a separate session key and explicitly blocks manual save while in that region. No multi-enemy session key or recovery path is present in the inspected `main.js`.

The dispatcher currently accepts a caller-supplied `encounter` object in the `multi-enemy-attack` command and validates it through the gateway. The engine factory exists, but the UI does not call it. Therefore engine-owned encounter creation is available as a module API, **not yet part of the browser play loop**.

The gateway currently:
- validates the legacy game snapshot using `parseSave`;
- requires an approved roster encounter;
- requires the player to be adjacent to the quest-dependent trial gate;
- resolves a normal attack and the enemy phase through the standalone controller;
- creates a separate multi-enemy save envelope in its return value.

However, the resulting encounter/save is not committed into the browser's ordinary checkpoint lifecycle by `main.js`. There is also no browser target-click surface for the new encounter.

## Latest CI evidence
PR Actions run [48280363825](https://github.com/mjw3177109/newjingyong2/actions/runs/48280363825) completed successfully for head `201f857e98ef779f088fc76ab0829e508208f4cc`:
- `html5-tests`: success
- `browser-smoke`: success (existing HTML5 demo, NPC Canvas click and refresh)
- `swf-inventory`: success
- `ffdec-java8-probe`: skipped on pull_request event; this is not an FFDec pass.
No Push run was returned for this exact head. The browser smoke does not prove multi-enemy browser play because `main.js` has no multi-enemy UI wiring.

## SWF/story evidence boundary
The source-free story audit table remains explicit that there are no semantically verified original story events. Structural counts and IF 6607 candidate offsets are not event semantics. This checkpoint adds no source-game story, map, battle-stat or event mapping. The binary `jin.swf` cannot be fetched through the text-only GitHub fetch endpoint; no new local Java 8 / FFDec export was performed in this run.

## Next implementation batch (code, not another isolated rules module)
1. Add a browser-owned multi-enemy session state with a strict codec and explicit key/version; do not widen legacy `state.combat`.
2. On the trial interaction, call `createMultiEnemyEncounterForState(state)`; never accept enemy roster data from DOM/UI.
3. Route target clicks as target-ID-only commands; make the engine derive damage and commit the returned encounter/player HP.
4. Save and restore the encounter atomically with the matching game checkpoint; reject orphan/mismatched pairs.
5. Add Chromium E2E covering entry, target selection, attack, enemy response, victory/defeat, refresh and restore. Keep the existing single-enemy route unchanged.

## Rights and originality
All demo enemy names and stats remain original fixtures, not recovered source-game values. Keep new characters, environments, props, UI and audio original. Do not publish a commercial build containing third-party protected story material until adaptation and distribution rights are verified.

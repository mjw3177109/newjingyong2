# Canvas / World Session Cutover Audit — 2026-12-20

## Scope and evidence boundary

This is a source-based integration audit for the original HTML5 demo runtime. It does not claim that the original SWF story, map data, combat values, or event conditions have been recovered. No SWF source, decompiled ActionScript, dialogue, artwork, audio, or identifying assets are included here.

Inspected source refs:
- `feature/html5-qstyle-foundation`: `src/main.js` (blob `46b12219080fb15398791d0d5cc969f297c8072b`), `src/bamboo-session-storage.js` (blob `88456be3b52a45a4f07e4d5d2ec6b664ad02eae1`).
- `feat/world-session-runtime-controller-v1`: `src/region-world-session-runtime.js` (blob `47ff425327aaebaab64441decdd9ccf5a1b154c2`), `src/region-world-session.js` (blob `44d5303ec9fcb7711c76e1e4082272a8fc4a1fa8`).
- `feat/world-session-runtime-storage-v1`: `src/region-world-session-storage.js` (blob `d662d09f03fb18e069af62b550287f8d4cb4b60f`).
- `feature/html5-qstyle-foundation`: `docs/story-audit/README.md` (blob `c1b1c5d0c354d6282cf36fc9fc1811ada49bb39c`).

## Verified current integration gap

1. Canvas startup imports and uses the legacy bamboo session helpers: `loadBambooSession`, `saveBambooSession`, and `clearBambooSession`. It initializes a separate `bambooSession` variable and a separate `state` / `eventHistory` pair.
2. The legacy region entry checkpoint uses a distinct key, `newjingyong2:bamboo-entry:v1`, while the ordinary demo checkpoint uses `jianghu-q-save-v1`. The region position/session and village checkpoint therefore have separate persistence lifecycles.
3. The Canvas `save()` path explicitly refuses manual saving while `bambooSession` is active and asks the player to return to the village first.
4. The World Session runtime is a separate module. Its public controller exposes `snapshot()` and `commit(candidate)`; commit validates, writes, reads back, and only then advances the in-memory authoritative snapshot.
5. The World Session envelope models `activeRegionId`, player, position, inventory, flags, and per-region NPC/pickup state. Its constructor rejects combat/dialogue states. This is a constrained V1 model, not yet a complete replacement for the existing Canvas engine state.
6. The inspected Canvas entry module does not import or instantiate `createWorldSessionRuntime`. Therefore the World Session runtime is not yet the Canvas application's authoritative state source.

## Cutover hazards to avoid

- Do not initialize a new World Session beside `bambooSession` and allow both to mutate player or region state.
- Do not silently discard either the V2 village checkpoint or the bamboo region checkpoint during migration.
- Do not treat a failed write/readback as a committed region transition.
- Do not serialize combat/dialogue into the current World Session V1 envelope; its validator explicitly rejects those states.
- Do not claim cross-region inventory, quest, NPC, or pickup persistence until a browser test proves it across a real round trip and reload.

## Minimal migration sequence

### Gate 0 — contract and data mapping
- Define a pure mapper from the validated legacy village checkpoint + bamboo session into a World Session candidate.
- Explicitly map player position, inventory, quest/event flags, and per-region NPC/pickup state.
- Reject incomplete or contradictory legacy pairs; never overwrite a present invalid checkpoint.
- Add fixture tests for valid pair, missing entry snapshot, invalid bamboo session, unknown region, and mismatched player/position.

### Gate 1 — dual-read, single-write shadow
- Keep the legacy runtime authoritative.
- Construct a World Session candidate in memory only; compare its normalized projection to the legacy runtime after each supported command.
- Do not persist the shadow state and do not let it drive rendering or input.
- Add parity tests for village move, region entry, region move, NPC interaction, and region exit.

### Gate 2 — transactional persistence
- Enable one World Session storage key only after Gate 1 parity is stable.
- Write/readback verify the candidate before publishing it as current.
- Preserve legacy checkpoints until successful migration is independently verified.
- Add failure injection for set, get, remove, quota, and silent-drop behavior.

### Gate 3 — single-authority Canvas cutover
- Route rendering, keyboard/pointer input, interactions, region travel, and save/load through one session controller.
- Remove legacy mutable `bambooSession` only after all consumers have migrated.
- Add browser tests: village → bamboo region → village, reload in both regions, save/load, blocked storage, and no duplicate/missing NPC or pickup state.

### Gate 4 — gameplay expansion
- Extend the session schema deliberately for combat and dialogue rather than bypassing current validators.
- Only then connect data-driven quests, equipment, techniques, multi-enemy combat, and story events.

## Acceptance criteria

- Exactly one mutable authoritative world state exists in the Canvas runtime.
- Every accepted command produces a validated candidate; failed persistence leaves the previous state authoritative.
- Region transitions are reversible and survive reload.
- Inventory, equipment, quest flags, NPC state, and pickups survive region round trips.
- Node unit tests and Chromium browser tests pass on both Push and PR workflows.
- Legacy storage is removed only after migration and rollback tests pass.

## Original SWF story audit status

The inspected story-audit table contains no verified original story event. Its structural counts (DoAction, FrameLabel, DefineSprite) are not story mappings. This audit adds **zero** original story events and does not infer any source plot, map, battle value, or condition.

Any future story mapping must retain the SWF hash, FFDec/Java 8 export batch, script hash and offset/line locator, condition-stack origin, both branch effects, independent review, HTML5 regression test, and rights evidence. Until those exist, the event remains unverified and cannot be treated as publication-ready.


## 2026-12-20 follow-up: existing migration/projection branches

A follow-up repository audit found that several Gate 0 / Gate 1 building blocks already exist on separate, unmerged draft branches. The next implementation must reconcile these existing contracts rather than create a second mapper.

| PR | Head branch | Base branch | Existing capability | Latest PR workflow |
|---|---|---|---|---|
| #21 | `feat/world-session-legacy-migration-v1` | `feat/region-route-navigation-e2e-v1` | Pure paired bamboo/village checkpoint mapper and transactional storage migration | #49071456800 success |
| #24 | `feat/world-session-legacy-bootstrap-v1` | `feat/world-session-runtime-controller-v1` | Fail-closed World Session startup bootstrap | #49454186550 success |
| #28 | `feat/canvas-v2-world-projection-v1` | `feat/region-route-navigation-e2e-v1` | V2 village projection, extension sidecar, save bundle | #49218301719 success |
| #57 | `feat/legacy-village-shadow-projection-v1` | `feat/canvas-v2-world-projection-v1` | Read-only village shadow projection | #50275834065 success |
| #58 | `feat/trusted-village-session-projection-v1` | `feat/demo-world-registry-factory-v1` | Village projection through trusted demo registry | #50295202437 success |

These are distinct draft branches with different base commits. Their individual CI successes do not establish that the modules coexist or that Canvas uses them. The inspected production entry `src/main.js` on `feature/html5-qstyle-foundation` still directly owns `bambooSession`, `state`, and `eventHistory`, and blocks manual saving while the bamboo region is active. It does not instantiate the World Session runtime.

PR #76's own Actions run #50688279960 passed `browser-smoke`, `swf-inventory`, and `html5-tests`; `ffdec-java8-probe` was skipped by the pull_request workflow. Do not describe that PR run as a fresh FFDec export. The latest separate FFDec evidence remains the successful push-triggered run associated with the storage-fix work, not this documentation PR.

### Revised next step

1. Reconcile PR #21's paired-region migration contract with PR #28/#57/#58's V2 village projection and sidecar contract on one common branch base.
2. Add a read-only parity adapter at the actual Canvas entry. It must not write storage, clear legacy keys, or become authoritative.
3. Prove parity for village idle state and bamboo paired-checkpoint state; reject partial/contradictory sources and active combat/dialogue/encounter modes.
4. Only after that parity is proven should transactional persistence and browser round-trip/rollback tests be enabled.

This follow-up adds no original-SWF story mapping. The inspected `docs/story-audit/README.md` still records zero semantically verified original events; IF 6607 structural evidence remains insufficient to infer event meaning.

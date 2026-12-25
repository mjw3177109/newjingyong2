# World checkpoint → Canvas cutover contract (2026-12-25)

## Decision

Do not wire `migrateLegacyWorldCheckpoint()` into startup as a one-line import. The current Canvas runtime still has multiple writers and recovery authorities. The new envelope/storage/migration modules are valid infrastructure, but they are not yet the runtime authority.

This note records the source-backed cutover boundary for the next implementation PR. It intentionally does not claim that cross-region save/reload is complete.

## Evidence inspected

Repository: `mjw3177109/newjingyong2`

- Base runtime: `src/main.js` on `feature/html5-qstyle-foundation`, blob `46b12219080fb15398791d0d5cc969f297c8072b`.
- World envelope: `src/world-checkpoint.js` on `feature/world-checkpoint-envelope-v1`.
- Storage adapter: `src/world-checkpoint-storage.js` on `feature/world-checkpoint-storage-v1`.
- Legacy migration: `src/world-checkpoint-legacy-migration.js` on `feature/world-checkpoint-legacy-migration-v1`.
- PR #126 currently remains Draft and documents migration as non-destructive, with legacy keys retained.
- Actions run #51828367799 completed all four jobs successfully: `html5-tests`, `browser-smoke`, `swf-inventory`, `ffdec-java8-probe`.

## Current runtime ownership (observed in main.js)

1. Startup reads `newjingyong2:bamboo-session:v1` into `bambooSession` before constructing the normal game state.
2. When a Bamboo session exists, startup separately validates `newjingyong2:bamboo-entry:v1`; the entry's game and event history become the village anchor.
3. Ordinary game progress uses `jianghu-q-save-v1` via `encodeCheckpoint/decodeCheckpoint`.
4. `save()` refuses to save while `bambooSession` is active.
5. Bamboo movement persists through `saveBambooSession()`; entering persists the village entry first, then the Bamboo session.
6. Leaving clears the Bamboo session and then the entry key, with compensating recovery on failure.
7. Manual load/import also clear the two Bamboo keys before changing the in-memory game state.

These are distinct write/restore paths. Replacing only the startup read would leave the old save, entry, and session writers active.

## New envelope invariants (observed)

- `jianghu-world-checkpoint-v1` wraps the validated game checkpoint, event history, and optional Bamboo session.
- A non-null Bamboo session is only accepted when the game snapshot is at `VILLAGE_GATE`, with no combat/dialog.
- Storage is single-key and requires exact read-back; it attempts to restore the prior raw value after a failed write.
- Migration checks the world key first. A valid existing world checkpoint is preserved; an invalid existing world checkpoint is not overwritten.
- Legacy keys are deliberately left untouched by migration.

## Required cutover sequence

The next runtime PR must implement these as one coherent transaction boundary, not as unrelated partial edits:

1. **Startup precedence:** if the world key exists, validate it strictly. A corrupt world key must fail closed and must not silently fall back to stale legacy keys. If absent, run the non-destructive migration once; only a verified result may become the startup state.
2. **One in-memory authority:** initialize `state`, `eventHistory`, and `bambooSession` from the selected world checkpoint before rendering or enabling input. Do not separately restore the old Bamboo session after the world checkpoint has been accepted.
3. **Single writer:** route village saves, Bamboo movement, region entry/exit, NPC/quest transitions, pickups, combat terminal outcomes, manual load/import, and new-game reset through a single world-checkpoint commit boundary. No old-key writer may remain authoritative.
4. **Entry-anchor compatibility:** the current `leaveBambooPass()` path relies on the validated village-gate game state. Preserve that invariant inside the world checkpoint; do not reconstruct an unvalidated anchor from current mutable state.
5. **Commit-before-publish:** update Canvas memory/render state only after save + exact read-back succeeds. On failure, retain both the previous checkpoint and previous in-memory state.
6. **Legacy cleanup is a separate migration:** do not delete old keys in the same change that introduces the new writer. Add cleanup only after the new-key startup/reload/return journey is green and a rollback plan exists.
7. **Import/reset semantics:** import and new-game must update the world key transactionally and must not leave an old region session capable of resurrecting stale progress.

## Required browser acceptance

A real Chromium test must:

- start with a legacy village save and verify one-time migration;
- enter Bamboo Pass and move at least one legal tile;
- talk to the keeper and verify the region interaction;
- save while inside the region;
- reload and verify the same region, position, village anchor, game state, and event history;
- leave to the village and reload again;
- inject a silent write failure and prove neither memory nor persisted state advances;
- inject a corrupt world key and prove stale legacy keys do not override it;
- verify rewards and event-history markers are not duplicated.

Node unit tests alone are insufficient for this cutover.

## Explicit non-goals / evidence boundary

- This is an architecture contract for the repository's original HTML5 demo, not evidence about the original game's plot or mechanics.
- The story audit currently records zero semantically verified original SWF events. Do not map demo NPCs, quests, maps, values, or combat to `jin.swf`.
- FFDec Java 8 success and SWF inventory success establish tool execution/structural checks only. They do not establish story semantics.
- No SWF art, audio, dialogue, or recognizable extracted assets are to be copied into the HTML5 project.
- No commercial release containing third-party protected plot content before adaptation and distribution rights are verified.

## Exit gate

Keep the runtime cutover PR Draft until all four required CI jobs execute (not skipped) and the Chromium cross-region reload/return scenario above passes against the exact PR head SHA.

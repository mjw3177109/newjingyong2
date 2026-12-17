# World Session Runtime Cutover Gates

Date: 2026-12-17

## Purpose

This document records the verified integration boundary between the existing HTML5 demo runtime and the World Session V1 work. It is an engineering plan, not a claim that the runtime has already migrated.

## Verified source observations

Source inspected: `src/main.js` on branch `feat/world-session-runtime-controller-v1`.

The entry module currently maintains distinct mutable state holders:

- `state`, initialized by `initialState()`, for the village/demo game state.
- `bambooSession`, restored independently by `loadBambooSession()`.
- `multiEnemyEncounter`, restored and persisted through the multi-enemy session helpers.
- `eventHistory` and `techniqueProgression`, maintained separately and included in selected checkpoint paths.

The same file contains separate save/recovery paths for the village checkpoint, bamboo entry/session, and multi-enemy encounter. Bamboo-region controls are explicitly restricted from several village mutations, and the bamboo scene currently disables ordinary save/export controls. These are compatibility constraints for any future migration.

The inspected file imports no World Session runtime controller at its entry point. A separate World Session implementation must therefore not be described as authoritative for the running Canvas game yet.

## Cutover invariants

1. **Single writer per migrated field.** During shadow mode, legacy state remains authoritative; the projection is read-only.
2. **No partial activation.** If any required legacy component fails validation or projection, keep the legacy runtime active and record a bounded diagnostic.
3. **Round-trip preservation.** For each migrated slice, compare a canonical snapshot before and after encode/decode. Unknown legacy fields must be explicitly mapped or quarantined, never silently dropped.
4. **Region checkpoint pairing.** A bamboo-region session is valid only with its matching validated village-entry checkpoint; preserve this existing startup gate.
5. **Combat checkpoint pairing.** Multi-enemy encounter data and player checkpoint HP must continue to satisfy the existing consistency checks.
6. **Atomic migration.** Do not clear legacy storage until the new representation has been written, read back, validated, and can restore the same playable state.
7. **Rollback.** A failed write, read-back, validation, or browser refresh test must leave the old recovery path usable.
8. **No story inference.** Demo actors, quest labels, map geometry, and combat values remain original-demo content unless independently evidenced against the source game and legally cleared.

## Incremental implementation sequence

### Gate A — Read-only inventory

Build one adapter that reads the current village state, event history, technique progression, bamboo session plus entry checkpoint, and multi-enemy checkpoint. It must not mutate storage or Canvas state.

Acceptance: fixtures from each existing recovery path produce a deterministic, JSON-safe inventory; malformed or mismatched pairs are reported without repairing or deleting data.

### Gate B — Shadow projection

Project only one slice at a time into World Session V1. Compare the projection with the source slice using an explicit field map. Keep legacy state authoritative.

Acceptance: Node tests cover valid snapshots, missing fields, extra fields, malformed storage, and each paired-checkpoint mismatch. Browser smoke confirms gameplay is unchanged.

### Gate C — One-slice command mirroring

Mirror a small, reversible command (initially village movement only) into a candidate session after the legacy command succeeds. Compare positions after every command. Never apply both state transitions to the visible game.

Acceptance: deterministic command sequences stay equal; any mismatch disables shadow mirroring without affecting gameplay.

### Gate D — Persistence rehearsal

Write candidate data under a new versioned key while retaining all legacy keys. Read it back and validate it after a full Chromium reload.

Acceptance: old and candidate restores agree on the migrated slice; quota/security/storage exceptions preserve the legacy recovery route.

### Gate E — Explicit authority switch

Only after Gates A–D pass for every state family should a separate reviewed change switch the authority. Keep a rollback path and migration version marker.

## Required browser journey

- Start a new demo game.
- Move and interact with an NPC.
- Progress the demo quest and inventory.
- Enter the bamboo region and verify the paired village-entry checkpoint.
- Interact with the region NPC and return to the village.
- Start a multi-enemy encounter; exercise guard, potion, technique, targeting and retreat.
- Save, reload, and verify the same region/encounter state.
- Import/export a checkpoint and verify legacy compatibility.

## Evidence and limits

The current source inspection establishes the multiple state holders and recovery paths described above. It does not establish that World Session is integrated, nor does it establish original-game story, map, stat, or battle semantics.

The repository's source-free SWF inventory and FFDec Java 8 workflows are useful reproducibility evidence, but structural opcode counts or successful private exports are not semantic event mappings. The story audit must continue to mark an event as verified only when the condition, branch effects, state changes, and an independent reproduction test are all supported by traceable evidence.

## Next implementation target

Implement Gate A as a read-only inventory adapter with tests. Do not alter `src/main.js`, existing save keys, or any authoritative state until that adapter demonstrates complete coverage of the current recovery paths.

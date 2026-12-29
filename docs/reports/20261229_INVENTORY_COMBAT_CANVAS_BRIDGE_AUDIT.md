# 2026-12-29 Inventory → Canvas combat bridge audit

## Purpose

This audit records the exact integration boundary between the existing Canvas multi-enemy runtime (PR #164) and the validated inventory combat adapter (PR #179). It intentionally does not claim that equipment bonuses currently affect live multi-enemy combat.

## Revisions inspected

- Canvas runtime branch: `feature/multi-enemy-canvas-runtime-wiring-20261227b`
- Canvas runtime head: `6e971706b067f30c389831787fcee275a61cf250`
- Inventory adapter branch: `feat/inventory-combat-turn-input-v1`
- Inventory adapter head: `10ef2cc98c10db31459f6c4280323edfe544e05e`
- Inventory projection branch: `feat/inventory-combat-projection-v1`
- Inventory projection head: `37cc83bfca78ade62f3bcfed4dc74ed34cdbb6ba`

## Confirmed Canvas runtime path

Source inspection of `src/main.js`, `src/multi-enemy-runtime-action-commit.js` and `src/multi-enemy-engine-gateway.js` confirms:

1. The Canvas attack button calls `combatAction('attack')`.
2. When a multi-enemy encounter is active, `commitEncounterAction()` calls `commitMultiEnemyRuntimeAction(..., { type: command, targetId }, writers)`.
3. The coordinator dispatches attack to `resolveMultiEnemyEngineAttack(game, encounter, targetId)`.
4. The gateway validates the legacy game state and calculates damage using `attackDamage(validated)` from `engine.js`.
5. The coordinator persists the resulting game + encounter checkpoint before the UI publishes the returned state.

This is a real transactional Canvas battle path. It does not currently call `createInventoryCombatTurnInput()`.

## Confirmed inventory adapter path

PR #179 adds `src/inventory-combat-turn-input.js`, which calls `projectInventoryCombatEquipment(inventory)` and returns a frozen `{ targetId, damage }` snapshot. The projection calls `validateInventory()` and derives bonuses from the inventory catalog.

The adapter is unit-tested as a separate module. Its existence and tests do not establish live Canvas integration.

## Contract mismatch blocking a safe direct hookup

The two branches currently use different state schemas and demo item vocabularies:

| Concern | Canvas runtime / engine | Inventory projection |
|---|---|---|
| Inventory shape | `game.inventory`: array of legacy display strings | `{ items: { itemId: count }, equipment: { weapon, armor } }` object |
| Weapon field | `game.equipment.weapon` uses legacy `DEMO_SWORD` display value (`竹纹短剑`) | catalog IDs such as `bamboo_sword` / `iron_sword` |
| Weapon bonus | `attackDamage(state)` adds 4 for `DEMO_SWORD` | catalog adds 3 or 5 depending on weapon ID |
| Consumable | legacy battle checks `回春散` in the string array | catalog uses `herb` / `止血草` |
| Armor | legacy engine state has no armor slot in the inspected attack path | projection exposes `cloth_vest` defense +2 |
| Attack request | coordinator action currently carries `type` and `targetId` | adapter returns `targetId` and `damage` |

Passing the projection object directly into the legacy runtime is invalid: `validateInventory()` expects the new object contract, while the Canvas engine's save state is the legacy array/string contract. Blindly mapping display strings or changing damage constants would silently alter demo balance and could lose item ownership.

## Required integration contract

Do not make the UI the authority for damage. The safe next implementation should:

1. Choose one authoritative inventory representation in the World Checkpoint. Prefer the validated inventory object for new equipment slots, with an explicit versioned migration from legacy arrays.
2. Define and test a one-way migration table for every legacy item. Unmapped or ambiguous strings must be quarantined/reported, not guessed. In particular, do not equate `回春散` with catalog `止血草` without an explicit product decision.
3. Derive weapon and armor bonuses from the validated catalog snapshot at the combat transaction boundary.
4. Pass only validated target identity and server/engine-derived combat values into the engine-owned turn resolver. The Canvas must not submit arbitrary damage.
5. Include equipment/inventory changes and the encounter in the same checkpoint transaction so a failed write cannot publish a partially updated turn.
6. Add browser E2E coverage proving that equipping two different weapons changes actual combat damage, armor changes actual incoming damage, consumables decrement once, storage failure leaves the visible state unchanged, and victory rewards remain idempotent.
7. Keep the current legacy attack path until the migration and browser tests pass; do not silently change `12 + 4` to the separate catalog's `12 + 3/5`.

## Validation evidence

### Canvas runtime / PR #164

- Push run: https://github.com/mjw3177109/newjingyong2/actions/runs/52202148783 — completed / success.
- Pull request run: https://github.com/mjw3177109/newjingyong2/actions/runs/52202154112 — completed / success.
- Inspected job steps show successful `html5-tests`, `browser-smoke`, `swf-inventory`, and `ffdec-java8-probe` jobs. The FFDec job ran the Java 8 CLI against the original SWF in an ephemeral private export path and uploaded source-free evidence only.

### Inventory adapter / PR #179

- Head: `10ef2cc98c10db31459f6c4280323edfe544e05e`.
- Pull request run: https://github.com/mjw3177109/newjingyong2/actions/runs/52489624064 — completed / success; Node tests ran.
- Push query for this exact head returned no run. The PR workflow success is not represented as a Push success.

### Source identity

- `jin.swf` main-branch Git Blob SHA: `7ac95c272a71c06a86dc7dc772c647a0d1410f60`.
- `FFDec/ffdec.jar` main-branch Git Blob SHA: `1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`.

This round inspected repository files and historical workflow results; it did not rerun FFDec locally. Structural FFDec evidence is not semantic story verification.

## Source-game semantic and rights boundary

The current source ledger records **0 verified original story events**. IF 6607 remains `unverified`; no map, character-event, numeric or battle meaning is inferred from its byte offset or structural candidates. Original SWF artwork, audio and recognizable assets are not used. The demo items and damage values above are HTML5 prototype data, not source-game facts. No commercial release containing third-party protected story content is authorized by this audit.

## Next stage

Implement the versioned inventory-to-world checkpoint migration on a dedicated feature branch, then connect the validated inventory snapshot at the gateway transaction boundary. Keep this audit as the acceptance checklist and require exact-head Node + Chromium CI before claiming the bridge is complete.

# Multi-enemy combat ↔ Inventory Session integration boundary audit (2026-12-31)

## Purpose

This audit compares the current single-enemy Canvas combat path (PR #200–#203) with the earlier multi-enemy runtime path (PR #147–#170) and the inventory-to-controller adapter (PR #179). It records only facts visible in the cited source revisions. It does not claim that these paths are integrated.

## Revisions inspected

| Area | PR / ref | Exact revision | Evidence |
|---|---|---|---|
| Single-enemy Canvas + Inventory Session | PR #203 head | `f0095b7c56076c7f67b30f8ca6639dac61e89e2f` | `src/main.js`, `src/combat-session-bridge.js`, `src/inventory-session-codec.js` |
| Multi-enemy Canvas runtime | PR #164 head | `6e971706b067f30c389831787fcee275a61cf250` | `src/main.js`, `src/multi-enemy-runtime-action-commit.js`, `src/multi-enemy-engine-gateway.js` |
| Inventory-to-multi-enemy input adapter | PR #179 head | `10ef2cc98c10db31459f6c4280323edfe544e05e` | `src/inventory-combat-turn-input.js`, `src/inventory-combat-projection.js` |
| Current main | main | `f960b9a7405faca04ca313606ab1b236d85ed4bf` | Git ref `refs/heads/main` |

## Verified architecture differences

### 1. PR #203 single-enemy path

At the PR #203 head, `src/main.js` imports:

- `persistInventorySession`
- `startCombatSession`
- `applyCombatSessionAction`
- `restoreCombatSession`

The combat bridge writes the full game state through `jianghu-demo-inventory-session-v1`. Victory adds the original-demo reward of 8 silver and sets `rewardClaimed: true` in the same session write. The UI uses a single demo enemy snapshot.

### 2. PR #164 multi-enemy path

At the PR #164 head, `src/main.js` imports:

- `bootstrapWorldCheckpoint`
- `saveWorldCheckpoint` / `saveMultiEnemyWorldCheckpoint`
- `persistRuntimeCheckpoint`
- `commitMultiEnemyRuntimeAction`
- `createMultiEnemyEncounterForState`

The runtime checkpoint carries `game`, `eventHistory`, `bambooSession`, and `encounter`. Multi-enemy actions are committed by `commitMultiEnemyRuntimeAction()` through the world-checkpoint writers. Terminal outcomes (`victory`, `defeat`, `fled`) clear the encounter from that world checkpoint.

### 3. PR #179 adapter is not a runtime integration

At the PR #179 head, `createInventoryCombatTurnInput(inventory, targetId)` validates inventory through `projectInventoryCombatEquipment()` and returns a frozen `{ targetId, damage }` object. Its baseline damage 12 is explicitly from the original HTML5 demo.

At the inspected PR #164 gateway revision, `resolveMultiEnemyEngineAttack()` independently computes damage using `attackDamage(validated)`; it does not import or call `createInventoryCombatTurnInput()`. At the inspected PR #164 `src/main.js`, the multi-enemy UI calls `commitMultiEnemyRuntimeAction()` with only an action type and target ID. Therefore PR #179's adapter is not proven to be in the live multi-enemy action path.

## Integration risks (source-grounded)

1. **Two persistence authorities:** PR #203 writes `jianghu-demo-inventory-session-v1`; PR #164 writes the world-checkpoint envelope. No inspected revision proves one canonical envelope owns both inventory/equipment and multi-enemy encounter state.
2. **Equipment projection is disconnected:** PR #179 exports validated equipment-derived damage input, but the inspected PR #164 gateway recomputes attack damage from the older engine state. This can make equipped inventory bonuses absent from the live multi-enemy path.
3. **Reward models differ:** PR #203 stores an 8-silver original-demo combat reward with `rewardClaimed` inside its combat snapshot. PR #164 gateway marks the original demo milestone and writes a journal entry, but the inspected code does not show the same Inventory Session reward transaction. Do not assume these are equivalent or merge them by copying a reward amount.
4. **Terminal cleanup differs:** PR #164 clears the encounter on terminal outcome; PR #203 keeps a terminal single-enemy combat snapshot with its reward marker. A unified schema must preserve enough terminal history to prevent repeat claims while also clearing active encounter state.
5. **Do not merge stacked branches out of order:** PR #164 and PR #179 have different bases and historical parent chains. Their current open/Draft status does not establish that either is ready to merge into PR #203.

## Required integration contract before implementation

The next code PR should be based on a freshly reviewed common base and should:

1. Define one versioned authoritative session envelope containing player/world state, inventory/equipment, quest/event history, and an optional multi-enemy encounter.
2. Validate the entire envelope before publishing any restored state; reject malformed or contradictory legacy/session data fail-closed.
3. Adapt the inventory projection into the multi-enemy engine gateway as a validated engine input. The gateway must consume the projected input rather than independently recomputing or trusting UI-provided damage.
4. Keep enemy stats, target validity, turn order, enemy phase, and damage resolution engine-owned.
5. Commit each player action and the resulting enemy phase as one session write; publish the new runtime state only after the write succeeds.
6. On victory, atomically persist terminal outcome, one-time reward marker, and reward effects. On defeat or retreat, atomically persist the terminal result and clear the active encounter without allowing a stale checkpoint to resurrect it.
7. Add Node tests for schema and transaction invariants, plus Chromium E2E for target switching, attack, guard, potion, victory, defeat, retreat, refresh, storage failure, and duplicate reward prevention.

## Source and test links

- PR #203: https://github.com/mjw3177109/newjingyong2/pull/203
- PR #164: https://github.com/mjw3177109/newjingyong2/pull/164
- PR #179: https://github.com/mjw3177109/newjingyong2/pull/179
- PR #169: https://github.com/mjw3177109/newjingyong2/pull/169
- PR #170: https://github.com/mjw3177109/newjingyong2/pull/170
- PR #203 Push Node: https://github.com/mjw3177109/newjingyong2/actions/runs/52947613507
- PR #203 Push Chromium: https://github.com/mjw3177109/newjingyong2/actions/runs/52947613530
- PR #203 PR Node: https://github.com/mjw3177109/newjingyong2/actions/runs/52947617201
- PR #203 PR Chromium: https://github.com/mjw3177109/newjingyong2/actions/runs/52947617113
- IF6607 structural evidence ledger: https://github.com/mjw3177109/newjingyong2/blob/docs/if6607-source-evidence-ledger-20261230/docs/story-audit/IF6607_SOURCE_EVIDENCE_20261230.md

## Scope and rights boundary

All combat names, enemy values, rewards, and fixtures described in the PRs are original HTML5 demo data, not source-game values. The SWF evidence ledger currently records zero semantically verified original story events. This audit does not copy original story text, SWF artwork, audio, or recognizable assets. No commercial build containing third-party protected story material should be published before adaptation and distribution rights are confirmed.

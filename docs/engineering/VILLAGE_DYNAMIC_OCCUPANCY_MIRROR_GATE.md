# Village movement parity gate: dynamic actor occupancy

## Finding (verified against the current trusted-village projection branch)

The current registry factory collapses every non-elder actor into the region's static `blocks` list:

- `src/demo-world-registry.js`: `staticActors` is built from `Object.values(ACTORS).filter(actor => actor !== ACTORS.elder)`, then concatenated into `blocks`.
- `src/region-world.js`: `validateWorldPosition()` rejects every coordinate in `region.blocks`, without consulting quest flags or region state.
- `src/engine.js`: legacy `move()` treats actors dynamically. The herb cell becomes walkable after `flags.herbTaken`; the trialist cell becomes walkable after `flags.banditBeaten`. The merchant remains blocking. The elder remains a dedicated NPC cell.

Therefore, the current registry cannot be a parity oracle for all legitimate legacy village states. For example, after collecting the herb, legacy movement can enter the former herb cell, while `projectTrustedVillageSession()` rejects that same position through `validateWorldPosition()`. The same mismatch exists at the trialist cell after victory.

This is an original-demo implementation mismatch, not a claim about the source SWF.

## Required minimal design before movement mirroring

1. Keep terrain collision separate from actor occupancy. The region's immutable `blocks` must contain only terrain/static obstacles.
2. Represent actors as stable entity records with explicit occupancy policy and lifecycle state (for example, merchant = persistent blocker; herb/trialist = blocker until the corresponding legacy flag is set; elder = dedicated NPC).
3. Add one pure occupancy resolver that takes a trusted region plus the candidate session's relevant flags/region state. It must fail closed for unknown entity IDs or malformed state.
4. Use that resolver for both candidate-position validation and the movement mirror. Do not duplicate actor rules in the adapter.
5. Add parity tests for:
   - initial state: all active actors block;
   - herb collected: herb cell is walkable, merchant/trialist still block;
   - trialist defeated: trialist cell is walkable;
   - merchant and elder remain blocked;
   - terrain blocks, edges, non-cardinal moves, dialog and combat remain rejected;
   - input session and legacy state remain unchanged.
6. Only then compare legacy `move()` with a World Session candidate transition. Keep legacy state authoritative until full browser travel/save/refresh parity passes.

## Evidence and scope

- `src/demo-world-registry.js` — current registry construction.
- `src/region-world.js` — current position validator.
- `src/engine.js` — legacy movement and actor lifecycle flags.
- `tests/legacy-village-world-session.test.mjs` — current projection tests.

All coordinates and rules above are from this repository's original HTML5 demo code. They are not extracted from `jin.swf`, and must not be counted as original-game map/story evidence.

## Cutover decision

**Movement mirror is blocked until dynamic occupancy is represented explicitly.** Do not weaken validation by simply deleting actor cells from collision checks, and do not enable World Session as the authoritative Canvas state. This document records a concrete parity defect and the acceptance criteria for its minimal fix.

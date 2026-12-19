# Bamboo Runtime Recovery Lock v1

## Purpose

When the two-key Bamboo recovery write returns `rollback_failed`, the Canvas must stop accepting further user input in the current page. A toast alone is not a lock.

## Implementation

- `src/bamboo-recovery-runtime-lock.js` installs a fixed, accessible blocking layer.
- Capture-phase handlers prevent `click`, `keydown`, `pointerdown`, and `submit` events from reaching game controls.
- Installation is idempotent per Document using a module-private WeakSet.
- `src/main.js` installs the lock only for the `rollback_failed` result. Normal rollback success remains recoverable and does not lock the game.

## Tests and CI

- `tests/bamboo-recovery-runtime-lock.test.mjs` checks overlay installation, all four input classes, idempotence, and invalid document input.
- The first Node CI run found a test-double defect: fake body exposed append() but not the DOM appendChild() method used by production. Production module syntax passed; 2 newly added tests failed at fixture setup.
- The fixture now implements appendChild(). The next Actions run must confirm the corrected test suite before this change is considered validated.

## Explicit limitations

This is a current-document runtime lock only. It does **not** write a persistent quarantine marker, guarantee lock survival across reloads, or provide an automatic recovery/unlock path. Do not describe it as cross-refresh protection or an ACID transaction. A separate, reviewed design is required for durable quarantine and user-controlled backup/recovery.

All Bamboo maps, actors, checkpoints, and mechanics remain original demo content, not verified `jin.swf` story data.

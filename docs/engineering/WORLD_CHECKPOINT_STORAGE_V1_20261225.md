# World checkpoint storage v1

## Scope

Adds a single-key Storage adapter for the versioned `jianghu-world-checkpoint-v1` envelope introduced by the parent PR. It is intentionally not connected to `src/main.js` yet: current Canvas runtime still uses separate village and Bamboo Pass persistence paths, and a runtime cutover must be guarded by browser end-to-end tests.

## Contract

- One key: `newjingyong2:world-checkpoint:v1`.
- Save first validates/encodes the complete envelope, reads the previous value, writes once, and requires exact read-back equality.
- Invalid input never writes.
- A silent/throwing/altered write returns false and attempts to restore the previous value.
- Load returns only a decoded, validated envelope; inaccessible or malformed storage returns null.
- Clear requires verified absence and attempts to restore the previous value if deletion cannot be verified.
- Unrelated legacy save keys are never read, written, or deleted.

## Verification

`tests/world-checkpoint-storage.test.mjs` covers village and Bamboo Pass round trips, invalid-input preservation, silent/throwing storage adapters, corrupt/inaccessible storage, verified deletion, and isolation from an unrelated V2 key. `npm test` discovers the tests automatically; `npm run check` syntax-checks the new module.

## Remaining runtime work

Do not claim cross-region browser persistence is delivered yet. The next runtime PR must replace the split persistence authority transactionally and prove in Chromium: village → Bamboo Pass → move → save → reload → restore same region/position/inventory/quest/event history → return to village. Failed writes must leave the previous valid checkpoint and visible in-memory state intact.

All data is original HTML5 demo state, not extracted from `jin.swf`. Verified original story-event count remains 0.

# World checkpoint envelope v1 — implementation note

## Scope

This change adds a strict serialization envelope for the existing original HTML5 demo. It does **not** change the live Canvas runtime's persistence authority, the legacy v2 game-save schema, or any source-SWF data.

## Shape

The outer record has exactly four keys:

- `format`: `jianghu-world-checkpoint-v1`
- `version`: integer `1`
- `gameCheckpoint`: the existing event-aware game checkpoint string
- `regionSession`: `null` in the village, or the existing validated Bamboo Pass session string

The nested game checkpoint continues to be validated by `decodeCheckpoint`; the region session continues to be validated by `decodeBambooSession`. The outer payload is bounded by the existing 64 KiB save limit. Unknown keys, malformed nested checkpoints, invalid region coordinates, and oversized UTF-8 payloads fail closed.

## Verification

`tests/world-checkpoint.test.mjs` covers:

1. Village game + event history round trip.
2. Village checkpoint + Bamboo Pass region session round trip.
3. Malformed JSON, unknown outer keys, invalid region coordinates, invalid nested game data, and size-limit rejection.

`npm test` automatically discovers the new test. `npm run check` now syntax-checks the new module before running the suite.

## Explicit remaining integration work

This is a codec seam only. `src/main.js` still owns the village game state and Bamboo Pass session separately; save/load, entry, exit, and startup recovery are not yet routed through this envelope. Do not describe cross-region browser-refresh recovery as delivered until the Canvas runtime uses this codec and Chromium proves entry → move → save → reload → restore → return with inventory/quest state intact.

All map/session values are the repository's original demo data, not extracted from `jin.swf`. Verified original story-event count remains unchanged at 0.

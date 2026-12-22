# Canvas Village Pickup Persistence — Integration Gate (2026-12-22)

## Scope

This branch integrates the original HTML5 demo's herb pickup into the existing Canvas E-key action. It is stacked on `feat/legacy-canvas-village-pickup-bridge-v1`; it does not modify `main`.

## Runtime path

1. The player approaches the existing demo herb actor in the village.
2. The E-key action calls `collectLegacyVillagePickup()`.
3. The returned immutable next state is encoded with the existing `encodeDemoProgressCheckpoint()`.
4. `commitVerifiedCheckpoint()` writes the existing single-key demo checkpoint, reads it back byte-for-byte, and only then publishes the next in-memory Canvas state.
5. The existing engine flag `flags.herbTaken` remains the persisted source of truth. On reload, the existing engine renderer/interactions already use this flag to hide/reject the herb.

## Failure semantics

- Invalid/oversized serialization is rejected before storage writes.
- Storage read failure returns `unavailable`.
- Failed or silently dropped writes attempt to restore the exact previous value.
- A failed rollback returns `rollback_failed`; the Canvas caller locks runtime input rather than claiming pickup success.
- No direct `localStorage` access is added; the existing guarded browser Storage facade is passed in.
- The old in-memory state is published only after exact readback succeeds.

## Tests

Added `tests/legacy-village-pickup-persistence.test.mjs` for verified commit, thrown/dropped writes, oversized payload rejection, and rollback failure. The existing repository Node test glob includes this suite. The module is added to `npm run check`.

## Acceptance still required

A dedicated Chromium journey is now added at `tests/browser_village_pickup.py` and wired into `.github/workflows/validate.yml`. It drives the actual Canvas with keyboard input, verifies the inventory and checkpoint, reloads the document, uses the existing explicit Load action, then confirms duplicate interaction does not change inventory. This browser journey remains pending its first GitHub Actions execution on this branch; do not mark it passed until the job completes.

## Source and rights boundary

The village, herb, and item are original HTML5 demo data, not extracted from `jin.swf`. This integration adds no original SWF artwork, audio, scripts, dialogue, or extracted assets. It does not create an original-game story/event mapping. Keep Draft and do not publish third-party protected story content commercially without documented adaptation and distribution rights.

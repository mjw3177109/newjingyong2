# Original demo technique progression v1

This module adds a small, independently testable learning/casting progression layer for the HTML5 prototype.

- A new progression starts with no learned techniques.
- Only IDs registered in `DEMO_TECHNIQUES` can be learned.
- Duplicate and malformed IDs are rejected.
- Casting requires the technique to be learned and delegates damage/resource validation to `demo-technique-rules.js`.
- A successful cast returns a new snapshot with MP and enemy HP updated; inputs are not mutated.
- The cast boundary revalidates the complete progression payload and returns a frozen canonical copy; forged extra IDs and duplicates are rejected.

## Scope and limitations

This is an original-demo prototype API, not recovered `jin.swf` data. It does not yet add progression to the persisted engine save schema, provide a learning UI, or replace the existing battle action handler. Those integrations require a separate compatibility change and browser-level test. No source-game technique names, costs, or balance values are asserted here.

## Versioned portable envelope (2026-12-05)

- Added `src/demo-save-envelope.js` to wrap the existing validated engine save and the separately validated demo technique progression in a versioned JSON envelope.
- The envelope has an exact top-level schema, a 64 KiB UTF-8 size limit, rejects unknown versions/extra keys/invalid engine saves/forged technique IDs/sparse progress arrays, and returns canonical progression state.
- This is a **portable export/import boundary**, not yet browser autosave or an engine SAVE_VERSION migration. Existing legacy engine saves remain unchanged; no existing save keys are silently reinterpreted.
- Added Node tests for round-trip, non-mutation, malformed envelopes, forged/sparse progression and size limits.
- All data remains original-demo placeholder data and is not sourced from `jin.swf`.

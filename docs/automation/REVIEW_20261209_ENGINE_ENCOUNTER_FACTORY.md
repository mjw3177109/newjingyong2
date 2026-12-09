# 2026-12-09 Engine-owned encounter creation

## Change
- Added `createApprovedDemoEncounter()` to the engine-owned demo roster. It constructs the only approved two-enemy encounter; callers no longer need to assemble enemy identities or base stats.
- Added `createMultiEnemyEncounterForState(state)` to the multi-enemy engine gateway. It validates the saved game snapshot, quest state, dialogue/combat exclusivity, and adjacency to the active trial gate before creating the encounter.
- Added regression tests for successful creation and rejection of wrong quest, wrong location, dialogue, legacy combat, and malformed player state.

## Evidence and limits
- This is original HTML5 demo data. Enemy names and values are not claimed to come from `jin.swf`.
- The existing `src/main.js` still does not import or call the factory. Browser entry and Canvas target selection remain unimplemented; this change deliberately establishes the engine-owned creation boundary first.
- Story audit remains at 0 semantically verified original events. The current evidence table has no source event mapping.
- FFDec Java 8 was not run in this execution environment; no new SWF semantic claims are made.

## Validation
- GitHub Actions for the pushed commits must complete before claiming test success. The new Node test file is discovered by `node --test tests/*.test.mjs`.

## Next
1. Wire factory invocation into the UI entry action without accepting client-supplied enemy data.
2. Persist encounter state through the existing multi-enemy save envelope and restore it on reload.
3. Add Chromium click-target end-to-end coverage.
4. Continue source-backed SWF semantic review only with actual FFDec export evidence.

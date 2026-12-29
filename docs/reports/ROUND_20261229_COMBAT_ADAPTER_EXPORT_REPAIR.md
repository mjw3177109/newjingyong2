# Round 11 — Inventory combat adapter export repair

Date: 2026-12-29

## Finding

The exact PR #179 head `e7374f85d143f3ae1666ba10a7c5b08ec1e0bb61` failed both Push run #52480635016 and Pull Request run #52480639051.

Both Node 22.24.0 jobs reached `npm run check`; 23 of 24 tests passed. The only failing test file was `tests/inventory-combat-turn-input.test.mjs`, which could not import `createInventoryCombatTurnInput` because `src/inventory-combat-turn-input.js` contained a copy of the test module instead of the implementation. This is confirmed by fetching both paths at the PR head: their contents were identical.

## Minimal repair

Commit `0f92d679c037d67fb27f614f863d528756ba3dbb` restores the production module implementation:
- imports the validated inventory equipment projection;
- rejects non-string, blank, and overlong target IDs;
- returns a frozen `{ targetId, damage }` input using the original HTML5 demo baseline 12 plus catalog-derived weapon bonus;
- does not mutate inventory and does not claim original SWF combat values.

## Validation gate

The repair is committed to the existing PR #179 head branch. Exact-head Push and Pull Request Node Actions must pass before acceptance. No test is claimed as passing for this repair until those runs complete.

## Source and rights boundary

The 12 baseline and equipment bonuses belong to original HTML5 demo code/catalog only. No values are inferred from `jin.swf`. The source-story semantic verification count remains 0; IF 6607 remains unverified. No SWF artwork, audio, dialogue, or extracted assets are introduced. No commercial publication of third-party protected story content without confirmed adaptation/publication rights.

No changes to `main`; no merge performed.

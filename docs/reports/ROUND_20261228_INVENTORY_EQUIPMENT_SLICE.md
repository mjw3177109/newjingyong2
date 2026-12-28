# Inventory and Equipment Slice — 2026-12-28

## Scope
This change adds a pure, independently tested rules module for the original HTML5 demo:
- bounded item stacks and validated pickup;
- weapon/armor slot checks;
- equip/swap semantics (old equipment returns to inventory);
- consumable healing with max-HP clamp;
- derived attack/defense bonuses.

## Evidence
- Implementation: `src/inventory-system.js`
- Tests: `tests/inventory-system.test.mjs`
- The repository workflow runs `npm run check`, which invokes `npm test` and discovers `tests/*.test.mjs`.
- The new tests must pass on this exact branch head before this slice is accepted.

## Explicit limits
- This is a pure rules module; it is not yet wired into Canvas UI or the existing save codec.
- Item names, effects, and values are original demo fixtures, not extracted from `jin.swf`.
- No original SWF art, audio, dialogue, or recognizable assets are included.
- Original story/event semantic verification remains 0 until static/runtime evidence establishes an event's conditions and side effects.
- Commercial publication containing third-party protected story content remains blocked pending confirmed adaptation and distribution rights.

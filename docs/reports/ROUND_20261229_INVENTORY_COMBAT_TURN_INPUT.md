# Inventory-to-combat turn input adapter — 2026-12-29

## Finding

The inventory PR line now produces a validated equipment projection, while the existing multi-enemy player-turn controller accepts a compact `{ targetId, damage }` input. The current gateway still derives damage from its older demo equipment string, so the new inventory catalog is not yet connected to the controller input contract.

## Minimal implementation

- Add `src/inventory-combat-turn-input.js`.
- Validate the full inventory through `projectInventoryCombatEquipment()`.
- Convert its catalog-derived attack bonus into the controller's existing `damage` input.
- Keep target identity as an explicit bounded string.
- Freeze the result; reject malformed inventory and invalid targets.
- Add Node tests for unarmed baseline, bamboo sword, iron sword, forged ownership, invalid target and immutability.
- Add a narrowly scoped workflow for this stacked PR's push and pull_request base.

## Formula provenance and limits

The base value 12 is read from the original HTML5 demo engine's `attackDamage` implementation on the multi-enemy gateway line. The added +3 / +5 values come from the original HTML5 demo ITEM_CATALOG in PR #175. None of these values are claimed to come from `jin.swf`.

This module creates a controller-compatible input; it does not yet change the live Canvas combat button or the multi-enemy gateway. It does not claim enemy defense integration, armor mitigation, consumable mapping, World Checkpoint migration, or a complete battle loop.

## Validation gate

GitHub Actions for this exact branch head must pass both Push and Pull Request Node checks before acceptance. No local test execution is claimed.

## Source and rights boundary

All demo names, items, formulas, maps, characters and test fixtures remain original HTML5 prototype content. No SWF artwork, audio, dialogue or recognizable assets are copied. Original source-story semantic verification remains 0; IF 6607 remains unverified. No commercial release containing third-party protected story content before adaptation and distribution rights are confirmed.

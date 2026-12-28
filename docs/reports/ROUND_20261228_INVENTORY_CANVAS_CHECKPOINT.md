# Canvas Inventory + Checkpoint Integration — 2026-12-28

## Finding
The playable slice contained a separately tested inventory rules module, but it was not reachable from the browser UI or persisted in the save payload. The quest reward changed only a legacy herb counter.

## Minimal implementation
- Wire inventory rules into the browser UI: item counts, weapon/armor equip actions, derived attack/defense, and healing item use.
- Commit the demo basket reward to inventory; if capacity validation rejects it, do not complete the quest.
- Upgrade the save envelope to v2 and persist inventory/equipment.
- Read v1 saves through a safe migration to the starter inventory.
- Reject malformed or over-stacked v2 inventory.

## Validation
Node tests cover reward-to-inventory, equip/stat calculation, healing, v2 round-trip, v1 migration, and forged inventory rejection. The GitHub Actions run for this exact head is the acceptance gate. This small workflow does not yet include Chromium E2E.

## Source and rights boundary
All item names, effects, numbers, maps, characters and dialogue are original demo fixtures. No SWF art, audio, dialogue or recognizable assets are copied. Original story semantic verification remains 0. Commercial distribution containing third-party protected story material remains blocked pending confirmed rights.

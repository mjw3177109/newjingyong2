# Inventory-to-combat projection — 2026-12-28

## Finding

The inventory slice (PR #175) and the existing multi-enemy combat adapter line use different state contracts. The inventory catalog has item IDs and catalog-derived bonuses (bamboo_sword +3 attack, iron_sword +5 attack, cloth_vest +2 defense). The older combat adapter uses a separate engine state and a single demo sword bonus. Directly copying that adapter would collapse distinct inventory values or require an unsupported schema translation.

## Minimal implementation

Added src/inventory-combat-projection.js with projectInventoryCombatEquipment(inventory).

- Validates the complete inventory using the authoritative inventory validator.
- Projects equipped item IDs and catalog-derived attack/defense bonuses.
- Projects the current herb count as a consumable quantity.
- Returns a detached, frozen snapshot.
- Returns null for malformed/forged inventory.
- Does not calculate final damage, enemy defense, turn order, or victory conditions. Those remain owned by the eventual combat engine adapter.

## Tests

Added tests/inventory-combat-projection.test.mjs covering:
- bamboo sword +3 and cloth vest +2 projection;
- iron sword +5 remains distinct;
- forged counts and unowned equipment fail closed;
- output snapshot is immutable and does not mutate source inventory.

The repository npm test script discovers tests/*.test.mjs, so this test is included automatically. GitHub Actions for this branch head are the required remote validation; no local run is claimed.

## Integration boundary

This is a narrow projection seam stacked on PR #175's inventory branch. It is not yet wired to Canvas combat controls, multi-enemy turns, enemy damage, or World Checkpoint transactions. Do not claim that the full combat loop is integrated until those flows are connected and browser-tested.

## Source / rights boundary

All item IDs and bonuses come from the repository's original demo inventory catalog, not from jin.swf. No SWF artwork, audio, dialogue, or identifiable assets are reused. The source evidence ledger remains at zero semantically verified original story events; IF 6607 remains unverified. No commercial release containing third-party protected story content before adaptation and publication rights are confirmed.

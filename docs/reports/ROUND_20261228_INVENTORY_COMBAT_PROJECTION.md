# Inventory-to-combat projection — 2026-12-28

## Finding

The inventory slice (PR #175) and the existing multi-enemy combat adapter line use different state contracts. The inventory catalog has item IDs and catalog-derived bonuses (bamboo_sword +3 attack, iron_sword +5 attack, cloth_vest +2 defense). The older combat adapter uses a separate engine state and a single demo sword bonus. Directly copying that adapter would collapse distinct inventory values or require an unsupported schema translation.

## Initial implementation

Added src/inventory-combat-projection.js with projectInventoryCombatEquipment(inventory).

- Validates the complete inventory using the authoritative inventory validator.
- Projects equipped item IDs and catalog-derived attack/defense bonuses.
- Projects the current herb count as a consumable quantity.
- Returns a detached, frozen snapshot.
- Does not calculate final damage, enemy defense, turn order, or victory conditions. Those remain owned by the eventual combat engine adapter.

## CI finding and correction — 2026-12-29

The exact PR #177 head `37cc83bfca78ade62f3bcfed4dc74ed34cdbb6ba` failed both Push run #52463468133 and PR run #52463476241.

The Node job had 21 passing tests and one failing forged-inventory test. The test exposed a real validation gap: `validateInventory()` checked item counts and equipment slot types separately, but did not include the equipped item in the ownership/stack total. A forged state could therefore claim one copy in the bag and the same single-stack item equipped simultaneously.

Minimal correction:
- Count the equipped item as one owned copy when validating its slot.
- Reject a state when bag count + equipped copy exceeds the catalog stack limit.
- Keep legitimate equip/swap semantics unchanged: equipping consumes the bag copy; unequipping/switching returns the previous item to the bag.
- Add a regression asserting the duplicated forged state is rejected while a state produced by `equipItem()` remains valid.

This is a correctness fix, not a relaxation of the failed assertion.

## Tests

The projection tests cover:
- bamboo sword +3 and cloth vest +2 projection;
- iron sword +5 remains distinct;
- forged counts and duplicate equipped ownership fail closed;
- legitimate equip output remains valid;
- output snapshot is immutable and does not mutate source inventory.

The initial failed run is evidence; the fix branch still requires new exact-head Push and PR Actions. No passing result is claimed until those runs complete.

## Integration boundary

This remains a narrow projection seam stacked on PR #175's inventory branch. It is not yet wired to Canvas combat controls, multi-enemy turns, enemy damage, or World Checkpoint transactions. Do not claim that the full combat loop is integrated until those flows are connected and browser-tested.

## Source / rights boundary

All item IDs and bonuses come from the repository's original demo inventory catalog, not from jin.swf. No SWF artwork, audio, dialogue, or identifiable assets are reused. The source evidence ledger remains at zero semantically verified original story events; IF 6607 remains unverified. No commercial release containing third-party protected story content before adaptation and publication rights are confirmed.

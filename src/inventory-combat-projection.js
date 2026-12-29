import { equipmentBonuses, validateInventory } from "./inventory-system.js";

// Project trusted inventory catalog data into a combat-facing equipment snapshot.
// This module deliberately does not invent attack formulas or enemy damage rules.
export function projectInventoryCombatEquipment(inventory) {
  if (!validateInventory(inventory)) return null;

  const bonuses = equipmentBonuses(inventory);
  return Object.freeze({
    weaponId: inventory.equipment.weapon,
    armorId: inventory.equipment.armor,
    attackBonus: bonuses.attack,
    defenseBonus: bonuses.defense,
    consumables: Object.freeze({
      herb: inventory.items.herb ?? 0
    })
  });
}

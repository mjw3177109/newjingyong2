import { projectInventoryCombatEquipment } from "./inventory-combat-projection.js";

// Convert validated original-demo inventory into the existing controller input.
// Damage baseline belongs to the original HTML5 demo engine, not the source SWF.
const BASE_DEMO_DAMAGE = 12;
const MAX_TARGET_ID_LENGTH = 80;

export function createInventoryCombatTurnInput(inventory, targetId) {
  if (
    typeof targetId !== "string" ||
    targetId.trim().length === 0 ||
    targetId.length > MAX_TARGET_ID_LENGTH
  ) {
    return null;
  }

  const equipment = projectInventoryCombatEquipment(inventory);
  if (!equipment) return null;

  return Object.freeze({
    targetId,
    damage: BASE_DEMO_DAMAGE + equipment.attackBonus
  });
}

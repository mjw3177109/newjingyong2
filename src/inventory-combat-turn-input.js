import { projectInventoryCombatEquipment } from "./inventory-combat-projection.js";

// The current original-demo multi-enemy controller accepts { targetId, damage }.
// Its unarmed baseline is 12 (see engine.js attackDamage); inventory bonuses are
// catalog-derived and validated here, never supplied by the UI.
const BASE_DEMO_DAMAGE = 12;

export function createInventoryCombatTurnInput(inventory, targetId) {
  if (typeof targetId !== "string" || targetId.length === 0 || targetId.length > 80) return null;
  const equipment = projectInventoryCombatEquipment(inventory);
  if (!equipment) return null;

  return Object.freeze({
    targetId,
    damage: BASE_DEMO_DAMAGE + equipment.attackBonus
  });
}

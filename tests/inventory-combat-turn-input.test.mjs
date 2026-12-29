import test from "node:test";
import assert from "node:assert/strict";
import { emptyInventory, equipItem } from "../src/inventory-system.js";
import { createInventoryCombatTurnInput } from "../src/inventory-combat-turn-input.js";

function equipped(id) {
  const result = equipItem(emptyInventory(), id);
  assert.equal(result.ok, true);
  return result.inventory;
}

test("unarmed original-demo baseline maps to a valid combat turn input", () => {
  assert.deepEqual(
    createInventoryCombatTurnInput(emptyInventory(), "enemy-a"),
    { targetId: "enemy-a", damage: 12 }
  );
});

test("catalog-derived weapon bonuses remain distinct in controller damage input", () => {
  assert.equal(createInventoryCombatTurnInput(equipped("bamboo_sword"), "enemy-a").damage, 15);
  assert.equal(createInventoryCombatTurnInput(equipped("iron_sword"), "enemy-a").damage, 17);
});

test("forged inventory and invalid target identifiers fail closed", () => {
  const forged = {
    ...emptyInventory(),
    equipment: { weapon: "iron_sword", armor: null }
  };
  assert.equal(createInventoryCombatTurnInput(forged, "enemy-a"), null);
  assert.equal(createInventoryCombatTurnInput(emptyInventory(), ""), null);
  assert.equal(createInventoryCombatTurnInput(emptyInventory(), "   "), null);
  assert.equal(createInventoryCombatTurnInput(emptyInventory(), "x".repeat(81)), null);
  assert.equal(createInventoryCombatTurnInput(emptyInventory(), null), null);
});

test("combat input is immutable and does not mutate inventory", () => {
  const inventory = equipped("iron_sword");
  const before = structuredClone(inventory);
  const input = createInventoryCombatTurnInput(inventory, "enemy-b");
  assert.equal(Object.isFrozen(input), true);
  assert.deepEqual(inventory, before);
});

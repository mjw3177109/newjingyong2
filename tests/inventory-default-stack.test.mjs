import test from "node:test";
import assert from "node:assert/strict";
import { emptyInventory, validateInventory, addItem, equipItem } from "../src/inventory-system.js";

test("equipment without an explicit stack field defaults to one owned item", () => {
  const inventory = emptyInventory();
  assert.equal(addItem(inventory, "bamboo_sword", 1), inventory);
  assert.equal(addItem(inventory, "cloth_vest", 1), inventory);
  assert.equal(validateInventory({
    ...inventory,
    items: { ...inventory.items, bamboo_sword: 2 }
  }), false);
  assert.equal(validateInventory({
    ...inventory,
    items: { ...inventory.items, cloth_vest: 2 }
  }), false);
});

test("equipped gear can be returned only when its default stack has room", () => {
  const inventory = {
    items: { herb: 1, bamboo_sword: 1, iron_sword: 1, cloth_vest: 1 },
    equipment: { weapon: "bamboo_sword", armor: null }
  };
  const result = equipItem(inventory, "iron_sword");
  assert.equal(result.ok, true);
  assert.equal(result.inventory.items.bamboo_sword, 1);
  assert.equal(result.inventory.equipment.weapon, "iron_sword");
});

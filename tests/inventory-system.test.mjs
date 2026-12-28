import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyInventory, validateInventory, addItem, equipItem, useHerb, equipmentBonuses
} from "../src/inventory-system.js";

test("original demo inventory starts with bounded items and empty equipment", () => {
  const inventory = emptyInventory();
  assert.equal(validateInventory(inventory), true);
  assert.deepEqual(equipmentBonuses(inventory), { attack: 0, defense: 0 });
});

test("item pickup rejects unknown ids, invalid quantities, and stack overflow", () => {
  const inventory = emptyInventory();
  assert.equal(addItem(inventory, "unknown"), inventory);
  assert.equal(addItem(inventory, "herb", 0), inventory);
  assert.equal(addItem(inventory, "herb", 99), inventory);
  assert.equal(addItem(inventory, "herb", 2).items.herb, 3);
});

test("equipping consumes one owned item and swapping returns old gear", () => {
  let inventory = emptyInventory();
  const equipped = equipItem(inventory, "bamboo_sword");
  assert.equal(equipped.ok, true);
  inventory = equipped.inventory;
  assert.equal(inventory.equipment.weapon, "bamboo_sword");
  assert.equal(inventory.items.bamboo_sword, 0);
  const repeated = equipItem(inventory, "bamboo_sword");
  assert.equal(repeated.ok, false);
  assert.equal(repeated.inventory, inventory);
  const swapped = equipItem(inventory, "iron_sword");
  assert.equal(swapped.ok, true);
  assert.equal(swapped.inventory.items.iron_sword, 0);
  assert.equal(swapped.inventory.items.bamboo_sword, 1);
  assert.deepEqual(equipmentBonuses(swapped.inventory), { attack: 5, defense: 0 });
});

test("equipping unavailable or wrong-slot items is rejected without mutation", () => {
  const inventory = emptyInventory();
  assert.equal(equipItem(inventory, "herb").ok, false);
  assert.equal(equipItem({ ...inventory, items: { ...inventory.items, cloth_vest: 0 } }, "cloth_vest").ok, false);
});

test("herbs heal up to max HP and are consumed only on a valid use", () => {
  const inventory = emptyInventory();
  const healed = useHerb(inventory, 24, 30);
  assert.equal(healed.ok, true);
  assert.equal(healed.hp, 30);
  assert.equal(healed.inventory.items.herb, 0);
  assert.equal(useHerb(inventory, 30, 30).ok, false);
  assert.equal(useHerb({ ...inventory, items: { ...inventory.items, herb: 0 } }, 10).ok, false);
});

test("inventory validator rejects malformed counts and equipment slots", () => {
  const inventory = emptyInventory();
  assert.equal(validateInventory({ ...inventory, items: { ...inventory.items, herb: -1 } }), false);
  assert.equal(validateInventory({ ...inventory, equipment: { weapon: "cloth_vest", armor: null } }), false);
  assert.equal(validateInventory({ ...inventory, items: { ...inventory.items, forged: 1 } }), false);
});

test("equipment swap fails closed when returning old gear would overflow its stack", () => {
  const inventory = {
    items: { herb: 1, bamboo_sword: 1, cloth_vest: 99 },
    equipment: { weapon: "bamboo_sword", armor: null }
  };
  const result = equipItem(inventory, "bamboo_sword");
  assert.equal(result.ok, false);
  assert.equal(result.inventory, inventory);
});

test("prototype property names are not accepted as item identifiers", () => {
  const inventory = emptyInventory();
  assert.equal(addItem(inventory, "toString"), inventory);
  assert.equal(equipItem(inventory, "constructor").ok, false);
});

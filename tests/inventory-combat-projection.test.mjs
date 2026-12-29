import test from "node:test";
import assert from "node:assert/strict";
import { emptyInventory, equipItem, validateInventory } from "../src/inventory-system.js";
import { projectInventoryCombatEquipment } from "../src/inventory-combat-projection.js";

test("projection preserves catalog-derived weapon and armor bonuses without inventing damage formulas", () => {
  let inventory = emptyInventory();
  inventory = equipItem(inventory, "bamboo_sword").inventory;
  inventory = equipItem(inventory, "cloth_vest").inventory;

  assert.deepEqual(projectInventoryCombatEquipment(inventory), {
    weaponId: "bamboo_sword",
    armorId: "cloth_vest",
    attackBonus: 3,
    defenseBonus: 2,
    consumables: { herb: 1 }
  });
});

test("projection reports the distinct iron sword catalog bonus", () => {
  let inventory = emptyInventory();
  inventory = equipItem(inventory, "iron_sword").inventory;

  const projection = projectInventoryCombatEquipment(inventory);
  assert.equal(projection.attackBonus, 5);
  assert.equal(projection.defenseBonus, 0);
  assert.equal(projection.weaponId, "iron_sword");
});

test("projection rejects forged inventory rather than trusting caller-supplied stats", () => {
  const inventory = emptyInventory();
  const forged = {
    ...inventory,
    items: { ...inventory.items, iron_sword: 99 }
  };
  assert.equal(projectInventoryCombatEquipment(forged), null);
  assert.equal(projectInventoryCombatEquipment({
    ...inventory,
    equipment: { weapon: "iron_sword", armor: null }
  }), null);
});

test("equipped gear counts toward its catalog ownership limit", () => {
  const inventory = emptyInventory();
  const duplicated = {
    ...inventory,
    equipment: { weapon: "iron_sword", armor: null }
  };
  assert.equal(validateInventory(duplicated), false);
  assert.equal(projectInventoryCombatEquipment(duplicated), null);

  const legitimatelyEquipped = equipItem(inventory, "iron_sword").inventory;
  assert.equal(validateInventory(legitimatelyEquipped), true);
  assert.equal(projectInventoryCombatEquipment(legitimatelyEquipped).attackBonus, 5);
});

test("projection is detached and immutable", () => {
  const inventory = emptyInventory();
  const projection = projectInventoryCombatEquipment(inventory);
  assert.ok(Object.isFrozen(projection));
  assert.ok(Object.isFrozen(projection.consumables));
  assert.equal(projection.consumables.herb, 1);
  assert.equal(inventory.items.herb, 1);
  assert.equal(inventory.equipment.weapon, null);
});

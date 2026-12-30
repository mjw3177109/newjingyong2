import test from "node:test";
import assert from "node:assert/strict";
import { WORLD, initialState, move, interact, collectHerb, encodeSave, safeLoad, persistSave } from "../src/game-state.js";
import { equipItem, useHerb, equipmentBonuses, validateInventory } from "../src/inventory-system.js";
import { createDemoCombatState, resolveDemoCombatAction } from "../src/combat-system.js";

test("movement is one legal tile and respects map bounds/obstacles", () => {
  const s = initialState();
  assert.equal(move(s, -2, 0), s);
  assert.deepEqual(move(s, -1, 0).player, { x: 0, y: 2, hp: 30 });
  assert.equal(move(s, 0, -1).player.y, 1);
  assert.equal(move(s, 1, 0).player.x, 2);
  assert.equal(move({ ...s, player: { x: 3, y: 2, hp: 30 } }, 1, 0).player.x, 3);
});
test("quest can only be accepted beside the demo keeper", () => {
  assert.equal(interact(initialState()).quest, "unstarted");
  assert.equal(interact({ ...initialState(), player: { x: 6, y: 2, hp: 30 } }).quest, "active");
});
test("demo basket reward enters inventory exactly once", () => {
  let s = { ...initialState(), quest: "active", metKeeper: true, player: { x: 8, y: 4, hp: 30 } };
  s = collectHerb(s);
  assert.equal(s.quest, "completed");
  assert.equal(s.herbs, 2);
  assert.equal(s.silver, 17);
  assert.equal(s.inventory.items.herb, 2);
  assert.equal(collectHerb(s), s);
});
test("equipment affects derived stats and consumable heals", () => {
  const a = equipItem(initialState().inventory, "iron_sword");
  assert.equal(a.ok, true);
  assert.equal(a.inventory.equipment.weapon, "iron_sword");
  assert.deepEqual(equipmentBonuses(a.inventory), { attack: 5, defense: 0 });
  const b = equipItem(a.inventory, "cloth_vest");
  assert.equal(b.ok, true);
  assert.deepEqual(equipmentBonuses(b.inventory), { attack: 5, defense: 2 });
  const h = useHerb(b.inventory, 20, 30);
  assert.equal(h.ok, true);
  assert.equal(h.hp, 30);
  assert.equal(h.inventory.items.herb, 0);
  assert.equal(useHerb(h.inventory, 30, 30).ok, false);
});
test("v2 save persists inventory and v1 save migrates legacy herbs without granting demo gear", () => {
  let s = initialState();
  s = { ...s, inventory: equipItem(s.inventory, "iron_sword").inventory };
  assert.deepEqual(safeLoad(encodeSave(s)), s);
  const old = { ...initialState(), herbs: 3 };
  delete old.inventory;
  const migrated = safeLoad(JSON.stringify({ version: 1, state: old }));
  assert.ok(migrated);
  assert.deepEqual(migrated.inventory, { items: { herb: 3 }, equipment: { weapon: null, armor: null } });
  assert.equal(validateInventory(migrated.inventory), true);
  assert.equal(safeLoad(JSON.stringify({ version: 1, state: { ...old, herbs: 100 } })), null);
});
test("save validation rejects malformed inventory and invalid world state", () => {
  const s = initialState();
  assert.deepEqual(safeLoad(encodeSave(s)), s);
  assert.equal(safeLoad("{"), null);
  const bad = p => JSON.stringify({ version: 2, state: { ...s, ...p } });
  assert.equal(safeLoad(bad({ player: { x: 99, y: 0, hp: 30 } })), null);
  assert.equal(safeLoad(bad({ player: { x: 1, y: 2, hp: 31 } })), null);
  assert.equal(safeLoad(bad({ player: { x: 4, y: 2, hp: 30 } })), null);
  assert.equal(safeLoad(bad({ metKeeper: "false" })), null);
  assert.equal(safeLoad(bad({ quest: "active" })), null);
  assert.equal(safeLoad(bad({ message: null })), null);
  assert.equal(safeLoad(bad({ inventory: { items: { bamboo_sword: 2 }, equipment: { weapon: null, armor: null } } })), null);
});
test("world dimensions are stable", () => {
  assert.equal(WORLD.width, 10);
  assert.equal(WORLD.height, 6);
});
test("v2 load normalizes the legacy herb counter from authoritative inventory", () => {
  const s = { ...initialState(), herbs: 2, inventory: { ...initialState().inventory, items: { ...initialState().inventory.items, herb: 1 } } };
  const loaded = safeLoad(encodeSave(s));
  assert.ok(loaded);
  assert.equal(loaded.herbs, 1);
  assert.equal(loaded.inventory.items.herb, 1);
});
test("active and victory demo combat snapshots survive v2 save/load; contradictory snapshots are rejected", () => {
  const base = initialState();
  const active = { ...base, combat: createDemoCombatState() };
  assert.deepEqual(safeLoad(encodeSave(active)), active);

  const equipped = equipItem(base.inventory, "iron_sword");
  const game = { ...base, inventory: equipped.inventory };
  const nearVictory = { ...createDemoCombatState(), enemy: { id: "practice-raider", hp: 17, maxHp: 24 } };
  const turn = resolveDemoCombatAction(game, nearVictory, "attack");
  assert.equal(turn.outcome, "victory");
  const victory = { ...turn.game, combat: turn.combat };
  assert.deepEqual(safeLoad(encodeSave(victory)), victory);

  const invalid = { ...victory, combat: { ...victory.combat, status: "active" } };
  assert.equal(safeLoad(encodeSave(invalid)), null);

  const fragile = { ...base, player: { ...base.player, hp: 1 } };
  const defeatTurn = resolveDemoCombatAction(fragile, createDemoCombatState(), "attack");
  assert.equal(defeatTurn.outcome, "defeat");
  const defeat = { ...defeatTurn.game, combat: defeatTurn.combat };
  assert.deepEqual(safeLoad(encodeSave(defeat)), defeat);

  const invalidDefeat = { ...defeat, combat: { ...defeat.combat, status: "active" } };
  assert.equal(safeLoad(encodeSave(invalidDefeat)), null);
});

test("combat save persistence succeeds only when storage accepts the complete snapshot", () => {
  const state = { ...initialState(), combat: createDemoCombatState() };
  const storage = {
    key: null,
    value: null,
    setItem(key, value) { this.key = key; this.value = value; }
  };
  assert.equal(persistSave(storage, state), true);
  assert.equal(storage.key, "jianghu-demo-v1");
  assert.deepEqual(safeLoad(storage.value), state);

  const failingStorage = { setItem() { throw new Error("quota exceeded"); } };
  assert.equal(persistSave(failingStorage, state), false);
  assert.equal(persistSave(null, state), false);
  assert.equal(persistSave({ get setItem() { throw new Error("blocked"); } }, state), false);
});

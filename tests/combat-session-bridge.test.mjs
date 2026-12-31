import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/game-state.js";
import { equipItem } from "../src/inventory-system.js";
import { INVENTORY_SESSION_KEY, decodeInventorySession } from "../src/inventory-session-codec.js";
import { startCombatSession, applyCombatSessionAction, restoreCombatSession } from "../src/combat-session-bridge.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

test("combat start and turns commit through the inventory session key and restore together", () => {
  const storage = memoryStorage();
  const equipped = equipItem(initialState().inventory, "iron_sword");
  const state = { ...initialState(), inventory: equipped.inventory, combat: null };
  const started = startCombatSession(storage, state);
  assert.equal(started.ok, true);
  assert.equal(storage.getItem(INVENTORY_SESSION_KEY) !== null, true);

  const turned = applyCombatSessionAction(storage, started.state, "attack");
  assert.equal(turned.ok, true);
  assert.equal(turned.state.combat.turns, 1);
  assert.equal(turned.state.combat.enemy.hp, 7);

  const decoded = decodeInventorySession(storage.getItem(INVENTORY_SESSION_KEY));
  assert.equal(decoded.combat.turns, 1);
  assert.equal(decoded.inventory.equipment.weapon, "iron_sword");
  const restored = restoreCombatSession(storage, initialState());
  assert.equal(restored.combat.turns, 1);
  assert.equal(restored.combat.enemy.hp, 7);
});

test("failed unified-session write leaves the last committed combat state unchanged", () => {
  const storage = memoryStorage();
  const started = startCombatSession(storage, { ...initialState(), combat: null });
  assert.equal(started.ok, true);
  const before = storage.getItem(INVENTORY_SESSION_KEY);
  const failing = { getItem: storage.getItem, setItem() { throw new DOMException("quota", "QuotaExceededError"); } };
  const result = applyCombatSessionAction(failing, started.state, "attack");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "storage");
  assert.equal(result.state, started.state);
  assert.equal(storage.getItem(INVENTORY_SESSION_KEY), before);
});

test("invalid and repeated terminal actions are rejected without a new checkpoint", () => {
  const storage = memoryStorage();
  const started = startCombatSession(storage, { ...initialState(), combat: null });
  const noAction = applyCombatSessionAction(storage, started.state, "cast-unknown");
  assert.equal(noAction.ok, false);
  assert.equal(noAction.state, started.state);
  assert.equal(startCombatSession(storage, started.state).ok, false);
});

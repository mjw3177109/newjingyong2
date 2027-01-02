import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/game-state.js";
import { equipItem } from "../src/inventory-system.js";
import { INVENTORY_SESSION_KEY, decodeInventorySession } from "../src/inventory-session-codec.js";
import { DEMO_COMBAT_VICTORY_SILVER, startCombatSession, applyCombatSessionAction, restoreCombatSession } from "../src/combat-session-bridge.js";
import { createCanvasUnifiedSession } from "../src/canvas-unified-session.js";
import { UNIFIED_SESSION_KEY, restoreUnifiedSession } from "../src/unified-session-store.js";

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

test("victory reward is committed once with the unified session and cannot be farmed after reload", () => {
  const storage = memoryStorage();
  const initial = initialState();
  const session = createCanvasUnifiedSession(storage, initial);
  const restored = session.restore();
  const started = startCombatSession(storage, restored, session.persist);
  assert.equal(started.ok, true);
  const first = applyCombatSessionAction(storage, started.state, "attack", session.persist);
  assert.equal(first.ok, true);
  const victory = applyCombatSessionAction(storage, first.state, "attack", session.persist);
  assert.equal(victory.ok, true);
  assert.equal(victory.outcome, "victory");
  assert.equal(victory.rewardSilver, DEMO_COMBAT_VICTORY_SILVER);
  assert.equal(victory.state.silver, initial.silver + DEMO_COMBAT_VICTORY_SILVER);
  assert.equal(victory.state.combat.rewardClaimed, true);
  const saved = restoreUnifiedSession(storage);
  assert.equal(saved.inventoryState.silver, initial.silver + DEMO_COMBAT_VICTORY_SILVER);
  assert.equal(saved.inventoryState.combat.rewardClaimed, true);
  assert.ok(storage.getItem(UNIFIED_SESSION_KEY));
  const afterReload = createCanvasUnifiedSession(storage, initial).restore();
  assert.equal(afterReload.silver, initial.silver + DEMO_COMBAT_VICTORY_SILVER);
  assert.match(afterReload.message, /获得 8 两银子/);
  assert.equal(startCombatSession(storage, afterReload).ok, false);
  const replay = applyCombatSessionAction(storage, afterReload, "attack");
  assert.equal(replay.ok, false);
  assert.equal(replay.state.silver, initial.silver + DEMO_COMBAT_VICTORY_SILVER);
});

test("failed unified-session victory write does not grant silver or mark reward claimed", () => {
  const storage = memoryStorage();
  const initial = initialState();
  const session = createCanvasUnifiedSession(storage, initial);
  const started = startCombatSession(storage, session.restore(), session.persist);
  const first = applyCombatSessionAction(storage, started.state, "attack", session.persist);
  const before = storage.getItem(UNIFIED_SESSION_KEY);
  const failingPersist = () => { throw new DOMException("quota", "QuotaExceededError"); };
  const result = applyCombatSessionAction(storage, first.state, "attack", failingPersist);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "storage");
  assert.equal(result.state, first.state);
  assert.equal(result.state.silver, initial.silver);
  assert.equal(storage.getItem(UNIFIED_SESSION_KEY), before);
});
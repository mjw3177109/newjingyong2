import test from "node:test";
import assert from "node:assert/strict";
import { initialState, move } from "../src/game-state.js";
import { INVENTORY_SESSION_KEY, persistInventorySession } from "../src/inventory-session-codec.js";
import { UNIFIED_SESSION_KEY, restoreUnifiedSession } from "../src/unified-session-store.js";
import { createCanvasUnifiedSession } from "../src/canvas-unified-session.js";
import { startCombatSession, applyCombatSessionAction } from "../src/combat-session-bridge.js";

function memoryStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test("Canvas migration copies a legacy inventory/combat snapshot to the unified key without deleting legacy data", () => {
  const storage = memoryStorage();
  const state = initialState();
  persistInventorySession(storage, state);
  const runtime = createCanvasUnifiedSession(storage, initialState());
  assert.deepEqual(runtime.restore(), state);
  assert.ok(storage.getItem(UNIFIED_SESSION_KEY));
  assert.ok(storage.getItem(INVENTORY_SESSION_KEY));
  assert.equal(restoreUnifiedSession(storage).inventoryState.quest, "unstarted");
});

test("movement and quest state persist in the same authoritative envelope", () => {
  const storage = memoryStorage();
  const runtime = createCanvasUnifiedSession(storage, initialState());
  let state = runtime.restore();
  state = move(state, 1, 0);
  runtime.persist(state);
  const saved = restoreUnifiedSession(storage);
  assert.equal(saved.inventoryState.player.x, 2);
  assert.equal(saved.worldProgress.steps, 1);
  assert.equal(saved.worldProgress.questStage, "not-started");
});

test("combat bridge can persist through the unified Canvas adapter", () => {
  const storage = memoryStorage();
  const runtime = createCanvasUnifiedSession(storage, initialState());
  const state = runtime.restore();
  const started = startCombatSession(storage, state, runtime.persist);
  assert.equal(started.ok, true);
  const turned = applyCombatSessionAction(storage, started.state, "attack", runtime.persist);
  assert.equal(turned.ok, true);
  const saved = restoreUnifiedSession(storage);
  assert.equal(saved.inventoryState.combat.turns, 1);
  assert.ok(saved.inventoryState.combat.enemy.hp > 0 && saved.inventoryState.combat.enemy.hp < 24);
});

test("corrupt unified data fails closed instead of silently falling back to legacy data", () => {
  const storage = memoryStorage();
  persistInventorySession(storage, initialState());
  storage.setItem(UNIFIED_SESSION_KEY, "{broken");
  const runtime = createCanvasUnifiedSession(storage, initialState());
  assert.deepEqual(runtime.restore(), initialState());
  assert.equal(restoreUnifiedSession(storage), null);
});

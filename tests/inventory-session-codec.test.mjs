import test from "node:test";
import assert from "node:assert/strict";
import { initialState, move } from "../src/game-state.js";
import { equipItem } from "../src/inventory-system.js";
import {
  INVENTORY_SESSION_KEY,
  encodeInventorySession,
  decodeInventorySession,
  persistInventorySession,
  restoreInventorySession
} from "../src/inventory-session-codec.js";

function storage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    values,
    writes: 0,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { this.writes += 1; values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
}

test("inventory session codec round-trips player, quest, inventory and equipment", () => {
  let state = move(initialState(), 1, 0);
  const equipped = equipItem(state.inventory, "iron_sword");
  state = {
    ...state,
    inventory: equipped.inventory,
    metKeeper: true,
    quest: "active",
    player: { ...state.player, hp: 19 }
  };
  const decoded = decodeInventorySession(encodeInventorySession(state));
  assert.deepEqual(decoded, state);
});

test("inventory session rejects malformed and unsupported envelopes", () => {
  assert.equal(decodeInventorySession("{broken"), null);
  assert.equal(decodeInventorySession(JSON.stringify({ version: 2, kind: "inventory-world-session" })), null);
  assert.throws(() => encodeInventorySession({ player: null }), /invalid inventory session state/);
});

test("persist writes the complete inventory session with one storage operation", () => {
  const store = storage();
  const state = initialState();
  assert.equal(persistInventorySession(store, state), true);
  assert.equal(store.writes, 1);
  assert.deepEqual(decodeInventorySession(store.values.get(INVENTORY_SESSION_KEY)), state);
});

test("legacy V2 save migrates once and retires its old key after commit", () => {
  const state = { ...initialState(), metKeeper: true, quest: "active" };
  const store = storage({ "jianghu-demo-v1": JSON.stringify({ version: 2, state }) });
  const restored = restoreInventorySession(store, initialState());
  assert.deepEqual(restored, state);
  assert.equal(store.writes, 1);
  assert.equal(store.values.has("jianghu-demo-v1"), false);
  assert.ok(store.values.has(INVENTORY_SESSION_KEY));
  const again = restoreInventorySession(store, initialState());
  assert.deepEqual(again, state);
  assert.equal(store.writes, 1);
});

test("failed migration leaves the legacy save available", () => {
  const state = initialState();
  const store = storage({ "jianghu-demo-v1": JSON.stringify({ version: 2, state }) });
  store.setItem = () => { throw new Error("quota"); };
  assert.deepEqual(restoreInventorySession(store, initialState()), state);
  assert.ok(store.values.has("jianghu-demo-v1"));
  assert.equal(store.values.has(INVENTORY_SESSION_KEY), false);
});

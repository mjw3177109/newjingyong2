import test from "node:test";
import assert from "node:assert/strict";
import {
  UNIFIED_SESSION_KEY,
  encodeUnifiedSession,
  decodeUnifiedSession,
  persistUnifiedSession,
  restoreUnifiedSession
} from "../src/unified-session-store.js";

const candidate = () => ({
  schemaVersion: 1,
  kind: "jianghu-session-candidate",
  inventoryState: {
    player: { x: 3, y: 2, hp: 21 },
    silver: 12,
    herbs: 2,
    inventory: {
      items: { herb: 2, bamboo_sword: 1, iron_sword: 1, cloth_vest: 1 },
      equipment: { weapon: null, armor: null }
    },
    metKeeper: true,
    quest: "active",
    message: "原创演示状态"
  },
  worldProgress: { steps: 17, message: "demo", questStage: "item-found" }
});

function memoryStorage({ silentDrop = false, failWrite = false } = {}) {
  const values = new Map();
  let writes = 0;
  return {
    values,
    get writes() { return writes; },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      writes += 1;
      if (failWrite) throw new Error("quota");
      if (!silentDrop) values.set(key, String(value));
    }
  };
}

test("unified session persists a canonical game state and world progress in one verified write", () => {
  const storage = memoryStorage();
  const value = candidate();
  assert.equal(persistUnifiedSession(storage, value), true);
  assert.equal(storage.writes, 1);
  assert.deepEqual(restoreUnifiedSession(storage), value);
  assert.equal(restoreUnifiedSession(storage).worldProgress.questStage, "item-found");
});

test("encoding rejects an incomplete or unknown quest envelope", () => {
  assert.throws(() => encodeUnifiedSession({ ...candidate(), worldProgress: { steps: 1 } }), /invalid/);
  assert.throws(() => encodeUnifiedSession({ ...candidate(), schemaVersion: 2 }), /invalid/);
});

test("encoding and restore reject shallow but invalid inventory state", () => {
  const invalid = candidate();
  invalid.inventoryState = { player: {}, inventory: {}, quest: "active" };
  assert.throws(() => encodeUnifiedSession(invalid), /invalid/);
  assert.equal(decodeUnifiedSession(JSON.stringify(invalid)), null);
});

test("restore rejects invalid item counts and inconsistent legacy counters", () => {
  const invalid = candidate();
  invalid.inventoryState.inventory.items.herb = 1000;
  assert.equal(decodeUnifiedSession(JSON.stringify(invalid)), null);
  const mismatch = candidate();
  mismatch.inventoryState.herbs = 1;
  assert.equal(decodeUnifiedSession(JSON.stringify(mismatch)), null);
});

test("decode fails closed for malformed or corrupted storage", () => {
  assert.equal(decodeUnifiedSession("{"), null);
  assert.equal(decodeUnifiedSession(JSON.stringify({
    ...candidate(),
    worldProgress: { steps: -1, message: "", questStage: "unknown" }
  })), null);
  const storage = memoryStorage();
  storage.values.set(UNIFIED_SESSION_KEY, "{broken");
  assert.equal(restoreUnifiedSession(storage), null);
});

test("storage quota failure does not report a committed session", () => {
  const storage = memoryStorage({ failWrite: true });
  assert.throws(() => persistUnifiedSession(storage, candidate()), /quota/);
  assert.equal(restoreUnifiedSession(storage), null);
});

test("silent storage write loss is detected by exact read-back", () => {
  const storage = memoryStorage({ silentDrop: true });
  assert.throws(() => persistUnifiedSession(storage, candidate()), /could not be verified/);
  assert.equal(storage.writes, 1);
  assert.equal(restoreUnifiedSession(storage), null);
});

test("restore returns null when storage access is unavailable or throws", () => {
  assert.equal(restoreUnifiedSession(null), null);
  assert.equal(restoreUnifiedSession({ getItem() { throw new Error("denied"); } }), null);
});

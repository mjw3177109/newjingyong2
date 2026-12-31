import test from "node:test";
import assert from "node:assert/strict";
import { createWorldState } from "../src/world.js";
import { createInteractionState } from "../src/interaction.js";
import { createWorldSession, WORLD_SESSION_KEY } from "../src/world-session.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    values
  };
}

test("world session round-trips position and quest state", () => {
  const storage = memoryStorage();
  const session = createWorldSession(storage);
  const world = { x: 3, y: 4, steps: 9 };
  const interaction = { quest: "item-found", message: "回去交还。" };
  assert.equal(session.save(world, interaction), true);
  assert.deepEqual(session.restore(), { world, interaction });
  assert.ok(storage.getItem(WORLD_SESSION_KEY));
});

test("world session rejects malformed and out-of-bounds snapshots", () => {
  const storage = memoryStorage();
  const session = createWorldSession(storage);
  storage.setItem(WORLD_SESSION_KEY, "{bad json");
  assert.equal(session.restore(), null);
  assert.equal(session.save({ x: 99, y: 0, steps: 1 }, createInteractionState()), false);
  assert.equal(session.save(createWorldState(), { quest: "unknown", message: "x" }), false);
});

test("storage failure is fail-closed and preserves the previous snapshot", () => {
  const storage = memoryStorage();
  const session = createWorldSession(storage);
  assert.equal(session.save(createWorldState(), createInteractionState()), true);
  const before = storage.getItem(WORLD_SESSION_KEY);
  storage.setItem = () => { throw new Error("quota exceeded"); };
  assert.equal(createWorldSession(storage).save({ x: 2, y: 2, steps: 1 }, createInteractionState()), false);
  assert.equal(storage.getItem(WORLD_SESSION_KEY), before);
});

test("unavailable storage never claims a successful save", () => {
  const session = createWorldSession(null);
  assert.equal(session.restore(), null);
  assert.equal(session.save(createWorldState(), createInteractionState()), false);
});

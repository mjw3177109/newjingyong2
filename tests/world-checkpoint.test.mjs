import test from "node:test";
import assert from "node:assert/strict";
import { WORLD_CHECKPOINT_KEY, restoreWorldCheckpoint, persistWorldCheckpoint } from "../src/world-checkpoint.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
    values
  };
}

test("world checkpoint restores player position and step count", () => {
  const storage = memoryStorage();
  const saved = { x: 4, y: 4, steps: 8 };
  persistWorldCheckpoint(storage, saved);
  assert.deepEqual(restoreWorldCheckpoint(storage), saved);
  assert.equal(JSON.parse(storage.values.get(WORLD_CHECKPOINT_KEY)).version, 1);
});

test("malformed and out-of-bounds world checkpoints fail closed", () => {
  const storage = memoryStorage();
  storage.setItem(WORLD_CHECKPOINT_KEY, "{broken");
  assert.deepEqual(restoreWorldCheckpoint(storage), { x: 1, y: 2, steps: 0 });
  storage.setItem(WORLD_CHECKPOINT_KEY, JSON.stringify({ version: 1, x: 99, y: 0, steps: 2 }));
  assert.deepEqual(restoreWorldCheckpoint(storage), { x: 1, y: 2, steps: 0 });
});

test("world checkpoint write failure is surfaced", () => {
  const storage = { setItem() { throw new Error("blocked"); } };
  assert.throws(() => persistWorldCheckpoint(storage, { x: 2, y: 2, steps: 1 }), /blocked/);
});

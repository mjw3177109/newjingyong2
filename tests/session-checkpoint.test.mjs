import test from "node:test";
import assert from "node:assert/strict";
import { SESSION_CHECKPOINT_KEY, restoreSessionCheckpoint, persistSessionCheckpoint } from "../src/session-checkpoint.js";
import { createWorldState } from "../src/world.js";
import { createInteractionState } from "../src/interaction.js";

function memoryStorage(seed = {}, failWrites = false) {
  const values = new Map(Object.entries(seed));
  let writes = 0;
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem(key, value) {
      writes++;
      if (failWrites) throw new Error("quota");
      values.set(key, value);
    },
    removeItem(key) { values.delete(key); },
    get writes() { return writes; },
    values
  };
}

test("session checkpoint commits world and quest in one storage write", () => {
  const storage = memoryStorage();
  const world = { x: 4, y: 4, steps: 8 };
  const interaction = { quest: "item-found" };
  persistSessionCheckpoint(storage, world, interaction);
  assert.equal(storage.writes, 1);
  assert.deepEqual(restoreSessionCheckpoint(storage), {
    world,
    interaction: { quest: "item-found", message: "你拾起了遗落的行囊。回去交还给行脚客吧。" }
  });
  assert.equal(JSON.parse(storage.values.get(SESSION_CHECKPOINT_KEY)).version, 1);
});

test("invalid unified session fails closed instead of mixing partial legacy state", () => {
  const storage = memoryStorage({
    [SESSION_CHECKPOINT_KEY]: JSON.stringify({ version: 1, world: { x: 99, y: 0, steps: 0 }, quest: "completed" })
  });
  assert.deepEqual(restoreSessionCheckpoint(storage), {
    world: createWorldState(),
    interaction: createInteractionState()
  });
});

test("legacy demo checkpoints are migrated to one unified checkpoint", () => {
  const storage = memoryStorage({
    "jianghu-demo-world-v1": JSON.stringify({ version: 1, x: 3, y: 2, steps: 5 }),
    "jianghu-demo-quest-v1": JSON.stringify({ version: 1, quest: "accepted" })
  });
  const restored = restoreSessionCheckpoint(storage);
  assert.deepEqual(restored.world, { x: 3, y: 2, steps: 5 });
  assert.equal(restored.interaction.quest, "accepted");
  assert.equal(storage.writes, 1);
  const unified = JSON.parse(storage.values.get(SESSION_CHECKPOINT_KEY));
  assert.deepEqual(unified.world, { x: 3, y: 2, steps: 5 });
  assert.equal(unified.quest, "accepted");
  assert.equal(storage.values.has("jianghu-demo-world-v1"), false);
  assert.equal(storage.values.has("jianghu-demo-quest-v1"), false);
});

test("legacy state remains readable when one-time migration write fails", () => {
  const storage = memoryStorage({
    "jianghu-demo-world-v1": JSON.stringify({ version: 1, x: 3, y: 2, steps: 5 }),
    "jianghu-demo-quest-v1": JSON.stringify({ version: 1, quest: "accepted" })
  }, true);
  const restored = restoreSessionCheckpoint(storage);
  assert.deepEqual(restored.world, { x: 3, y: 2, steps: 5 });
  assert.equal(restored.interaction.quest, "accepted");
  assert.equal(storage.writes, 1);
  assert.equal(storage.values.has(SESSION_CHECKPOINT_KEY), false);
});

test("storage write failure does not claim a session checkpoint was committed", () => {
  const storage = { setItem() { throw new Error("quota"); } };
  assert.throws(() => persistSessionCheckpoint(storage, { x: 2, y: 2, steps: 1 }, { quest: "accepted" }), /quota/);
});

test("legacy-key cleanup failure keeps the unified checkpoint authoritative", () => {
  const storage = memoryStorage({
    "jianghu-demo-world-v1": JSON.stringify({ version: 1, x: 3, y: 2, steps: 5 }),
    "jianghu-demo-quest-v1": JSON.stringify({ version: 1, quest: "accepted" })
  });
  storage.removeItem = () => { throw new Error("cleanup denied"); };

  const migrated = restoreSessionCheckpoint(storage);
  assert.deepEqual(migrated.world, { x: 3, y: 2, steps: 5 });
  assert.equal(migrated.interaction.quest, "accepted");
  assert.equal(storage.writes, 1);
  assert.ok(storage.values.has(SESSION_CHECKPOINT_KEY));
  assert.ok(storage.values.has("jianghu-demo-world-v1"));
  assert.ok(storage.values.has("jianghu-demo-quest-v1"));

  const restoredAgain = restoreSessionCheckpoint(storage);
  assert.deepEqual(restoredAgain.world, { x: 3, y: 2, steps: 5 });
  assert.equal(restoredAgain.interaction.quest, "accepted");
  assert.equal(storage.writes, 1, "a valid unified checkpoint must prevent legacy re-migration");
});

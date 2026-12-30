import test from "node:test";
import assert from "node:assert/strict";
import { createInteractionState, interactWorld, DEMO_NPC, DEMO_ITEM } from "../src/interaction.js";
import { QUEST_CHECKPOINT_KEY, restoreQuestCheckpoint, persistQuestCheckpoint } from "../src/quest-checkpoint.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
    values
  };
}

test("quest begins inactive and accepts only within one tile of the demo NPC", () => {
  const initial = createInteractionState();
  assert.equal(interactWorld(initial, { x: 1, y: 2 }).quest, "not-started");
  assert.equal(interactWorld(initial, { x: DEMO_NPC.x - 1, y: DEMO_NPC.y }).quest, "accepted");
});

test("quest item cannot be collected before accepting the task", () => {
  const result = interactWorld(createInteractionState(), DEMO_ITEM);
  assert.equal(result.quest, "not-started");
  assert.match(result.message, /没有可交互/);
});

test("accepted quest progresses through item collection and NPC turn-in", () => {
  const accepted = interactWorld(createInteractionState(), DEMO_NPC);
  const found = interactWorld(accepted, DEMO_ITEM);
  const completed = interactWorld(found, DEMO_NPC);
  assert.equal(found.quest, "item-found");
  assert.equal(completed.quest, "completed");
});

test("completed quest is idempotent and does not regress", () => {
  const completed = interactWorld(
    interactWorld(interactWorld(createInteractionState(), DEMO_NPC), DEMO_ITEM),
    DEMO_NPC
  );
  assert.equal(interactWorld(completed, DEMO_NPC).quest, "completed");
});

test("interaction does not mutate its input state", () => {
  const initial = createInteractionState();
  interactWorld(initial, DEMO_NPC);
  assert.deepEqual(initial, { quest: "not-started", message: "靠近茶摊行脚客后按“交互”。" });
});

test("quest checkpoint survives reload and restores the committed quest phase", () => {
  const storage = memoryStorage();
  const accepted = interactWorld(createInteractionState(), DEMO_NPC);
  persistQuestCheckpoint(storage, accepted);
  const restored = restoreQuestCheckpoint(storage);
  assert.equal(restored.quest, "accepted");
  assert.equal(JSON.parse(storage.values.get(QUEST_CHECKPOINT_KEY)).version, 1);
});

test("invalid or malformed checkpoints fail closed to a fresh quest", () => {
  const storage = memoryStorage();
  storage.setItem(QUEST_CHECKPOINT_KEY, "{broken");
  assert.equal(restoreQuestCheckpoint(storage).quest, "not-started");
  storage.setItem(QUEST_CHECKPOINT_KEY, JSON.stringify({ version: 1, quest: "unknown" }));
  assert.equal(restoreQuestCheckpoint(storage).quest, "not-started");
});

test("storage write failure is surfaced and does not claim persistence", () => {
  const storage = { setItem() { throw new Error("blocked"); } };
  const accepted = interactWorld(createInteractionState(), DEMO_NPC);
  assert.throws(() => persistQuestCheckpoint(storage, accepted), /blocked/);
});

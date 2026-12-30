import test from "node:test";
import assert from "node:assert/strict";
import { createInteractionState, interactWorld, DEMO_NPC, DEMO_ITEM } from "../src/interaction.js";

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

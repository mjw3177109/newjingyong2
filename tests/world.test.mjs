import test from "node:test";
import assert from "node:assert/strict";
import { createWorldState, moveWorld, WORLD } from "../src/world.js";

test("world starts at the documented original demo coordinate", () => {
  assert.deepEqual(createWorldState(), { x: 1, y: 2, steps: 0 });
});

test("movement updates position and step count", () => {
  const next = moveWorld(createWorldState(), "right");
  assert.deepEqual(next, { x: 2, y: 2, steps: 1 });
});

test("movement is bounded and blocked moves do not increment steps", () => {
  const edge = { x: WORLD.width - 1, y: 0, steps: 4 };
  assert.deepEqual(moveWorld(edge, "right"), edge);
  assert.deepEqual(moveWorld({ x: 0, y: 0, steps: 0 }, "up"), { x: 0, y: 0, steps: 0 });
});

test("unknown directions are safe no-ops and input is not mutated", () => {
  const before = createWorldState();
  assert.deepEqual(moveWorld(before, "teleport"), before);
  assert.deepEqual(before, { x: 1, y: 2, steps: 0 });
});

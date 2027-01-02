import test from "node:test";
import assert from "node:assert/strict";
import { encodeExplorationSession, decodeExplorationSession } from "../src/session.js";

const world = { x: 6, y: 1, steps: 9 };
const interaction = { quest: "item-found", message: "行囊已拾取。" };

test("exploration session round-trips position, step count and quest state", () => {
  const encoded = encodeExplorationSession(world, interaction);
  assert.ok(encoded);
  assert.deepEqual(decodeExplorationSession(encoded), { world, interaction });
});

test("session codec rejects invalid coordinates, quest states and oversized messages", () => {
  assert.equal(encodeExplorationSession({ ...world, x: 10 }, interaction), null);
  assert.equal(encodeExplorationSession(world, { ...interaction, quest: "unknown" }), null);
  assert.equal(encodeExplorationSession(world, { ...interaction, message: "x".repeat(241) }), null);
});

test("session decoder rejects malformed, oversized and unknown-field envelopes", () => {
  assert.equal(decodeExplorationSession("{"), null);
  assert.equal(decodeExplorationSession("x".repeat(4097)), null);
  assert.equal(decodeExplorationSession(JSON.stringify({ version: 1, world, interaction, extra: true })), null);
  assert.equal(decodeExplorationSession(JSON.stringify({ version: 2, world, interaction })), null);
});

test("decoded session is immutable and does not alias the encoded input", () => {
  const decoded = decodeExplorationSession(encodeExplorationSession(world, interaction));
  assert.ok(Object.isFrozen(decoded));
  assert.ok(Object.isFrozen(decoded.world));
  assert.ok(Object.isFrozen(decoded.interaction));
  assert.equal(decoded.world.x, 6);
});

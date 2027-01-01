import test from "node:test";
import assert from "node:assert/strict";
import {
  reconcileWorldInventorySnapshots,
  createUnifiedSessionCandidate
} from "../src/world-inventory-migration.js";

const world = (overrides = {}) => ({
  world: { x: 3, y: 2, steps: 17, ...(overrides.world || {}) },
  interaction: { quest: "accepted", message: "demo", ...(overrides.interaction || {}) }
});
const inventory = (overrides = {}) => ({
  ...overrides,
  player: { x: 3, y: 2, hp: 21, ...(overrides.player || {}) },
  quest: overrides.quest ?? "active",
  silver: overrides.silver ?? 12,
  inventory: overrides.inventory ?? { items: { herb: 2 }, equipment: { weapon: null, armor: null } }
});
const identityMap = ({ x, y }) => ({ x, y });

test("matching snapshots reconcile without mutating either source", () => {
  const w = world();
  const i = inventory();
  const result = reconcileWorldInventorySnapshots({
    worldSnapshot: w,
    inventoryState: i,
    mapWorldCoordinates: identityMap
  });
  assert.equal(result.status, "ready");
  assert.equal(result.state, i);
  assert.deepEqual(result.worldProgress, {
    steps: 17, message: "demo", questStage: "accepted"
  });
  assert.equal(w.interaction.quest, "accepted");
});

test("coordinate mapping must be explicit and coordinate conflicts fail closed", () => {
  assert.equal(reconcileWorldInventorySnapshots({
    worldSnapshot: world(), inventoryState: inventory()
  }).status, "coordinate-map-required");
  assert.equal(reconcileWorldInventorySnapshots({
    worldSnapshot: world(),
    inventoryState: inventory({ player: { x: 4 } }),
    mapWorldCoordinates: identityMap
  }).status, "coordinate-conflict");
});

test("item-found remains an exact world milestone in the sidecar", () => {
  const result = reconcileWorldInventorySnapshots({
    worldSnapshot: world({ interaction: { quest: "item-found" } }),
    inventoryState: inventory(),
    mapWorldCoordinates: identityMap
  });
  assert.equal(result.status, "ready");
  assert.equal(result.state.quest, "active");
  assert.equal(result.worldProgress.questStage, "item-found");
});

test("item-found cannot reconcile against a completed inventory quest", () => {
  const result = reconcileWorldInventorySnapshots({
    worldSnapshot: world({ interaction: { quest: "item-found" } }),
    inventoryState: inventory({ quest: "completed" }),
    mapWorldCoordinates: identityMap
  });
  assert.equal(result.status, "quest-conflict");
});

test("quest conflicts and invalid snapshots are rejected", () => {
  assert.equal(reconcileWorldInventorySnapshots({
    worldSnapshot: world({ interaction: { quest: "completed" } }),
    inventoryState: inventory(),
    mapWorldCoordinates: identityMap
  }).status, "quest-conflict");
  assert.equal(reconcileWorldInventorySnapshots({
    worldSnapshot: world({ world: { steps: -1 } }),
    inventoryState: inventory(),
    mapWorldCoordinates: identityMap
  }).status, "invalid-world");
});

test("single-source and missing-source states are explicit and read-only", () => {
  const i = inventory();
  assert.equal(reconcileWorldInventorySnapshots().status, "missing-both");
  assert.equal(reconcileWorldInventorySnapshots({ inventoryState: i }).status, "inventory-only");
  assert.equal(reconcileWorldInventorySnapshots({ worldSnapshot: world() }).status, "world-only");
});

test("unified session candidate round-trips the inventory and quest sidecar", () => {
  const source = {
    worldSnapshot: world({ interaction: { quest: "item-found", message: "herb recovered" } }),
    inventoryState: inventory(),
    mapWorldCoordinates: identityMap
  };
  const result = createUnifiedSessionCandidate(source);
  assert.equal(result.status, "candidate-ready");
  assert.equal(result.envelope.schemaVersion, 1);
  assert.equal(result.envelope.kind, "jianghu-session-candidate");
  const restored = JSON.parse(JSON.stringify(result.envelope));
  assert.deepEqual(restored.inventoryState, source.inventoryState);
  assert.deepEqual(restored.worldProgress, {
    steps: 17, message: "herb recovered", questStage: "item-found"
  });
  assert.equal(source.worldSnapshot.interaction.quest, "item-found");
});

test("candidate builder preserves reconciliation failures without writing", () => {
  const result = createUnifiedSessionCandidate({
    worldSnapshot: world(),
    inventoryState: inventory({ player: { x: 9 } }),
    mapWorldCoordinates: identityMap
  });
  assert.deepEqual(result, { status: "coordinate-conflict" });
});

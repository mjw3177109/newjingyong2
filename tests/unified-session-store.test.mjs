import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/game-state.js";
import { createDemoCombatState, resolveDemoCombatAction } from "../src/combat-system.js";
import {
  UNIFIED_SESSION_KEY, encodeUnifiedSession, decodeUnifiedSession,
  persistUnifiedSession, restoreUnifiedSession
} from "../src/unified-session-store.js";

function candidate(state = initialState()) {
  return {
    schemaVersion: 1,
    kind: "jianghu-session-candidate",
    inventoryState: state,
    worldProgress: { steps: 0, message: "demo", questStage: "not-started" }
  };
}
function storage({ drop = false, fail = false } = {}) {
  const values = new Map();
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      if (fail) throw new Error("quota");
      if (!drop) values.set(key, String(value));
    }
  };
}
function activeCombatState() {
  const state = { ...initialState(), combat: createDemoCombatState() };
  return resolveDemoCombatAction(state, state.combat, "attack").game
    ? (() => {
        const result = resolveDemoCombatAction(state, state.combat, "attack");
        return { ...result.game, combat: result.combat };
      })()
    : state;
}

test("one verified envelope preserves inventory, world progress and a valid active combat snapshot", () => {
  const state = activeCombatState();
  const envelope = candidate(state);
  const target = storage();
  assert.equal(persistUnifiedSession(target, envelope), true);
  assert.deepEqual(restoreUnifiedSession(target), envelope);
  assert.equal(restoreUnifiedSession(target).inventoryState.combat.turns, 1);
  assert.equal(restoreUnifiedSession(target).worldProgress.questStage, "not-started");
});

test("rejects malformed combat even when the surrounding inventory state is valid", () => {
  const invalid = candidate({ ...initialState(), combat: {
    version: 1, status: "active", turns: -1,
    enemy: { id: "practice-raider", hp: 24, maxHp: 24 }
  }});
  assert.throws(() => encodeUnifiedSession(invalid), /invalid/);
  assert.equal(decodeUnifiedSession(JSON.stringify(invalid)), null);
});

test("rejects inconsistent herb counters and invalid inventory state", () => {
  const mismatch = candidate({ ...initialState(), herbs: 2 });
  assert.throws(() => encodeUnifiedSession(mismatch), /invalid/);
  const invalid = candidate({ player: {}, inventory: {} });
  assert.throws(() => encodeUnifiedSession(invalid), /invalid/);
});

test("fails closed on malformed envelopes and unknown quest stages", () => {
  assert.equal(decodeUnifiedSession("{"), null);
  assert.equal(decodeUnifiedSession(JSON.stringify({
    ...candidate(), worldProgress: { steps: 0, message: "", questStage: "mystery" }
  })), null);
});

test("storage write must be readable byte-for-byte", () => {
  const target = storage({ drop: true });
  assert.throws(() => persistUnifiedSession(target, candidate()), /verified/);
  assert.equal(restoreUnifiedSession(target), null);
});

test("storage exceptions do not report a committed save", () => {
  assert.throws(() => persistUnifiedSession(storage({ fail: true }), candidate()), /quota/);
  assert.equal(restoreUnifiedSession(null), null);
});

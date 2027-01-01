import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/game-state.js";
import { createDemoCombatState, isValidDemoCombatSnapshot } from "../src/combat-system.js";

test("active combat requires living player and living enemy", () => {
  const game = initialState();
  const combat = createDemoCombatState();
  assert.equal(isValidDemoCombatSnapshot(game, combat), true);
  assert.equal(isValidDemoCombatSnapshot({ ...game, player: { ...game.player, hp: 0 } }, combat), false);
  assert.equal(isValidDemoCombatSnapshot(game, { ...combat, enemy: { ...combat.enemy, hp: 0 } }), false);
});

test("victory requires a living player and a defeated enemy after a resolved turn", () => {
  const game = initialState();
  const victory = { ...createDemoCombatState(), status: "victory", enemy: { id: "practice-raider", hp: 0, maxHp: 24 }, turns: 1 };
  assert.equal(isValidDemoCombatSnapshot(game, victory), true);
  assert.equal(isValidDemoCombatSnapshot(game, { ...victory, turns: 0 }), false);
  assert.equal(isValidDemoCombatSnapshot({ ...game, player: { ...game.player, hp: 0 } }, victory), false);
  assert.equal(isValidDemoCombatSnapshot(game, { ...victory, enemy: { ...victory.enemy, hp: 1 } }), false);
});

test("defeat requires a defeated player and a living enemy after a resolved turn", () => {
  const game = initialState();
  const defeat = { ...createDemoCombatState(), status: "defeat", enemy: { id: "practice-raider", hp: 10, maxHp: 24 }, turns: 2 };
  assert.equal(isValidDemoCombatSnapshot({ ...game, player: { ...game.player, hp: 0 } }, defeat), true);
  assert.equal(isValidDemoCombatSnapshot({ ...game, player: { ...game.player, hp: 0 } }, { ...defeat, turns: 0 }), false);
  assert.equal(isValidDemoCombatSnapshot(game, defeat), false);
  assert.equal(isValidDemoCombatSnapshot({ ...game, player: { ...game.player, hp: 0 } }, { ...defeat, enemy: { ...defeat.enemy, hp: 0 } }), false);
});

import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/game-state.js";
import { equipItem } from "../src/inventory-system.js";
import { createDemoCombatState, resolveDemoCombatAction } from "../src/combat-system.js";

test("unarmed attack uses the original demo baseline and enemy counterattacks", () => {
  const result = resolveDemoCombatAction(initialState(), createDemoCombatState(), "attack");
  assert.equal(result.damageDealt, 12);
  assert.equal(result.damageTaken, 7);
  assert.equal(result.game.player.hp, 23);
  assert.equal(result.combat.enemy.hp, 12);
  assert.equal(result.outcome, "active");
});

test("equipped weapon bonus changes actual demo combat damage", () => {
  const game = initialState();
  const equipped = equipItem(game.inventory, "iron_sword");
  const result = resolveDemoCombatAction({ ...game, inventory: equipped.inventory }, createDemoCombatState(), "attack");
  assert.equal(result.damageDealt, 17);
  assert.equal(result.combat.enemy.hp, 7);
});

test("equipped armor reduces enemy counterattack using validated catalog defense", () => {
  const game = initialState();
  const equipped = equipItem(game.inventory, "cloth_vest");
  const result = resolveDemoCombatAction({ ...game, inventory: equipped.inventory }, createDemoCombatState(), "attack");
  assert.equal(result.damageTaken, 5);
  assert.equal(result.game.player.hp, 25);
});

test("herb action consumes exactly one item, heals, then resolves enemy phase", () => {
  const game = { ...initialState(), player: { ...initialState().player, hp: 15 } };
  const result = resolveDemoCombatAction(game, createDemoCombatState(), "herb");
  assert.equal(result.game.player.hp, 18);
  assert.equal(result.game.inventory.items.herb, 0);
  assert.equal(result.damageDealt, 0);
  assert.equal(result.damageTaken, 7);
});

test("victory does not permit an enemy counterattack or a second action", () => {
  const game = initialState();
  const equipped = equipItem(game.inventory, "iron_sword");
  const combat = { ...createDemoCombatState(), enemy: { id: "practice-raider", hp: 17, maxHp: 24 } };
  const result = resolveDemoCombatAction({ ...game, inventory: equipped.inventory }, combat, "attack");
  assert.equal(result.outcome, "victory");
  assert.equal(result.combat.enemy.hp, 0);
  assert.equal(result.damageTaken, 0);
  assert.equal(resolveDemoCombatAction(result.game, result.combat, "attack"), null);
});

test("invalid inventory, unknown action and unavailable herb fail closed", () => {
  const game = initialState();
  const combat = createDemoCombatState();
  assert.equal(resolveDemoCombatAction({ ...game, inventory: { forged: true } }, combat, "attack"), null);
  assert.equal(resolveDemoCombatAction(game, combat, "damage=999"), null);
  const noHerb = { ...game, inventory: { ...game.inventory, items: { ...game.inventory.items, herb: 0 } } };
  assert.equal(resolveDemoCombatAction(noHerb, combat, "herb"), null);
});

test("combat transitions do not mutate input state and freeze returned snapshots", () => {
  const game = initialState();
  const combat = createDemoCombatState();
  const beforeGame = structuredClone(game);
  const result = resolveDemoCombatAction(game, combat, "attack");
  assert.deepEqual(game, beforeGame);
  assert.equal(combat.enemy.hp, 24);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.game.player), true);
  assert.equal(Object.isFrozen(result.combat.enemy), true);
});

test("combat terminal status must agree with both player and enemy HP", () => {
  const game = initialState();
  const active = createDemoCombatState();
  const impossibleStates = [
    { ...active, enemy: { ...active.enemy, hp: 0 }, status: "active" },
    { ...active, status: "victory" },
    { ...active, enemy: { ...active.enemy, hp: 0 }, status: "defeat" },
    { ...active, status: "defeat" },
    { ...active, status: "active" }
  ];
  for (const combat of impossibleStates) {
    assert.equal(resolveDemoCombatAction(game, combat, "attack"), null);
  }

  const defeatedPlayer = { ...game, player: { ...game.player, hp: 0 } };
  assert.equal(resolveDemoCombatAction(defeatedPlayer, active, "attack"), null);
  const validDefeat = { ...active, status: "defeat" };
  assert.equal(resolveDemoCombatAction(defeatedPlayer, validDefeat, "attack"), null);
});

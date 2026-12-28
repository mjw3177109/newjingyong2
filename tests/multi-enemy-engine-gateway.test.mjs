import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import {
  resolveMultiEnemyEngineAttack, resolveMultiEnemyEngineGuard,
  resolveMultiEnemyEngineDrink, resolveMultiEnemyEngineFlee,
  createMultiEnemyEncounterForState, canDrinkMultiEnemyPotion
} from '../src/multi-enemy-engine-gateway.js';

function state() {
  const value = initialState();
  value.quest = 'active';
  value.player.x = 18;
  value.player.y = 7;
  return value;
}
function encounter(hp = 100) {
  return createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp, maxHp: 100, attack: 2 },
    { id: 'scout', name: '山道斥候', hp: 20, maxHp: 20, attack: 3 }
  ]);
}

test('gateway derives attack damage from engine state and returns a validated save', () => {
  const current = state();
  const result = resolveMultiEnemyEngineAttack(current, encounter(), 'raider_a');
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.damageTaken, 5);
  assert.ok(result.save);
  assert.equal(current.player.hp, 100);
});

test('gateway rejects forged enemy identity, invalid target, dialogue and wrong position', () => {
  const current = state();
  const forged = createMultiEnemyEncounter([
    { id: 'raider_a', name: '伪造敌人', hp: 100, maxHp: 100, attack: 2 }
  ]);
  assert.equal(resolveMultiEnemyEngineAttack(current, forged, 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack(current, encounter(), 'missing'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, dialog: 'busy' }, encounter(), 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, player: { ...current.player, x: 5, y: 8 } }, encounter(), 'raider_a'), null);
});

test('multi-enemy potion availability matches valid gateway state and resources', () => {
  const current = state();
  const activeEncounter = encounter();
  current.player.hp = 70;
  current.inventory.push('回春散');
  assert.equal(canDrinkMultiEnemyPotion(current, activeEncounter), true);
  assert.equal(canDrinkMultiEnemyPotion(current, encounter()), true);
  assert.equal(canDrinkMultiEnemyPotion({ ...current, player: { ...current.player, hp: 100 } }, activeEncounter), false);
  assert.equal(canDrinkMultiEnemyPotion({ ...current, inventory: [] }, activeEncounter), false);
  assert.equal(canDrinkMultiEnemyPotion({ ...current, dialog: 'busy' }, activeEncounter), false);
  assert.equal(canDrinkMultiEnemyPotion({ ...current, player: { ...current.player, x: 5, y: 8 } }, activeEncounter), false);
});

test('drink uses engine-effect continuation, consumes exactly one potion and heals before retaliation', () => {
  const current = state();
  current.player.hp = 70;
  current.inventory.push('回春散', '回春散');
  const result = resolveMultiEnemyEngineDrink(current, encounter());
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.healed, 30);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.state.inventory.filter(item => item === '回春散').length, 1);
  assert.equal(current.player.hp, 70);
  assert.equal(current.inventory.length, 2);
});

test('drink caps healing at max HP and rejects full health or missing potion', () => {
  const current = state();
  current.player.hp = 95;
  current.inventory.push('回春散');
  const result = resolveMultiEnemyEngineDrink(current, encounter());
  assert.ok(result);
  assert.equal(result.healed, 5);
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.state.inventory.length, 0);
  assert.equal(resolveMultiEnemyEngineDrink(state(), encounter()), null);
});

test('guard resolves a complete enemy phase without accepting UI mitigation values', () => {
  const result = resolveMultiEnemyEngineGuard(state(), encounter());
  assert.ok(result);
  assert.equal(result.damageTaken, 3);
  assert.equal(result.state.player.hp, 97);
});

test('encounter creation and flee are engine-owned and flee skips retaliation', () => {
  const current = state();
  assert.ok(createMultiEnemyEncounterForState(current));
  const result = resolveMultiEnemyEngineFlee(current, encounter());
  assert.ok(result);
  assert.equal(result.outcome, 'fled');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.encounter, null);
});

test('victory and defeat finalize through one engine gateway path', () => {
  const won = resolveMultiEnemyEngineAttack(state(), createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 1, maxHp: 100, attack: 2 }
  ]), 'raider_a');
  assert.equal(won.outcome, 'victory');
  assert.equal(won.state.flags.banditBeaten, true);
  const low = state();
  low.player.hp = 1;
  const lost = resolveMultiEnemyEngineAttack(low, createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 2 }
  ]), 'raider_a');
  assert.equal(lost.outcome, 'defeat');
  assert.equal(lost.state.player.hp, 50);
  assert.equal(lost.save, null);
});

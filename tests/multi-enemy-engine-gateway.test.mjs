import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyEngineAttack, resolveMultiEnemyEngineGuard, resolveMultiEnemyEngineDrink } from '../src/multi-enemy-engine-gateway.js';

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

test('gateway derives damage from engine state and returns a versioned encounter save', () => {
  const current = state();
  const result = resolveMultiEnemyEngineAttack(current, encounter(), 'raider_a');
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.damageTaken, 5);
  assert.ok(result.save);
  assert.equal(result.save.version, 1);
  assert.equal(current.player.hp, 100);
});

test('gateway rejects forged enemy identities and combat stats', () => {
  const current = state();
  const forged = [
    createMultiEnemyEncounter([{ id: 'raider_a', name: '自定义敌人', hp: 100, maxHp: 100, attack: 2 }]),
    createMultiEnemyEncounter([{ id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 999 }]),
    createMultiEnemyEncounter([{ id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 9999, attack: 2 }]),
    createMultiEnemyEncounter([{ id: 'unknown', name: '未知敌人', hp: 10, maxHp: 10, attack: 1 }])
  ];
  for (const candidate of forged) {
    assert.equal(resolveMultiEnemyEngineAttack(current, candidate, 'raider_a'), null);
  }
});

test('gateway rejects invalid targets, dialogue and an existing legacy combat', () => {
  const current = state();
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, player: { ...current.player, x: 5, y: 8 } }, encounter(), 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack(current, encounter(), 'missing'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, dialog: 'busy' }, encounter(), 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, combat: {} }, encounter(), 'raider_a'), null);
});

test('victory sets the engine quest flag and skips enemy retaliation', () => {
  const current = state();
  const singleEnemy = createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 1, maxHp: 100, attack: 2 }
  ]);
  const result = resolveMultiEnemyEngineAttack(current, singleEnemy, 'raider_a');
  assert.ok(result);
  assert.equal(result.outcome, 'victory');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.state.flags.banditBeaten, true);
  assert.equal(result.state.player.hp, current.player.hp);
  assert.equal(result.save.encounter.status, 'victory');
});

test('defeat follows the demo recovery rule and omits an active-combat save', () => {
  const current = state();
  current.player.hp = 1;
  const dangerous = createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 2 }
  ]);
  const result = resolveMultiEnemyEngineAttack(current, dangerous, 'raider_a');
  assert.ok(result);
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.player.hp, 50);
  assert.equal(result.state.player.x, 5);
  assert.equal(result.state.player.y, 8);
  assert.equal(result.save, null);
});

test('completed-quest rematch requires returning beside the elder', () => {
  const current = state();
  current.quest = 'completed';
  current.flags.banditBeaten = true;
  current.flags.herbTaken = true;
  current.inventory.push('清心草', '竹纹短剑');
  assert.equal(resolveMultiEnemyEngineAttack(current, encounter(), 'raider_a'), null);
  current.player.x = 6;
  current.player.y = 6;
  assert.ok(resolveMultiEnemyEngineAttack(current, encounter(), 'raider_a'));
});


test('guard gateway derives mitigation internally and persists the next encounter', () => {
  const current = state();
  const result = resolveMultiEnemyEngineGuard(current, encounter());
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.damageTaken, 3);
  assert.equal(result.state.player.hp, 97);
  assert.ok(result.save);
  assert.equal(current.player.hp, 100);
});

test('guard gateway rejects forged encounter and invalid player state', () => {
  const current = state();
  const forged = createMultiEnemyEncounter([
    { id: 'raider_a', name: '伪造敌人', hp: 100, maxHp: 100, attack: 2 }
  ]);
  assert.equal(resolveMultiEnemyEngineGuard(current, forged), null);
  assert.equal(resolveMultiEnemyEngineGuard({ ...current, dialog: 'busy' }, encounter()), null);
});


test('drink gateway consumes exactly one potion, heals before retaliation and persists', () => {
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
  assert.ok(result.save);
  assert.equal(current.player.hp, 70);
  assert.equal(current.inventory.length, 2, 'input snapshot remains immutable');
});

test('drink gateway caps healing at max HP and rejects empty or full-health use', () => {
  const current = state();
  current.player.hp = 95;
  current.inventory.push('回春散');
  const result = resolveMultiEnemyEngineDrink(current, encounter());
  assert.equal(result.healed, 5);
  assert.equal(result.state.player.hp, 95, 'five healed minus five retaliation');
  assert.equal(result.state.inventory.length, 0);
  assert.equal(resolveMultiEnemyEngineDrink(state(), encounter()), null);
  const full = state(); full.inventory.push('回春散');
  assert.equal(resolveMultiEnemyEngineDrink(full, encounter()), null);
});

test('drink gateway rejects invalid position, dialogue, forged encounter and absent potion', () => {
  const current = state();
  current.inventory.push('回春散');
  assert.equal(resolveMultiEnemyEngineDrink({ ...current, player: { ...current.player, x: 5, y: 8 } }, encounter()), null);
  assert.equal(resolveMultiEnemyEngineDrink({ ...current, dialog: 'busy' }, encounter()), null);
  assert.equal(resolveMultiEnemyEngineDrink(current, createMultiEnemyEncounter([
    { id: 'raider_a', name: '伪造敌人', hp: 10, maxHp: 10, attack: 1 }
  ])), null);
  assert.equal(resolveMultiEnemyEngineDrink(state(), encounter()), null);
});

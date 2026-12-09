import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyEngineAttack } from '../src/multi-enemy-engine-gateway.js';

function state() {
  const value = initialState();
  value.quest = 'active';
  value.player.x = 18;
  value.player.y = 7;
  return value;
}
function encounter(hp = 100) {
  return createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp, maxHp: hp, attack: 2 },
    { id: 'scout', name: '山道斥候', hp: hp === 1 ? 10 : 20, maxHp: hp === 1 ? 10 : 20, attack: 3 }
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

test('gateway rejects invalid targets, dialogue and an existing legacy combat', () => {
  const current = state();
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, player: { ...current.player, x: 5, y: 8 } }, encounter(), 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack(current, encounter(), 'missing'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, dialog: 'busy' }, encounter(), 'raider_a'), null);
  assert.equal(resolveMultiEnemyEngineAttack({ ...current, combat: {} }, encounter(), 'raider_a'), null);
});

test('victory sets the engine quest flag and skips enemy retaliation', () => {
  const current = state();
  const result = resolveMultiEnemyEngineAttack(current, encounter(1), 'raider_a');
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.damageTaken, 3);
  // Simulate the separately completed elder turn before testing a rematch.
  const returnedToElder = structuredClone(result.state);
  returnedToElder.quest = 'completed';
  returnedToElder.flags.herbTaken = true;
  returnedToElder.inventory.push('清心草', '竹纹短剑');
  returnedToElder.player.x = 6;
  returnedToElder.player.y = 6;
  const final = resolveMultiEnemyEngineAttack(returnedToElder, result.encounter, 'scout');
  assert.ok(final);
  assert.equal(final.outcome, 'victory');
  assert.equal(final.damageTaken, 0);
  assert.equal(final.state.flags.banditBeaten, true);
  assert.equal(final.state.player.hp, result.state.player.hp);
  assert.equal(final.save.encounter.status, 'victory');
});

test('defeat follows the demo recovery rule and omits an active-combat save', () => {
  const current = state();
  current.player.hp = 1;
  const dangerous = createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 3 }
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

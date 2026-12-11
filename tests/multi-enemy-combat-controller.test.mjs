import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyPlayerTurn } from '../src/multi-enemy-combat-controller.js';

const encounter = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '山道喽啰甲', hp: 5, maxHp: 5, attack: 2 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 9, maxHp: 9, attack: 3 }
]);
const snapshot = (playerHp = 20) => ({ encounter: encounter(), playerHp });

test('a player hit is followed by every living enemy and advances the round', () => {
  const result = resolveMultiEnemyPlayerTurn(snapshot(), { targetId: 'raider_a', damage: 2 });
  assert.equal(result.outcome, 'continue');
  assert.equal(result.playerHp, 15);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.encounter.round, 2);
  assert.deepEqual(result.encounter.turnQueue, ['raider_a', 'raider_b']);
});

test('victory skips enemy retaliation when the final enemy is defeated', () => {
  const one = createMultiEnemyEncounter([
    { id: 'raider_a', name: '山道喽啰甲', hp: 5, maxHp: 5, attack: 9 }
  ]);
  const result = resolveMultiEnemyPlayerTurn({ encounter: one, playerHp: 10 },
    { targetId: 'raider_a', damage: 5 });
  assert.equal(result.outcome, 'victory');
  assert.equal(result.playerHp, 10);
  assert.equal(result.damageTaken, 0);
  assert.equal(result.encounter.status, 'victory');
});

test('defeat stops the turn at zero HP and does not advance the round', () => {
  const result = resolveMultiEnemyPlayerTurn(snapshot(3), { targetId: 'raider_a', damage: 1 });
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.playerHp, 0);
  assert.equal(result.encounter.round, 1);
});

test('invalid target, damage, player HP, and extra command keys are rejected', () => {
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(), { targetId: 'missing', damage: 1 }), null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(), { targetId: 'raider_a', damage: 0 }), null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(0), { targetId: 'raider_a', damage: 1 }), null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(), { targetId: 'raider_a', damage: 1, cheat: true }), null);
});

test('the source snapshot remains unchanged', () => {
  const before = snapshot();
  const result = resolveMultiEnemyPlayerTurn(before, { targetId: 'raider_a', damage: 1 });
  assert.equal(before.encounter.enemies[0].hp, 5);
  assert.equal(before.encounter.round, 1);
  assert.equal(result.encounter.round, 2);
});


test('guard halves each living enemy hit, consumes one round, then expires', () => {
  const result = resolveMultiEnemyPlayerTurn(snapshot(), { type: 'guard' });
  assert.equal(result.outcome, 'continue');
  assert.equal(result.damageTaken, 3); // ceil(2/2) + ceil(3/2)
  assert.equal(result.playerHp, 17);
  assert.equal(result.encounter.round, 2);
});

test('guard rejects extra fields and still stops on defeat', () => {
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(), { type: 'guard', damage: 0 }), null);
  const result = resolveMultiEnemyPlayerTurn(snapshot(2), { type: 'guard' });
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.playerHp, 0);
  assert.equal(result.encounter.round, 1);
});

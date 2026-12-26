import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyEnemyPhase } from '../src/multi-enemy-enemy-phase.js';

const roster = () => [
  { id: 'raider_a', name: '山道喽啰甲', hp: 12, maxHp: 12, attack: 3 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 18, maxHp: 18, attack: 4 },
  { id: 'scout', name: '巡山斥候', hp: 9, maxHp: 9, attack: 2 }
];

test('applies planned enemy damage in queue order', () => {
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 20);
  assert.deepEqual(result, { playerHp: 11, damageTaken: 9,
    appliedEnemyIds: ['raider_a', 'raider_b', 'scout'], defeated: false });
});

test('stops applying later enemy intents once player HP reaches zero', () => {
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 5);
  assert.deepEqual(result, { playerHp: 0, damageTaken: 5,
    appliedEnemyIds: ['raider_a', 'raider_b'], defeated: true });
});

test('zero-attack enemies remain in the applied order without damage', () => {
  const enemies = roster();
  enemies[1].attack = 0;
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(enemies), 10);
  assert.deepEqual(result.appliedEnemyIds, ['raider_a', 'raider_b', 'scout']);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.playerHp, 5);
});

test('rejects invalid player HP and invalid or victorious encounters', () => {
  const encounter = createMultiEnemyEncounter(roster());
  assert.equal(resolveMultiEnemyEnemyPhase(encounter, 0), null);
  assert.equal(resolveMultiEnemyEnemyPhase(encounter, 10000), null);
  assert.equal(resolveMultiEnemyEnemyPhase({ ...encounter, activeEnemyId: 'missing' }, 10), null);
  let won = encounter;
  won = resolveMultiEnemyHit(won, 'raider_a', 12);
  won = resolveMultiEnemyHit(won, 'raider_b', 18);
  won = resolveMultiEnemyHit(won, 'scout', 9);
  assert.equal(resolveMultiEnemyEnemyPhase(won, 10), null);
});

test('halves each incoming enemy hit with upward rounding while guarding', () => {
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 20, true);
  assert.deepEqual(result, { playerHp: 15, damageTaken: 5,
    appliedEnemyIds: ['raider_a', 'raider_b', 'scout'], defeated: false });
});

test('rejects malformed guard flags', () => {
  const encounter = createMultiEnemyEncounter(roster());
  assert.equal(resolveMultiEnemyEnemyPhase(encounter, 20, 1), null);
});

test('guarding still stops the enemy queue immediately when player HP reaches zero', () => {
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 3, true);
  assert.deepEqual(result, { playerHp: 0, damageTaken: 3,
    appliedEnemyIds: ['raider_a', 'raider_b'], defeated: true });
});

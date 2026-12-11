import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { beginNextMultiEnemyRound } from '../src/multi-enemy-round.js';

const sample = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '山道喽啰甲', hp: 10, maxHp: 10, attack: 2 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 8, maxHp: 8, attack: 3 },
  { id: 'scout', name: '巡山斥候', hp: 6, maxHp: 6, attack: 1 }
]);

test('next round increments round and restores living enemies in stable order', () => {
  const encounter = sample();
  const next = beginNextMultiEnemyRound(encounter);
  assert.equal(next.round, 2);
  assert.deepEqual(next.turnQueue, ['raider_a', 'raider_b', 'scout']);
  assert.equal(next.activeEnemyId, 'raider_a');
});

test('next round excludes defeated enemies and repairs a defeated active target', () => {
  const encounter = resolveMultiEnemyHit(sample(), 'raider_a', 10);
  const next = beginNextMultiEnemyRound(encounter);
  assert.equal(next.round, 2);
  assert.deepEqual(next.turnQueue, ['raider_b', 'scout']);
  assert.equal(next.activeEnemyId, 'raider_b');
});

test('round transition returns an independent snapshot', () => {
  const encounter = sample();
  const next = beginNextMultiEnemyRound(encounter);
  next.enemies[0].hp = 1;
  next.turnQueue.pop();
  assert.equal(encounter.enemies[0].hp, 10);
  assert.equal(encounter.turnQueue.length, 3);
});

test('victory, malformed snapshots, and unsafe round counters are rejected', () => {
  let victory = sample();
  victory = resolveMultiEnemyHit(victory, 'raider_a', 999);
  victory = resolveMultiEnemyHit(victory, 'raider_b', 999);
  victory = resolveMultiEnemyHit(victory, 'scout', 999);
  assert.equal(victory.status, 'victory');
  assert.equal(beginNextMultiEnemyRound(victory), null);
  assert.equal(beginNextMultiEnemyRound({ ...sample(), round: Number.MAX_SAFE_INTEGER }), null);
  assert.equal(beginNextMultiEnemyRound({ ...sample(), turnQueue: ['missing'] }), null);
});

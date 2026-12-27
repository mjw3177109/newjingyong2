import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { beginNextMultiEnemyRound } from '../src/multi-enemy-round.js';

const sample = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '山道喽啰甲', hp: 10, maxHp: 10, attack: 2 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 8, maxHp: 8, attack: 3 },
  { id: 'scout', name: '巡山斥候', hp: 6, maxHp: 6, attack: 1 }
]);
test('next round restores living enemies in stable order', () => {
  const next = beginNextMultiEnemyRound(sample());
  assert.equal(next.round, 2);
  assert.deepEqual(next.turnQueue,['raider_a','raider_b','scout']);
});
test('next round removes defeated enemies and repairs active target', () => {
  const next = beginNextMultiEnemyRound(resolveMultiEnemyHit(sample(),'raider_a',10));
  assert.deepEqual(next.turnQueue,['raider_b','scout']);
  assert.equal(next.activeEnemyId,'raider_b');
});
test('round transition returns detached enemy and queue snapshots', () => {
  const before = sample(), next = beginNextMultiEnemyRound(before);
  next.enemies[0].hp = 1; next.turnQueue.pop();
  assert.equal(before.enemies[0].hp,10);
  assert.equal(before.turnQueue.length,3);
});
test('victory, malformed queue, and unsafe counter are rejected', () => {
  let victory = sample();
  for (const id of ['raider_a','raider_b','scout']) victory = resolveMultiEnemyHit(victory,id,999);
  assert.equal(beginNextMultiEnemyRound(victory),null);
  assert.equal(beginNextMultiEnemyRound({...sample(),round:Number.MAX_SAFE_INTEGER}),null);
  assert.equal(beginNextMultiEnemyRound({...sample(),turnQueue:['missing']}),null);
});

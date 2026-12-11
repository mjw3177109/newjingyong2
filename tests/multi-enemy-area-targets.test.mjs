import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyAreaTargets } from '../src/multi-enemy-area-targets.js';

const roster = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '竹林试炼甲', hp: 30, maxHp: 30, attack: 2 },
  { id: 'scout', name: '山道斥候', hp: 20, maxHp: 20, attack: 3 },
  { id: 'guard', name: '石阶守卫', hp: 40, maxHp: 40, attack: 4 }
]);

test('all-living policy returns every living target in canonical encounter order', () => {
  const targets = resolveMultiEnemyAreaTargets(roster(), 'all-living');
  assert.deepEqual(targets, ['raider_a', 'scout', 'guard']);
  assert.ok(Object.isFrozen(targets));
});

test('frontline policy is bounded to first two living enemies and skips defeated entries', () => {
  let encounter = roster();
  encounter = resolveMultiEnemyHit(encounter, 'raider_a', 30);
  const targets = resolveMultiEnemyAreaTargets(encounter, 'frontline');
  assert.deepEqual(targets, ['scout', 'guard']);
});

test('unknown policy, malformed encounter and completed encounter are rejected', () => {
  const encounter = roster();
  assert.equal(resolveMultiEnemyAreaTargets(encounter, 'arbitrary-ids'), null);
  assert.equal(resolveMultiEnemyAreaTargets({ ...encounter, enemies: [] }, 'all-living'), null);
  let defeated = roster();
  defeated = resolveMultiEnemyHit(defeated, 'raider_a', 30);
  defeated = resolveMultiEnemyHit(defeated, 'scout', 20);
  defeated = resolveMultiEnemyHit(defeated, 'guard', 40);
  assert.equal(resolveMultiEnemyAreaTargets(defeated, 'all-living'), null);
});

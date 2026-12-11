import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMultiEnemyAreaTechnique } from '../src/multi-enemy-area-technique.js';

const snapshot = { playerMp: 40, attack: 12, weaponBonus: 0 };

test('area technique charges MP once and calculates capped damage independently', () => {
  const result = resolveMultiEnemyAreaTechnique(snapshot, [
    { id: 'raider_a', hp: 20 },
    { id: 'scout', hp: 100 },
    { id: 'guard', hp: 7 }
  ], 'bamboo_thrust');
  assert.equal(result.mpCost, 8);
  assert.equal(result.remainingMp, 32);
  assert.deepEqual(result.hits, [
    { targetId: 'raider_a', damage: 20, remainingHp: 0 },
    { targetId: 'scout', damage: 16, remainingHp: 84 },
    { targetId: 'guard', damage: 7, remainingHp: 0 }
  ]);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.hits));
});

test('rejects duplicate, dead, malformed, oversized targets and insufficient MP', () => {
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, [
    { id: 'raider_a', hp: 20 }, { id: 'raider_a', hp: 30 }
  ], 'bamboo_thrust'), null);
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, [{ id: 'raider_a', hp: 0 }], 'bamboo_thrust'), null);
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, [{ id: 'raider_a', hp: 20, damage: 99 }], 'bamboo_thrust'), null);
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, Array.from({ length: 9 }, (_, i) => ({ id: 'enemy_' + i, hp: 20 })), 'bamboo_thrust'), null);
  assert.equal(resolveMultiEnemyAreaTechnique({ ...snapshot, playerMp: 7 }, [{ id: 'raider_a', hp: 20 }], 'bamboo_thrust'), null);
});

test('rejects unknown techniques and malformed player snapshots', () => {
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, [{ id: 'raider_a', hp: 20 }], 'unknown'), null);
  assert.equal(resolveMultiEnemyAreaTechnique({ ...snapshot, extra: true }, [{ id: 'raider_a', hp: 20 }], 'bamboo_thrust'), null);
  assert.equal(resolveMultiEnemyAreaTechnique(snapshot, [], 'bamboo_thrust'), null);
});

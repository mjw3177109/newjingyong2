import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMultiEnemyEncounter,
  isValidMultiEnemyEncounter,
  resolveMultiEnemyHit,
  selectMultiEnemyTarget
} from '../src/multi-enemy-battle.js';

// Original demo fixtures only; not values or enemies recovered from jin.swf.
const roster = () => [
  { id: 'raider_a', name: '山道喽啰甲', hp: 12, maxHp: 12, attack: 3 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 18, maxHp: 18, attack: 4 },
  { id: 'scout', name: '巡山斥候', hp: 9, maxHp: 9, attack: 2 }
];

test('creates a bounded encounter with independent enemy state and stable target order', () => {
  const encounter = createMultiEnemyEncounter(roster());
  assert.equal(encounter.activeEnemyId, 'raider_a');
  assert.deepEqual(encounter.turnQueue, ['raider_a', 'raider_b', 'scout']);
  assert.deepEqual(encounter.enemies.map(enemy => enemy.hp), [12, 18, 9]);
  assert.equal(isValidMultiEnemyEncounter(encounter), true);
});

test('rejects empty, oversized, duplicate-ID and malformed enemy rosters', () => {
  assert.equal(createMultiEnemyEncounter([]), null);
  assert.equal(createMultiEnemyEncounter(Array.from({ length: 9 }, (_, i) =>
    ({ id: `enemy_${i}`, name: '敌人', hp: 1, maxHp: 1, attack: 1 }))), null);
  assert.equal(createMultiEnemyEncounter([roster()[0], roster()[0]]), null);
  assert.equal(createMultiEnemyEncounter([{ ...roster()[0], hp: 13 }]), null);
  assert.equal(createMultiEnemyEncounter([{ ...roster()[0], id: '__proto__' }]), null);
});

test('selects only a living enemy and leaves the source encounter unchanged', () => {
  const before = createMultiEnemyEncounter(roster());
  const selected = selectMultiEnemyTarget(before, 'scout');
  assert.equal(selected.activeEnemyId, 'scout');
  assert.equal(before.activeEnemyId, 'raider_a');
  assert.equal(selectMultiEnemyTarget(before, 'missing'), null);
});

test('applies damage to exactly one selected enemy and clamps HP at zero', () => {
  const before = createMultiEnemyEncounter(roster());
  const after = resolveMultiEnemyHit(before, 'raider_a', 20);
  assert.equal(after.enemies[0].hp, 0);
  assert.equal(after.enemies[1].hp, 18);
  assert.equal(after.enemies[2].hp, 9);
  assert.equal(before.enemies[0].hp, 12);
});

test('moves target selection to the next living enemy after a defeat', () => {
  const before = createMultiEnemyEncounter(roster());
  const after = resolveMultiEnemyHit(before, 'raider_a', 12);
  assert.equal(after.activeEnemyId, 'raider_b');
  assert.deepEqual(after.turnQueue, ['raider_b', 'scout']);
  assert.equal(isValidMultiEnemyEncounter(after), true);
});

test('does not allow damage to an unselected or defeated enemy', () => {
  const encounter = createMultiEnemyEncounter(roster());
  assert.equal(resolveMultiEnemyHit(encounter, 'scout', 2), null);
  const defeated = resolveMultiEnemyHit(encounter, 'raider_a', 12);
  assert.equal(resolveMultiEnemyHit(defeated, 'raider_a', 1), null);
});

test('marks victory only when every enemy is defeated', () => {
  let state = createMultiEnemyEncounter(roster());
  state = resolveMultiEnemyHit(state, 'raider_a', 12);
  state = resolveMultiEnemyHit(state, 'raider_b', 18);
  state = resolveMultiEnemyHit(state, 'scout', 9);
  assert.equal(state.status, 'victory');
  assert.equal(state.activeEnemyId, null);
  assert.deepEqual(state.turnQueue, []);
  assert.equal(isValidMultiEnemyEncounter(state), true);
});

test('rejects invalid damage and tampered encounter snapshots', () => {
  const encounter = createMultiEnemyEncounter(roster());
  for (const damage of [0, -1, 1.5, 10000, NaN]) {
    assert.equal(resolveMultiEnemyHit(encounter, 'raider_a', damage), null);
  }
  assert.equal(isValidMultiEnemyEncounter({ ...encounter, activeEnemyId: 'unknown' }), false);
  assert.equal(isValidMultiEnemyEncounter({ ...encounter, debug: true }), false);
});

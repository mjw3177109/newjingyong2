import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { planMultiEnemyEnemyPhase } from '../src/multi-enemy-turn-plan.js';

const enemies = () => [
  { id: 'raider_a', name: '山道喽啰甲', hp: 12, maxHp: 12, attack: 3 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 18, maxHp: 18, attack: 4 },
  { id: 'scout', name: '巡山斥候', hp: 9, maxHp: 9, attack: 2 }
];

test('plans enemy intents in stable queue order without changing encounter', () => {
  const encounter = createMultiEnemyEncounter(enemies());
  const before = structuredClone(encounter);
  assert.deepEqual(planMultiEnemyEnemyPhase(encounter), [
    { enemyId: 'raider_a', damage: 3 },
    { enemyId: 'raider_b', damage: 4 },
    { enemyId: 'scout', damage: 2 }
  ]);
  assert.deepEqual(encounter, before);
});

test('excludes defeated enemies from the next enemy phase', () => {
  let encounter = createMultiEnemyEncounter(enemies());
  encounter = resolveMultiEnemyHit(encounter, 'raider_a', 12);
  assert.deepEqual(planMultiEnemyEnemyPhase(encounter), [
    { enemyId: 'raider_b', damage: 4 },
    { enemyId: 'scout', damage: 2 }
  ]);
});

test('returns no enemy phase for invalid or victorious encounters', () => {
  let encounter = createMultiEnemyEncounter(enemies());
  assert.equal(planMultiEnemyEnemyPhase({ ...encounter, activeEnemyId: 'missing' }), null);
  encounter = resolveMultiEnemyHit(encounter, 'raider_a', 12);
  encounter = resolveMultiEnemyHit(encounter, 'raider_b', 18);
  encounter = resolveMultiEnemyHit(encounter, 'scout', 9);
  assert.equal(planMultiEnemyEnemyPhase(encounter), null);
});

test('freezes every emitted intent so callers cannot rewrite planned damage', () => {
  const plan = planMultiEnemyEnemyPhase(createMultiEnemyEncounter(enemies()));
  assert.ok(plan.every(Object.isFrozen));
  assert.throws(() => { plan[0].damage = 999; }, TypeError);
});

test('preserves a legitimate zero-attack enemy as a no-damage intent', () => {
  const roster = enemies();
  roster[1].attack = 0;
  const plan = planMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster));
  assert.equal(plan[1].enemyId, 'raider_b');
  assert.equal(plan[1].damage, 0);
});

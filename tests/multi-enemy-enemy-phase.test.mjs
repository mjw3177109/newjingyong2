import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter, resolveMultiEnemyHit } from '../src/multi-enemy-battle.js';
import { resolveMultiEnemyEnemyPhase } from '../src/multi-enemy-enemy-phase.js';

const roster = () => [
  { id: 'raider_a', name: '山道喽啰甲', hp: 12, maxHp: 12, attack: 3 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 18, maxHp: 18, attack: 4 },
  { id: 'scout', name: '巡山斥候', hp: 9, maxHp: 9, attack: 2 }
];

test('enemy phase applies intents in queue order', () => {
  assert.deepEqual(resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 20),
    { playerHp: 11, damageTaken: 9, appliedEnemyIds: ['raider_a','raider_b','scout'], defeated: false });
});
test('enemy phase stops after player defeat', () => {
  assert.deepEqual(resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 5),
    { playerHp: 0, damageTaken: 5, appliedEnemyIds: ['raider_a','raider_b'], defeated: true });
});
test('guard halves each incoming hit with ceiling', () => {
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()), 20, true);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.playerHp, 15);
});
test('zero-attack enemies keep deterministic order without damage', () => {
  const enemies = roster();
  enemies[1].attack = 0;
  const result = resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(enemies), 10);
  assert.deepEqual(result.appliedEnemyIds, ['raider_a','raider_b','scout']);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.playerHp, 5);
});
test('invalid HP, guard flag, and victory encounters are rejected', () => {
  let victory = createMultiEnemyEncounter(roster());
  for (const id of ['raider_a','raider_b','scout']) victory = resolveMultiEnemyHit(victory,id,999);
  assert.equal(resolveMultiEnemyEnemyPhase(victory,10), null);
  assert.equal(resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()),0), null);
  assert.equal(resolveMultiEnemyEnemyPhase(createMultiEnemyEncounter(roster()),10,1), null);
});

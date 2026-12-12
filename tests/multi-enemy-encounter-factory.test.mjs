import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounterForState } from '../src/multi-enemy-engine-gateway.js';
import { isApprovedMultiEnemyEncounter } from '../src/multi-enemy-encounter-catalog.js';

function atGate(overrides = {}) {
  return { ...initialState(), quest: 'active', player: { ...initialState().player, x: 18, y: 7 }, ...overrides };
}

test('engine creates the approved three-member demo encounter at the active trial gate', () => {
  const encounter = createMultiEnemyEncounterForState(atGate());
  assert.ok(encounter);
  assert.equal(isApprovedMultiEnemyEncounter(encounter), true);
  assert.deepEqual(encounter.enemies.map(enemy => enemy.id), ['raider_a', 'scout', 'archer']);
});

test('engine encounter creation rejects wrong quest, distance, dialogue and legacy combat', () => {
  assert.equal(createMultiEnemyEncounterForState(atGate({ quest: 'unstarted' })), null);
  assert.equal(createMultiEnemyEncounterForState(atGate({ player: { ...initialState().player, x: 1, y: 1 } })), null);
  assert.equal(createMultiEnemyEncounterForState(atGate({ dialog: 'busy' })), null);
  assert.equal(createMultiEnemyEncounterForState(atGate({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } })), null);
});

test('engine encounter creation rejects malformed player snapshots', () => {
  const state = atGate();
  state.player.hp = -1;
  assert.equal(createMultiEnemyEncounterForState(state), null);
});

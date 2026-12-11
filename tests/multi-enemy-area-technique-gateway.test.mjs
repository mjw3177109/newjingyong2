import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';
import { resolveMultiEnemyEngineAreaTechnique } from '../src/multi-enemy-area-technique-gateway.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const state = () => {
  const value = initialState();
  value.quest = 'active'; value.player.x = 18; value.player.y = 7; value.player.mp = 20;
  return value;
};
const encounter = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '竹林试炼甲', hp: 20, maxHp: 100, attack: 2 },
  { id: 'scout', name: '山道斥候', hp: 100, maxHp: 100, attack: 3 }
]);
const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');

test('area gateway applies all target hits, charges MP once and runs one enemy phase', () => {
  const current = state();
  const result = resolveMultiEnemyEngineAreaTechnique(current, encounter(), 'all-living', 'bamboo_thrust', learned);
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(result.mpCost, 8);
  assert.equal(result.state.player.mp, 12);
  assert.deepEqual(result.hits.map(hit => hit.damage), [16, 16]);
  assert.deepEqual(result.encounter.enemies.map(enemy => enemy.hp), [4, 84]);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.encounter.round, 2);
  assert.equal(current.player.mp, 20);
  assert.equal(current.player.hp, 100);
  assert.ok(result.save);
});

test('area gateway skips enemy phase when the last enemy is defeated', () => {
  const solo = createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 1, maxHp: 100, attack: 99 }
  ]);
  const result = resolveMultiEnemyEngineAreaTechnique(state(), solo, 'all-living', 'bamboo_thrust', learned);
  assert.ok(result);
  assert.equal(result.outcome, 'victory');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.state.player.hp, 100);
  assert.equal(result.encounter.status, 'victory');
  assert.equal(result.state.flags.banditBeaten, true);
});

test('area gateway rejects unlearned technique, unknown policy, forged roster and invalid gate', () => {
  const current = state(), fight = encounter();
  assert.equal(resolveMultiEnemyEngineAreaTechnique(current, fight, 'all-living', 'bamboo_thrust', createDemoTechniqueProgression()), null);
  assert.equal(resolveMultiEnemyEngineAreaTechnique(current, fight, 'everything', 'bamboo_thrust', learned), null);
  assert.equal(resolveMultiEnemyEngineAreaTechnique({ ...current, player: { ...current.player, x: 5, y: 8 } }, fight, 'all-living', 'bamboo_thrust', learned), null);
  const forged = createMultiEnemyEncounter([{ id: 'raider_a', name: '伪造', hp: 10, maxHp: 10, attack: 1 }]);
  assert.equal(resolveMultiEnemyEngineAreaTechnique(current, forged, 'all-living', 'bamboo_thrust', learned), null);
});

test('dispatcher accepts only the exact area command contract', () => {
  const current = state();
  const command = { type: 'multi-enemy-area-technique', encounter: encounter(), policy: 'all-living', techniqueId: 'bamboo_thrust' };
  const result = dispatchCombatCommand(current, command, learned);
  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.hits.length, 2);
  assert.equal(dispatchCombatCommand(current, { ...command, debug: true }, learned), null);
});

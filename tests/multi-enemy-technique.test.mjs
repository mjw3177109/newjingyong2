import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const encounter = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 2 },
  { id: 'scout', name: '山道斥候', hp: 20, maxHp: 20, attack: 3 }
]);
const state = () => {
  const value = initialState();
  value.quest = 'active';
  value.player.x = 18;
  value.player.y = 7;
  value.player.mp = 20;
  return value;
};
const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');

test('learned technique spends MP, hits only the selected enemy, and advances enemy phase', () => {
  const current = state();
  const result = dispatchCombatCommand(current, {
    type: 'multi-enemy-technique', encounter: encounter(),
    targetId: 'scout', techniqueId: 'bamboo_thrust'
  }, learned);
  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.outcome, 'continue');
  assert.equal(result.mpCost, 8);
  assert.equal(result.state.player.mp, 12);
  assert.equal(result.damageDealt, 16);
  assert.equal(result.encounter.enemies.find(enemy => enemy.id === 'scout').hp, 4);
  assert.equal(result.encounter.enemies.find(enemy => enemy.id === 'raider_a').hp, 100);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.state.player.hp, 95);
  assert.ok(result.save);
  assert.equal(current.player.mp, 20, 'input state remains immutable');
});

test('unlearned technique, insufficient MP, dead target and forged encounter are rejected', () => {
  const current = state();
  const command = { type: 'multi-enemy-technique', encounter: encounter(),
    targetId: 'scout', techniqueId: 'bamboo_thrust' };
  assert.equal(dispatchCombatCommand(current, command, createDemoTechniqueProgression()), null);
  const lowMp = state(); lowMp.player.mp = 7;
  assert.equal(dispatchCombatCommand(lowMp, command, learned), null);
  assert.equal(dispatchCombatCommand(current, { ...command, targetId: 'missing' }, learned), null);
  const forged = createMultiEnemyEncounter([
    { id: 'raider_a', name: '伪造敌人', hp: 100, maxHp: 100, attack: 2 }
  ]);
  assert.equal(dispatchCombatCommand(current, { ...command, encounter: forged }, learned), null);
  assert.equal(dispatchCombatCommand(current, { ...command, extra: true }, learned), null);
});

test('defeating the final enemy with a technique skips retaliation and sets victory flag once', () => {
  const current = state();
  const solo = createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 1, maxHp: 100, attack: 2 }
  ]);
  const result = dispatchCombatCommand(current, {
    type: 'multi-enemy-technique', encounter: solo,
    targetId: 'raider_a', techniqueId: 'bamboo_thrust'
  }, learned);
  assert.ok(result);
  assert.equal(result.outcome, 'victory');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.state.player.hp, 100);
  assert.equal(result.state.player.mp, 12);
  assert.equal(result.state.flags.banditBeaten, true);
  assert.equal(result.encounter.status, 'victory');
  assert.ok(result.save);
});

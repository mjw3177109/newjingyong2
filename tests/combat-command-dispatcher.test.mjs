import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');
const activeCombat = (overrides = {}) => ({
  ...initialState(),
  player: { ...initialState().player, x: 18, y: 7, mp: 20 },
  quest: 'active',
  combat: { enemyHp: 28, enemyMaxHp: 28, guard: false },
  ...overrides
});

test('ordinary action and technique share one normalized result contract', () => {
  const ordinary = dispatchCombatCommand(activeCombat(), { type: 'action', action: 'guard' }, learned);
  assert.equal(ordinary.outcome, 'continue');
  assert.equal(ordinary.state.combat.guard, false, 'guard is consumed by the opponent response');
  assert.equal(ordinary.state.player.hp, 97);
  assert.equal(ordinary.progression, learned);

  const technique = dispatchCombatCommand(activeCombat({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } }),
    { type: 'technique', techniqueId: 'bamboo_thrust' }, learned);
  assert.equal(technique.outcome, 'victory');
  assert.equal(technique.state.combat, null);
  assert.equal(technique.state.flags.banditBeaten, true);
  assert.notEqual(technique.progression, learned);
});

test('flee and lethal ordinary attack report terminal outcomes consistently', () => {
  const fled = dispatchCombatCommand(activeCombat(), { type: 'action', action: 'flee' }, learned);
  assert.equal(fled.outcome, 'fled');
  assert.equal(fled.state.combat, null);

  const state = activeCombat({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } });
  const beaten = dispatchCombatCommand(state, { type: 'action', action: 'attack' }, learned);
  assert.equal(beaten.outcome, 'victory');
  assert.equal(beaten.state.flags.banditBeaten, true);
});

test('malformed or unknown commands are rejected without mutating the input', () => {
  const state = activeCombat();
  const before = structuredClone(state);
  assert.equal(dispatchCombatCommand(state, { type: 'action', action: 'teleport' }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'action', action: 'attack', debug: true }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'technique', techniqueId: '__proto__' }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'unknown' }, learned), null);
  assert.deepEqual(state, before);
});

test('commands outside combat are rejected', () => {
  assert.equal(dispatchCombatCommand(initialState(), { type: 'action', action: 'attack' }, learned), null);
});

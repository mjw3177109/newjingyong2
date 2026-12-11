import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createApprovedDemoEncounter } from '../src/multi-enemy-encounter-catalog.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const learned = Object.freeze({ version: 1 });
function eligibleState(overrides = {}) {
  return {
    ...initialState(),
    player: { ...initialState().player, x: 18, y: 7, hp: 63, mp: 20 },
    quest: 'active',
    combat: null,
    dialog: '',
    ...overrides
  };
}

test('multi-enemy retreat is terminal and never advances the enemy phase', () => {
  const state = eligibleState();
  const before = structuredClone(state);
  const result = dispatchCombatCommand(state,
    { type: 'multi-enemy-flee', encounter: createApprovedDemoEncounter() }, learned);

  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.outcome, 'fled');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.encounter, null);
  assert.equal(result.save, null);
  assert.equal(result.state.player.hp, 63);
  assert.equal(result.state.player.x, 18);
  assert.equal(result.state.player.y, 7);
  assert.deepEqual(state, before, 'the input checkpoint remains immutable');
});

test('multi-enemy retreat rejects malformed, forged, overlapping, and wrong-location commands', () => {
  const state = eligibleState();
  const approved = createApprovedDemoEncounter();
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-flee', encounter: approved, debug: true }, learned), null);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-flee', encounter: { ...approved, enemies: [] } }, learned), null);
  assert.equal(dispatchCombatCommand(eligibleState({ combat: { enemyHp: 2, enemyMaxHp: 2, guard: false } }),
    { type: 'multi-enemy-flee', encounter: approved }, learned), null);
  assert.equal(dispatchCombatCommand(eligibleState({ player: { ...state.player, x: 1, y: 1 } }),
    { type: 'multi-enemy-flee', encounter: approved }, learned), null);
});

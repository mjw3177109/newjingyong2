import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, battle, battleTurn } from '../src/engine.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

function activeBattle(overrides = {}) {
  const state = initialState();
  state.player = { ...state.player, x: 18, y: 7, ...(overrides.player ?? {}) };
  state.quest = 'active';
  state.flags.banditBeaten = false;
  state.combat = { enemyHp: 28, enemyMaxHp: 28, guard: false };
  return state;
}

test('engine reports continue without deriving outcome from coordinates or checkpoint HP', () => {
  const state = activeBattle({ player: { hp: 99, x: 18, y: 7 } });
  const result = battleTurn(state, 'attack');
  assert.equal(result.outcome, 'continue');
  assert.ok(result.state.combat);
  assert.equal(result.state.player.hp, 93);
});

test('engine reports defeat explicitly when the player reaches zero HP', () => {
  const state = activeBattle({ player: { hp: 3 } });
  const result = battleTurn(state, 'guard');
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.combat, null);
  // Checkpoint details remain engine state, not dispatcher inference.
  assert.equal(result.state.player.hp, 50);
});

test('engine reports victory explicitly and legacy battle() remains state-only', () => {
  const state = activeBattle();
  state.combat.enemyHp = 1;
  const result = battleTurn(state, 'attack');
  assert.equal(result.outcome, 'victory');
  assert.equal(result.state.flags.banditBeaten, true);
  const legacy = battle(state, 'attack');
  assert.equal(legacy.flags.banditBeaten, true);
  assert.equal(Object.hasOwn(legacy, 'outcome'), false);
});

test('engine reports flee explicitly', () => {
  const result = battleTurn(activeBattle(), 'flee');
  assert.equal(result.outcome, 'fled');
  assert.equal(result.state.combat, null);
});

test('dispatcher forwards engine outcome without inspecting checkpoint coordinates', () => {
  const state = activeBattle({ player: { hp: 3 } });
  const result = dispatchCombatCommand(state, { type: 'action', action: 'guard' }, null);
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.player.hp, 50);
});

test('invalid engine action is rejected without changing caller state', () => {
  const state = activeBattle();
  const result = battleTurn(state, 'teleport');
  assert.equal(result.outcome, 'rejected');
  assert.equal(result.state, state);
});

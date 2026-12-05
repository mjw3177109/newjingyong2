import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTORS} from '../src/demo-data.js';
import {initialState, canRematch, startRematch, DEMO_SWORD} from '../src/engine.js';

function completedCheckpoint() {
  const state = initialState();
  return {
    ...state,
    player: {...state.player, x: ACTORS.elder.x, y: ACTORS.elder.y + 1},
    quest: 'completed',
    inventory: ['清心草', DEMO_SWORD],
    flags: {herbTaken: true, banditBeaten: true},
  };
}

test('rematch is available only at the elder after the demo quest is complete', () => {
  const state = completedCheckpoint();
  assert.equal(canRematch(state), true);
  assert.equal(canRematch({...state, quest: 'active'}), false);
  assert.equal(canRematch({...state, flags: {...state.flags, banditBeaten: false}}), false);
  assert.equal(canRematch({...state, combat: {enemyHp: 1, enemyMaxHp: 28, guard: false}}), false);
  assert.equal(canRematch({...state, dialog: '正在交谈'}), false);
  assert.equal(canRematch({...state, player: {...state.player, x: 0, y: 0}}), false);
  assert.equal(canRematch(null), false);
});

test('starting a rematch creates the demo encounter without changing quest rewards', () => {
  const state = completedCheckpoint();
  const before = structuredClone(state);
  const next = startRematch(state);
  assert.deepEqual(state, before, 'starting a rematch must not mutate the checkpoint');
  assert.equal(next.combat.enemyHp, 28);
  assert.equal(next.combat.enemyMaxHp, 28);
  assert.equal(next.quest, 'completed');
  assert.deepEqual(next.inventory, ['清心草', DEMO_SWORD]);
  assert.equal(next.player.silver, state.player.silver);
  assert.match(next.journal[0], /不重复发放任务奖励/);
});

test('invalid rematch attempts leave gameplay state unchanged', () => {
  const state = {...completedCheckpoint(), player: {...completedCheckpoint().player, x: 0, y: 0}};
  const before = structuredClone(state);
  assert.deepEqual(startRematch(state), before);
});

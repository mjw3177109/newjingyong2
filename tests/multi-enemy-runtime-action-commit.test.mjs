import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createApprovedDemoEncounter } from '../src/multi-enemy-encounter-catalog.js';
import { commitMultiEnemyRuntimeAction } from '../src/multi-enemy-runtime-action-commit.js';

function checkpoint() {
  const game = initialState();
  game.quest = 'active';
  game.player.x = 18;
  game.player.y = 7;
  game.player.hp = 70;
  game.inventory.push('回春散');
  return { game, eventHistory: { DEMO_ONLY: true }, bambooSession: null, encounter: createApprovedDemoEncounter() };
}
function writers(ok = true) {
  const calls = [];
  return {
    calls,
    saveWorldCheckpoint: (_storage, value) => { calls.push(['world', value]); return ok; },
    saveMultiEnemyWorldCheckpoint: (_storage, value) => { calls.push(['battle', value]); return ok; }
  };
}

test('continuing combat action persists game and encounter together before returning new state', () => {
  const current = checkpoint(), w = writers(true);
  const result = commitMultiEnemyRuntimeAction({}, current, { type: 'drink' }, w);
  assert.ok(result);
  assert.equal(result.outcome, 'continue');
  assert.equal(w.calls.length, 1);
  assert.equal(w.calls[0][0], 'battle');
  assert.equal(w.calls[0][1].game.player.hp, result.checkpoint.game.player.hp);
  assert.deepEqual(w.calls[0][1].encounter, result.checkpoint.encounter);
  assert.equal(result.checkpoint.game.inventory.filter(x => x === '回春散').length, 0);
  assert.equal(current.game.player.hp, 70);
  assert.equal(current.game.inventory.length, 1);
});

test('terminal retreat clears encounter through canonical world checkpoint writer', () => {
  const current = checkpoint(), w = writers(true);
  const result = commitMultiEnemyRuntimeAction({}, current, { type: 'flee' }, w);
  assert.ok(result);
  assert.equal(result.outcome, 'fled');
  assert.equal(result.checkpoint.encounter, null);
  assert.equal(w.calls[0][0], 'world');
});

test('storage failure returns null and leaves caller checkpoint untouched', () => {
  const current = checkpoint(), before = structuredClone(current), w = writers(false);
  assert.equal(commitMultiEnemyRuntimeAction({}, current, { type: 'drink' }, w), null);
  assert.deepEqual(current, before);
});

test('invalid action and absent encounter fail closed without storage writes', () => {
  const current = checkpoint(), w = writers(true);
  assert.equal(commitMultiEnemyRuntimeAction({}, current, { type: 'teleport' }, w), null);
  assert.equal(commitMultiEnemyRuntimeAction({}, { game: current.game }, { type: 'guard' }, w), null);
  assert.equal(w.calls.length, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { encodeMultiEnemyCheckpoint } from '../src/multi-enemy-checkpoint.js';
import {
  encodeMultiEnemyWorldCheckpoint,
  decodeMultiEnemyWorldCheckpoint
} from '../src/multi-enemy-world-checkpoint.js';

const makeEncounter = () => createMultiEnemyEncounter([
  { id: 'demo-guard-a', name: 'Demo Guard A', hp: 12, maxHp: 12, attack: 3 },
  { id: 'demo-guard-b', name: 'Demo Guard B', hp: 18, maxHp: 18, attack: 4 }
]);

test('round-trips canonical game state and validated encounter together', () => {
  const game = initialState();
  const encounter = makeEncounter();
  const raw = encodeMultiEnemyWorldCheckpoint({ game, eventHistory: { DEMO_ONLY: true }, encounter });
  assert.equal(typeof raw, 'string');
  const restored = decodeMultiEnemyWorldCheckpoint(raw);
  assert.deepEqual(restored.game, game);
  assert.deepEqual(restored.eventHistory, { DEMO_ONLY: true });
  assert.deepEqual(restored.encounter, encounter);
  assert.equal(restored.bambooSession, null);
});

test('rejects an envelope whose inner world checkpoint is not canonical', () => {
  const raw = encodeMultiEnemyCheckpoint({
    worldCheckpoint: '{"format":"not-a-world-checkpoint","version":1}',
    encounter: makeEncounter()
  });
  assert.equal(decodeMultiEnemyWorldCheckpoint(raw), null);
});

test('rejects invalid game state or invalid encounter before encoding', () => {
  assert.equal(encodeMultiEnemyWorldCheckpoint({ game: { invalid: true }, encounter: makeEncounter() }), null);
  const invalid = makeEncounter();
  invalid.status = 'defeat';
  assert.equal(encodeMultiEnemyWorldCheckpoint({ game: initialState(), encounter: invalid }), null);
});

test('returns detached encounter data and does not mutate input game state', () => {
  const game = initialState();
  const encounter = makeEncounter();
  const raw = encodeMultiEnemyWorldCheckpoint({ game, encounter });
  encounter.enemies[0].hp = 1;
  game.player.hp -= 1;
  const restored = decodeMultiEnemyWorldCheckpoint(raw);
  assert.equal(restored.encounter.enemies[0].hp, 12);
  assert.equal(restored.game.player.hp, initialState().player.hp);
});

test('rejects malformed envelope input', () => {
  assert.equal(decodeMultiEnemyWorldCheckpoint('{broken'), null);
  assert.equal(decodeMultiEnemyWorldCheckpoint('x'.repeat(64 * 1024 + 1)), null);
});

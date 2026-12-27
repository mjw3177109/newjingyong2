import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeMultiEnemyCheckpoint,
  decodeMultiEnemyCheckpoint,
  MULTI_ENEMY_CHECKPOINT_FORMAT
} from '../src/multi-enemy-checkpoint.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';

const worldCheckpoint = '{"format":"jianghu-world-checkpoint-v1","version":1}';
const encounter = () => createMultiEnemyEncounter([
  { id: 'bandit-a', name: 'Demo A', hp: 12, maxHp: 12, attack: 3 },
  { id: 'bandit-b', name: 'Demo B', hp: 18, maxHp: 18, attack: 4 }
]);

test('round-trips the opaque canonical checkpoint and a validated encounter', () => {
  const input = encounter();
  const raw = encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: input });
  assert.equal(typeof raw, 'string');
  const decoded = decodeMultiEnemyCheckpoint(raw);
  assert.equal(decoded.worldCheckpoint, worldCheckpoint);
  assert.deepEqual(decoded.encounter, input);
});

test('returns detached encounter snapshots and does not mutate caller state', () => {
  const input = encounter();
  const raw = encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: input });
  input.enemies[0].hp = 1;
  const decoded = decodeMultiEnemyCheckpoint(raw);
  assert.equal(decoded.encounter.enemies[0].hp, 12);
});

test('rejects malformed encounter and missing checkpoint', () => {
  assert.equal(encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: { version: 1 } }), null);
  assert.equal(encodeMultiEnemyCheckpoint({ worldCheckpoint: '', encounter: encounter() }), null);
  assert.equal(encodeMultiEnemyCheckpoint({ encounter: encounter() }), null);
});

test('rejects unknown envelope fields, wrong format and malformed JSON', () => {
  const valid = JSON.parse(encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: encounter() }));
  assert.equal(decodeMultiEnemyCheckpoint('{'), null);
  assert.equal(decodeMultiEnemyCheckpoint(JSON.stringify({ ...valid, extra: true })), null);
  assert.equal(decodeMultiEnemyCheckpoint(JSON.stringify({ ...valid, format: 'other' })), null);
});

test('rejects oversized payloads and invalid encounter status', () => {
  assert.equal(encodeMultiEnemyCheckpoint({ worldCheckpoint: 'x'.repeat(64 * 1024), encounter: encounter() }), null);
  const invalid = encounter();
  invalid.status = 'defeat';
  assert.equal(encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: invalid }), null);
});

test('keeps the envelope format version explicit', () => {
  const raw = encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter: encounter() });
  assert.equal(JSON.parse(raw).format, MULTI_ENEMY_CHECKPOINT_FORMAT);
  assert.equal(JSON.parse(raw).version, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLegacyRecoveryStorage, BAMBOO_ENTRY_STORAGE_KEY } from '../src/legacy-recovery-storage-preflight.js';
import { BAMBOO_SESSION_STORAGE_KEY } from '../src/bamboo-session-storage.js';
import { MULTI_ENEMY_SESSION_KEY } from '../src/multi-enemy-session-storage.js';
import { initialState } from '../src/engine.js';
import { createApprovedDemoEncounter } from '../src/multi-enemy-encounter-catalog.js';
import { createMultiEnemyCombatSave, serializeMultiEnemyCombatSave } from '../src/multi-enemy-combat-save.js';
import { encodeDemoProgressCheckpoint } from '../src/demo-progress-checkpoint.js';
import { createDemoTechniqueProgression } from '../src/demo-technique-progression.js';

function memoryStorage(values = {}) {
  const map = new Map(Object.entries(values));
  return { getItem(key) { return map.has(key) ? map.get(key) : null; }, snapshot() { return [...map.entries()]; } };
}

test('unavailable Storage is treated as no persisted recovery sources', () => {
  assert.equal(inspectLegacyRecoveryStorage(null).status, 'empty');
});

test('all recovery keys are inspected and conflicting region/combat state is blocked', () => {
  const storage = memoryStorage({
    [BAMBOO_SESSION_STORAGE_KEY]: 'raw-bamboo',
    [BAMBOO_ENTRY_STORAGE_KEY]: 'raw-entry',
    [MULTI_ENEMY_SESSION_KEY]: 'raw-combat'
  });
  const before = storage.snapshot();
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'conflicting-region-and-combat-sessions');
  assert.equal(plan.preserveStoredData, true);
  assert.deepEqual(storage.snapshot(), before);
});

test('orphaned bamboo keys are blocked and preserved', () => {
  const storage = memoryStorage({ [BAMBOO_ENTRY_STORAGE_KEY]: 'raw-entry' });
  const before = storage.snapshot();
  assert.equal(inspectLegacyRecoveryStorage(storage).reason, 'incomplete-bamboo-pair');
  assert.deepEqual(storage.snapshot(), before);
});

test('a Storage read exception blocks recovery rather than appearing empty', () => {
  let reads = 0;
  const storage = { getItem() { reads++; if (reads === 2) throw new Error('denied'); return null; } };
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'storage-read-failed');
  assert.equal(plan.preserveStoredData, true);
  assert.equal(reads, 2);
});

test('an exception on the third key still blocks and never mutates prior values', () => {
  const values = new Map([
    [BAMBOO_SESSION_STORAGE_KEY, 'raw-bamboo'],
    [BAMBOO_ENTRY_STORAGE_KEY, 'raw-entry'],
    [MULTI_ENEMY_SESSION_KEY, 'raw-combat']
  ]);
  let reads = 0;
  const storage = {
    getItem(key) {
      reads++;
      if (reads === 3) throw new Error('third-key denied');
      return values.has(key) ? values.get(key) : null;
    },
    setItem() { throw new Error('must not write'); },
    removeItem() { throw new Error('must not remove'); }
  };
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'storage-read-failed');
  assert.equal(plan.preserveStoredData, true);
  assert.equal(reads, 3);
  assert.deepEqual([...values.entries()], [
    [BAMBOO_SESSION_STORAGE_KEY, 'raw-bamboo'],
    [BAMBOO_ENTRY_STORAGE_KEY, 'raw-entry'],
    [MULTI_ENEMY_SESSION_KEY, 'raw-combat']
  ]);
});

test('a Storage object without getItem fails closed', () => {
  const plan = inspectLegacyRecoveryStorage({});
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'storage-read-failed');
  assert.equal(plan.preserveStoredData, true);
});


test('startup snapshot reads each legacy key once and blocks malformed bamboo payloads', async () => {
  const counts = new Map();
  const values = new Map([
    [BAMBOO_SESSION_STORAGE_KEY, '{broken'],
    [BAMBOO_ENTRY_STORAGE_KEY, '{"version":1}']
  ]);
  const storage = { getItem(key) { counts.set(key, (counts.get(key) || 0) + 1); return values.get(key) ?? null; } };
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'invalid-bamboo-payload');
  assert.equal(counts.get(BAMBOO_SESSION_STORAGE_KEY), 1);
  assert.equal(counts.get(BAMBOO_ENTRY_STORAGE_KEY), 1);
  assert.equal(counts.get(MULTI_ENEMY_SESSION_KEY), 1);
  assert.equal(plan.preserveStoredData, true);
  assert.equal(plan.raw.bambooSession, '{broken');
});

test('malformed multi-enemy envelope is rejected from the captured snapshot', () => {
  let reads = 0;
  const storage = { getItem(key) { reads++; return key === MULTI_ENEMY_SESSION_KEY ? '{broken' : null; } };
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'invalid-multi-enemy-payload');
  assert.equal(plan.preserveStoredData, true);
  assert.equal(reads, 3);
});

test('a structurally valid multi-enemy envelope with an illegal quest state is blocked before Canvas recovery', () => {
  const game = initialState();
  const checkpoint = encodeDemoProgressCheckpoint(game, {}, createDemoTechniqueProgression());
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(game.player.hp, createApprovedDemoEncounter()));
  assert.ok(checkpoint);
  assert.ok(combatSave);
  const rawSession = JSON.stringify({ version: 1, checkpoint, combatSave });
  const storage = memoryStorage({ [MULTI_ENEMY_SESSION_KEY]: rawSession });
  const before = storage.snapshot();
  const plan = inspectLegacyRecoveryStorage(storage);
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'invalid-multi-enemy-business-state');
  assert.equal(plan.preserveStoredData, true);
  assert.deepEqual(storage.snapshot(), before);
});

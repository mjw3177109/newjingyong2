import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLegacyRecoveryStorage, BAMBOO_ENTRY_STORAGE_KEY } from '../src/legacy-recovery-storage-preflight.js';
import { BAMBOO_SESSION_STORAGE_KEY } from '../src/bamboo-session-storage.js';
import { MULTI_ENEMY_SESSION_KEY } from '../src/multi-enemy-session-storage.js';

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

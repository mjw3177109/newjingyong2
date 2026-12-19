import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLegacyRuntimeStorage } from '../src/legacy-runtime-readonly-inventory.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  let mutations = 0;
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem() { mutations++; throw new Error('read-only test storage'); },
    removeItem() { mutations++; throw new Error('read-only test storage'); },
    mutationCount() { return mutations; }
  };
}

test('empty legacy storage is readable but is not migration-ready', () => {
  const storage = memoryStorage();
  const result = inspectLegacyRuntimeStorage(storage);
  assert.equal(result.available, true);
  assert.equal(result.records.length, 4);
  assert.ok(result.records.every(record => record.readable && !record.present && !record.valid && record.bytes === 0));
  assert.deepEqual(result.pairing, { bamboo: true, multiEnemy: true });
  assert.equal(result.coverageComplete, true);
  assert.equal(result.validRecordCount, 0);
  assert.equal(result.migrationReady, false);
  assert.equal(result.safeToMigrate, false);
  assert.equal(storage.mutationCount(), 0);
});

test('unavailable storage is neither covered nor migration-ready', () => {
  const result = inspectLegacyRuntimeStorage(null);
  assert.equal(result.available, false);
  assert.equal(result.coverageComplete, false);
  assert.equal(result.validRecordCount, 0);
  assert.equal(result.migrationReady, false);
  assert.equal(result.safeToMigrate, false);
});

test('throwing getItem property getter fails closed without escaping', () => {
  const storage = {};
  Object.defineProperty(storage, 'getItem', {
    configurable: true,
    get() { throw new DOMException('Storage access denied', 'SecurityError'); }
  });
  const result = inspectLegacyRuntimeStorage(storage);
  assert.equal(result.available, false);
  assert.equal(result.coverageComplete, false);
  assert.equal(result.migrationReady, false);
  assert.equal(result.safeToMigrate, false);
});

test('getItem invocation failures are reported as incomplete read coverage', () => {
  const storage = {
    getItem() { throw new DOMException('Storage access denied', 'SecurityError'); }
  };
  const result = inspectLegacyRuntimeStorage(storage);
  assert.equal(result.available, true);
  assert.equal(result.records.length, 4);
  assert.ok(result.records.every(record => !record.readable && !record.present && !record.valid));
  assert.equal(result.coverageComplete, false);
  assert.equal(result.validRecordCount, 0);
  assert.equal(result.migrationReady, false);
  assert.equal(result.safeToMigrate, false);
});

test('malformed legacy records are reported and never repaired', () => {
  const storage = memoryStorage({
    'jianghu-q-save-v1': '{broken',
    'newjingyong2:bamboo-entry:v1': '{"bad":true}',
    'newjingyong2:bamboo-session:v1': '{"bad":true}',
    'newjingyong2:multi-enemy-session:v1': '{"bad":true}'
  });
  const result = inspectLegacyRuntimeStorage(storage);
  assert.ok(result.records.every(record => record.present && !record.valid));
  assert.equal(result.pairing.bamboo, false);
  assert.equal(result.pairing.multiEnemy, false);
  assert.equal(result.coverageComplete, true);
  assert.equal(result.validRecordCount, 0);
  assert.equal(result.migrationReady, false);
  assert.equal(result.safeToMigrate, false);
  assert.equal(storage.mutationCount(), 0);
});

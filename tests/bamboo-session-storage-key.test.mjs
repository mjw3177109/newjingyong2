import test from 'node:test';
import assert from 'node:assert/strict';
import { BAMBOO_SESSION_STORAGE_KEY } from '../src/bamboo-session-codec.js';
import { inspectLegacyRuntimeStorage } from '../src/legacy-runtime-readonly-inventory.js';

test('read-only inventory and session codec share the stable bamboo session key', () => {
  assert.equal(BAMBOO_SESSION_STORAGE_KEY, 'newjingyong2:bamboo-session:v1');
  const values = new Map([[BAMBOO_SESSION_STORAGE_KEY, null]]);
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem() { throw new Error('inventory must remain read-only'); },
    removeItem() { throw new Error('inventory must remain read-only'); }
  };
  const result = inspectLegacyRuntimeStorage(storage);
  const sessionRecord = result.records.find(record => record.key === BAMBOO_SESSION_STORAGE_KEY);
  assert.ok(sessionRecord);
  assert.equal(sessionRecord.present, false);
  assert.equal(result.safeToMigrate, true);
});

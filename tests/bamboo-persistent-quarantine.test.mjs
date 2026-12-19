import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_QUARANTINE_KEY, persistBambooRecoveryQuarantine, readBambooRecoveryQuarantine} from '../src/bamboo-persistent-quarantine.js';

function memoryStorage(seed = null) {
  const values = new Map(seed === null ? [] : [[BAMBOO_QUARANTINE_KEY, seed]]);
  return { values, getItem(key) { return values.has(key) ? values.get(key) : null; }, setItem(key, value) { values.set(key, String(value)); } };
}

test('quarantine marker persists and is read back across storage instances', () => {
  const first = memoryStorage();
  assert.equal(persistBambooRecoveryQuarantine(first, 'rollback-failed', 123).status, 'blocked');
  const second = memoryStorage(first.values.get(BAMBOO_QUARANTINE_KEY));
  assert.deepEqual(readBambooRecoveryQuarantine(second), {status:'blocked', reason:'rollback-failed', createdAt:123, preserveStoredData:true});
});

test('empty storage is clear without modifying stored data', () => {
  const storage = memoryStorage();
  assert.equal(readBambooRecoveryQuarantine(storage).status, 'clear');
  assert.equal(storage.values.size, 0);
});

test('malformed marker fails closed and remains untouched', () => {
  const storage = memoryStorage('{broken');
  assert.equal(readBambooRecoveryQuarantine(storage).status, 'blocked');
  assert.equal(storage.values.get(BAMBOO_QUARANTINE_KEY), '{broken');
});

test('storage read failure fails closed', () => {
  assert.equal(readBambooRecoveryQuarantine({getItem(){throw new Error('denied');}}).reason, 'storage-read-failed');
});

test('throwing getItem accessor fails closed without escaping', () => {
  const storage = Object.defineProperty({}, 'getItem', {get(){throw new Error('getter denied');}});
  assert.equal(readBambooRecoveryQuarantine(storage).reason, 'storage-read-failed');
});

test('write failure fails closed', () => {
  const storage = {getItem(){return null;}, setItem(){throw new Error('quota');}};
  assert.equal(persistBambooRecoveryQuarantine(storage, 'rollback-failed', 1).reason, 'storage-write-failed');
});

test('throwing Storage method accessors fail closed without escaping', () => {
  const getDenied = Object.defineProperty({}, 'getItem', {get(){throw new Error('getter denied');}});
  assert.equal(persistBambooRecoveryQuarantine(getDenied, 'rollback-failed', 1).reason, 'storage-write-failed');
  const setDenied = {getItem(){return null;}};
  Object.defineProperty(setDenied, 'setItem', {get(){throw new Error('setter getter denied');}});
  assert.equal(persistBambooRecoveryQuarantine(setDenied, 'rollback-failed', 1).reason, 'storage-write-failed');
});

test('invalid reason cannot be persisted', () => {
  assert.equal(persistBambooRecoveryQuarantine(memoryStorage(), 'raw-user-data', 1).reason, 'invalid-marker-input');
});

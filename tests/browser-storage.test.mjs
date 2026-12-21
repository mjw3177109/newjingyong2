import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveBrowserStorage} from '../src/browser-storage.js';

test('returns null when the browser localStorage getter throws', () => {
  const scope = Object.defineProperty({}, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); }
  });
  assert.equal(resolveBrowserStorage(scope), null);
});

test('returns null when a Storage method getter throws', () => {
  const storage = Object.defineProperty({}, 'getItem', {
    get() { throw new DOMException('blocked', 'SecurityError'); }
  });
  assert.equal(resolveBrowserStorage({localStorage: storage}), null);
});

test('returns null when required Storage methods are missing', () => {
  assert.equal(resolveBrowserStorage({localStorage: {getItem() {}, setItem() {}}}), null);
});

test('preserves the native Storage receiver for all operations', () => {
  const values = new Map();
  const storage = {
    getItem(key) { assert.equal(this, storage); return values.get(key) ?? null; },
    setItem(key, value) { assert.equal(this, storage); values.set(key, String(value)); },
    removeItem(key) { assert.equal(this, storage); values.delete(key); }
  };
  const safe = resolveBrowserStorage({localStorage: storage});
  assert.ok(safe);
  safe.setItem('save', 'checkpoint');
  assert.equal(safe.getItem('save'), 'checkpoint');
  safe.removeItem('save');
  assert.equal(safe.getItem('save'), null);
});

test('returns null when no browser scope is available', () => {
  assert.equal(resolveBrowserStorage(null), null);
});

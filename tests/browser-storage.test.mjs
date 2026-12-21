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

test('observes Storage methods replaced after the facade is resolved', () => {
  const values = new Map();
  const storage = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const safe = resolveBrowserStorage({localStorage: storage});
  assert.ok(safe);
  const original = storage.setItem;
  storage.setItem = function(key, value) {
    if (key === 'discard-me') return;
    return original.call(this, key, value);
  };
  safe.setItem('discard-me', 'value');
  assert.equal(safe.getItem('discard-me'), null);
  safe.setItem('keep-me', 'value');
  assert.equal(safe.getItem('keep-me'), 'value');
});

test('propagates an operation-time Storage method getter failure to the caller', () => {
  const storage = {
    getItem() { return null; },
    setItem() {},
    removeItem() {}
  };
  const safe = resolveBrowserStorage({localStorage: storage});
  Object.defineProperty(storage, 'setItem', {
    configurable: true,
    get() { throw new DOMException('blocked later', 'SecurityError'); }
  });
  assert.throws(() => safe.setItem('save', 'value'), {name: 'SecurityError'});
});

test('returns null when no browser scope is available', () => {
  assert.equal(resolveBrowserStorage(null), null);
});

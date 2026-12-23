import test from 'node:test';
import assert from 'node:assert/strict';
import { createApprovedDemoEncounter } from '../src/multi-enemy-encounter-catalog.js';
import { createMultiEnemyCombatSave, serializeMultiEnemyCombatSave } from '../src/multi-enemy-combat-save.js';
import { clearMultiEnemySession, loadMultiEnemySession, MULTI_ENEMY_SESSION_KEY, saveMultiEnemySession } from '../src/multi-enemy-session-storage.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key), values };
}

test('multi-enemy session round-trips a validated checkpoint and encounter envelope', () => {
  const storage = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(storage, '{"format":"fixture"}', combatSave), true);
  const loaded = loadMultiEnemySession(storage);
  assert.equal(loaded.checkpoint, '{"format":"fixture"}');
  assert.deepEqual(JSON.parse(loaded.combatSave).encounter, encounter);
});

test('multi-enemy session rejects malformed envelopes and oversized data', () => {
  const storage = memoryStorage();
  storage.setItem(MULTI_ENEMY_SESSION_KEY, JSON.stringify({ version: 2, checkpoint: '{}', combatSave: '{}' }));
  assert.equal(loadMultiEnemySession(storage), null);
  storage.setItem(MULTI_ENEMY_SESSION_KEY, 'x'.repeat(140000));
  assert.equal(loadMultiEnemySession(storage), null);
});

test('multi-enemy session clear is verified and unavailable storage fails closed', () => {
  const storage = memoryStorage();
  storage.setItem(MULTI_ENEMY_SESSION_KEY, '{}');
  assert.equal(clearMultiEnemySession(storage), true);
  assert.equal(storage.getItem(MULTI_ENEMY_SESSION_KEY), null);
  assert.equal(saveMultiEnemySession(null, '{}', '{}'), false);
  assert.equal(loadMultiEnemySession(null), null);
  assert.equal(clearMultiEnemySession(null), false);
});


test('failed read-back restores the previous valid session instead of losing it', () => {
  const base = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(base, '{"checkpoint":1}', combatSave), true);
  const previous = base.getItem(MULTI_ENEMY_SESSION_KEY);
  let corruptNextWrite = true;
  const flaky = {
    getItem: key => base.getItem(key),
    setItem: (key, value) => {
      if (corruptNextWrite) {
        corruptNextWrite = false;
        base.setItem(key, 'corrupted-write');
      } else base.setItem(key, value);
    },
    removeItem: key => base.removeItem(key)
  };
  assert.equal(saveMultiEnemySession(flaky, '{"checkpoint":2}', combatSave), false);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), previous);
  assert.equal(loadMultiEnemySession(base).checkpoint, '{"checkpoint":1}');
});

test('storage snapshot failure does not delete an existing session', () => {
  const base = memoryStorage();
  base.setItem(MULTI_ENEMY_SESSION_KEY, 'keep-me');
  const blocked = {
    getItem() { throw new Error('storage unavailable'); },
    setItem: base.setItem,
    removeItem: base.removeItem
  };
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(blocked, '{"checkpoint":3}', combatSave), false);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), 'keep-me');
});

test('failed clear verification restores the last valid session', () => {
  const base = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(base, '{"checkpoint":"preserve"}', combatSave), true);
  const previous = base.getItem(MULTI_ENEMY_SESSION_KEY);
  let failReadAfterRemove = true;
  const flaky = {
    getItem(key) {
      if (failReadAfterRemove && !base.values.has(key)) {
        failReadAfterRemove = false;
        throw new Error('read-back failed after removal');
      }
      return base.getItem(key);
    },
    setItem: base.setItem,
    removeItem: base.removeItem
  };
  assert.equal(clearMultiEnemySession(flaky), false);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), previous);
  assert.equal(loadMultiEnemySession(base).checkpoint, '{"checkpoint":"preserve"}');
});


test('clear snapshot failure leaves the existing session untouched', () => {
  const base = memoryStorage();
  base.setItem(MULTI_ENEMY_SESSION_KEY, 'preserve-without-snapshot');
  let mutations = 0;
  const blocked = {
    getItem() { throw new Error('snapshot read failed'); },
    setItem() { mutations += 1; },
    removeItem() { mutations += 1; }
  };
  assert.equal(clearMultiEnemySession(blocked), false);
  assert.equal(mutations, 0);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), 'preserve-without-snapshot');
});

test('clear that throws after deleting restores the exact previous session', () => {
  const base = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(base, '{"checkpoint":"preserve-after-throw"}', combatSave), true);
  const previous = base.getItem(MULTI_ENEMY_SESSION_KEY);
  let throwAfterDelete = true;
  const flaky = {
    getItem: key => base.getItem(key),
    setItem: base.setItem,
    removeItem(key) {
      base.removeItem(key);
      if (throwAfterDelete) {
        throwAfterDelete = false;
        throw new Error('remove reported failure after deleting');
      }
    }
  };
  assert.equal(clearMultiEnemySession(flaky), false);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), previous);
  assert.equal(loadMultiEnemySession(base).checkpoint, '{"checkpoint":"preserve-after-throw"}');
});


test('clear reports failure when rollback itself is unavailable after a destructive error', () => {
  const base = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  assert.equal(saveMultiEnemySession(base, '{"checkpoint":"rollback-unavailable"}', combatSave), true);
  let removalAttempted = false;
  const flaky = {
    getItem: key => base.getItem(key),
    removeItem(key) {
      base.removeItem(key);
      if (!removalAttempted) {
        removalAttempted = true;
        throw new Error('remove failed after deleting');
      }
    },
    setItem() { throw new Error('rollback write unavailable'); }
  };
  assert.equal(clearMultiEnemySession(flaky), false);
  assert.equal(base.getItem(MULTI_ENEMY_SESSION_KEY), null);
  assert.equal(loadMultiEnemySession(base), null);
});


test('terminal multi-enemy outcome persists its final checkpoint without an active encounter', () => {
  const storage = memoryStorage();
  const checkpoint = JSON.stringify({ format: 'terminal', victory: true });
  assert.equal(saveMultiEnemySession(storage, checkpoint, null), true);
  const loaded = loadMultiEnemySession(storage);
  assert.equal(loaded.checkpoint, checkpoint);
  assert.equal(loaded.combatSave, null);
});

test('legacy version-1 active encounter envelopes remain readable', () => {
  const storage = memoryStorage();
  const encounter = createApprovedDemoEncounter();
  const combatSave = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(100, encounter));
  storage.setItem(MULTI_ENEMY_SESSION_KEY, JSON.stringify({
    version: 1, checkpoint: '{"legacy":true}', combatSave
  }));
  const loaded = loadMultiEnemySession(storage);
  assert.equal(loaded.checkpoint, '{"legacy":true}');
  assert.deepEqual(JSON.parse(loaded.combatSave).encounter, encounter);
});

test('version-1 envelopes cannot use null combat state reserved for version 2', () => {
  const storage = memoryStorage();
  storage.setItem(MULTI_ENEMY_SESSION_KEY, JSON.stringify({
    version: 1, checkpoint: '{"legacy":true}', combatSave: null
  }));
  assert.equal(loadMultiEnemySession(storage), null);
});

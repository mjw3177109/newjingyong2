import test from 'node:test';
import assert from 'node:assert/strict';
import {saveBambooSession, saveBambooSessionWithResult, loadBambooSession, clearBambooSession, BAMBOO_SESSION_STORAGE_KEY} from '../src/bamboo-session-storage.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); },
  };
}

test('valid original-demo position round-trips without changing V2 saves', () => {
  const storage = memoryStorage();
  const position = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, position), true);
  assert.deepEqual(loadBambooSession(storage), position);
  assert.equal(clearBambooSession(storage), true);
  assert.equal(loadBambooSession(storage), null);
});

test('invalid positions never overwrite a previous checkpoint', () => {
  const storage = memoryStorage();
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, valid), true);
  assert.equal(saveBambooSession(storage, {regionId:'bamboo-pass',position:{x:4,y:1}}), false);
  assert.deepEqual(loadBambooSession(storage), valid);
});

test('corrupt storage and storage exceptions fail closed', () => {
  const storage = memoryStorage();
  storage.setItem(BAMBOO_SESSION_STORAGE_KEY, '{bad json');
  assert.equal(loadBambooSession(storage), null);
  const broken = {getItem(){throw Error('denied');},setItem(){throw Error('quota');},removeItem(){throw Error('denied');}};
  assert.equal(loadBambooSession(broken), null);
  assert.equal(saveBambooSession(broken, {regionId:'bamboo-pass',position:{x:2,y:4}}), false);
  assert.equal(clearBambooSession(broken), false);
});

test('silent or altered writes must not be reported as successful', () => {
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  const dropped = {setItem(){},getItem(){return null;}};
  assert.equal(saveBambooSession(dropped, valid), false);
  const altered = {setItem(){},getItem(){return '{}';}};
  assert.equal(saveBambooSession(altered, valid), false);
  const noReadback = {setItem(){}};
  assert.equal(saveBambooSession(noReadback, valid), false);
});

test('silent, altered, or unreadable deletes cannot claim a cleared checkpoint', () => {
  const key = BAMBOO_SESSION_STORAGE_KEY;
  const retained = {getItem: () => '{"still":"present"}', removeItem() {}};
  assert.equal(clearBambooSession(retained), false);
  const unreadable = {removeItem() {}};
  assert.equal(clearBambooSession(unreadable), false);
  const altered = {getItem: () => '{}', removeItem() {}};
  assert.equal(clearBambooSession(altered), false);
  const empty = {getItem: () => null, removeItem() {}};
  assert.equal(clearBambooSession(empty), true);
  const storage = memoryStorage();
  storage.setItem(key, 'checkpoint');
  assert.equal(clearBambooSession(storage), true);
  assert.equal(storage.getItem(key), null);
});

test('a failed pre-write snapshot read prevents mutation; delete readback still fails closed', () => {
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  let writes = 0;
  const writeUnreadable = {
    setItem() { writes += 1; },
    getItem() { throw Error('read access revoked'); },
  };
  assert.equal(saveBambooSession(writeUnreadable, valid), false);
  assert.equal(writes, 0);
  let deleted = false;
  const deleteUnreadable = {
    removeItem() { deleted = true; },
    getItem() { throw Error('read access revoked'); },
  };
  assert.equal(clearBambooSession(deleteUnreadable), false);
  assert.equal(deleted, true);
});

test('region operations do not touch an unrelated V2 save key', () => {
  const storage = memoryStorage();
  storage.setItem('newjingyong2:save:v2', 'opaque-v2-save');
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, valid), true);
  assert.equal(clearBambooSession(storage), true);
  assert.equal(storage.getItem('newjingyong2:save:v2'), 'opaque-v2-save');
});

test('storage method failures preserve an existing checkpoint and unrelated save', () => {
  const key = BAMBOO_SESSION_STORAGE_KEY;
  const storage = memoryStorage();
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, valid), true);
  storage.setItem('newjingyong2:save:v2', 'untouched');
  const before = storage.getItem(key);
  const failingWrite = {
    getItem: k => storage.getItem(k),
    setItem() { throw Error('quota exceeded'); },
  };
  assert.equal(saveBambooSession(failingWrite, valid), false);
  const failingDelete = {
    getItem: k => storage.getItem(k),
    removeItem() { throw Error('permission denied'); },
  };
  assert.equal(clearBambooSession(failingDelete), false);
  assert.equal(storage.getItem(key), before);
  assert.equal(storage.getItem('newjingyong2:save:v2'), 'untouched');
});

test('missing storage methods and throwing property getters fail closed', () => {
  const valid = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(null, valid), false);
  assert.equal(loadBambooSession(null), null);
  assert.equal(clearBambooSession(null), false);
  assert.equal(saveBambooSession({}, valid), false);
  assert.equal(loadBambooSession({}), null);
  assert.equal(clearBambooSession({}), false);
  const throwingGetters = {};
  for (const method of ['getItem', 'setItem', 'removeItem']) {
    Object.defineProperty(throwingGetters, method, {
      get() { throw Error('storage API blocked'); },
    });
  }
  assert.equal(saveBambooSession(throwingGetters, valid), false);
  assert.equal(loadBambooSession(throwingGetters), null);
  assert.equal(clearBambooSession(throwingGetters), false);
});


test('write-after-apply exceptions roll back the exact previous checkpoint', () => {
  const storage = memoryStorage();
  const oldSession = {regionId:'bamboo-pass',position:{x:2,y:4}};
  const nextSession = {regionId:'bamboo-pass',position:{x:3,y:4}};
  assert.equal(saveBambooSession(storage, oldSession), true);
  const before = storage.getItem(BAMBOO_SESSION_STORAGE_KEY);
  let failOnce = true;
  const adapter = {
    getItem: key => storage.getItem(key),
    setItem(key, value) {
      storage.setItem(key, value);
      if (failOnce) { failOnce = false; throw Error('write applied then quota error'); }
    },
    removeItem: key => storage.removeItem(key),
  };
  assert.equal(saveBambooSession(adapter, nextSession), false);
  assert.equal(storage.getItem(BAMBOO_SESSION_STORAGE_KEY), before);
  assert.deepEqual(loadBambooSession(storage), oldSession);
});

test('readback mismatch rolls back a newly written checkpoint', () => {
  const storage = memoryStorage();
  const oldSession = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, oldSession), true);
  const before = storage.getItem(BAMBOO_SESSION_STORAGE_KEY);
  let reads = 0;
  const adapter = {
    getItem(key) {
      reads += 1;
      return reads === 1 ? storage.getItem(key) : 'mismatched-readback';
    },
    setItem: (key, value) => storage.setItem(key, value),
    removeItem: key => storage.removeItem(key),
  };
  assert.equal(saveBambooSession(adapter, {regionId:'bamboo-pass',position:{x:3,y:4}}), false);
  assert.equal(storage.getItem(BAMBOO_SESSION_STORAGE_KEY), before);
});

test('a failed initial snapshot read never attempts a write', () => {
  let writes = 0;
  const adapter = {
    getItem() { throw Error('snapshot unavailable'); },
    setItem() { writes += 1; },
    removeItem() {},
  };
  assert.equal(saveBambooSession(adapter, {regionId:'bamboo-pass',position:{x:3,y:4}}), false);
  assert.equal(writes, 0);
});

test('rollback restores absence when no prior checkpoint existed', () => {
  const storage = memoryStorage();
  let failOnce = true;
  const adapter = {
    getItem: key => storage.getItem(key),
    setItem(key, value) {
      storage.setItem(key, value);
      if (failOnce) { failOnce = false; throw Error('post-write failure'); }
    },
    removeItem: key => storage.removeItem(key),
  };
  assert.equal(saveBambooSession(adapter, {regionId:'bamboo-pass',position:{x:3,y:4}}), false);
  assert.equal(storage.getItem(BAMBOO_SESSION_STORAGE_KEY), null);
});


test('detailed save outcomes distinguish success, safe rollback, and unavailable snapshot', () => {
  const storage = memoryStorage();
  const first = {regionId:'bamboo-pass',position:{x:2,y:4}};
  const next = {regionId:'bamboo-pass',position:{x:3,y:4}};
  assert.deepEqual(saveBambooSessionWithResult(storage, first), {status:'saved'});

  let failOnce = true;
  const writeThenThrow = {
    getItem: key => storage.getItem(key),
    setItem(key, value) {
      storage.setItem(key, value);
      if (failOnce) { failOnce = false; throw Error('write applied then failed'); }
    },
    removeItem: key => storage.removeItem(key),
  };
  assert.deepEqual(saveBambooSessionWithResult(writeThenThrow, next), {status:'rolled_back'});
  assert.deepEqual(loadBambooSession(storage), first);

  let writes = 0;
  const unreadable = {
    getItem() { throw Error('snapshot denied'); },
    setItem() { writes += 1; },
  };
  assert.deepEqual(saveBambooSessionWithResult(unreadable, next), {status:'snapshot_unavailable'});
  assert.equal(writes, 0);
  assert.deepEqual(saveBambooSessionWithResult(storage, null), {status:'invalid_session'});
});

test('detailed save outcome reports rollback_failed when compensation cannot be verified', () => {
  const storage = memoryStorage();
  const original = {regionId:'bamboo-pass',position:{x:2,y:4}};
  assert.equal(saveBambooSession(storage, original), true);
  let writes = 0;
  const brokenCompensation = {
    getItem: key => storage.getItem(key),
    setItem(key, value) {
      writes += 1;
      if (writes === 1) {
        storage.setItem(key, value);
        throw Error('primary write applied then failed');
      }
      throw Error('rollback denied');
    },
    removeItem: key => storage.removeItem(key),
  };
  assert.deepEqual(
    saveBambooSessionWithResult(brokenCompensation, {regionId:'bamboo-pass',position:{x:3,y:4}}),
    {status:'rollback_failed'}
  );
});

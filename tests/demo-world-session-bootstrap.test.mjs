import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {bootstrapWorldSessionRuntime} from '../src/region-world-session-bootstrap.js';
import {VILLAGE_RETURN} from '../src/region-travel.js';

function storageFixture(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    dump() { return Object.fromEntries(values); }
  };
}

const keys = {
  regionKey: 'legacy:region:v1',
  checkpointKey: 'legacy:checkpoint:v1',
  worldKey: 'demo:world-session:v1'
};

const initial = {
  regionId: 'qingzhu-village',
  position: { ...VILLAGE_RETURN },
  player: { hp: 100, maxHp: 100, silver: 20 },
  inventory: ['清心草'],
  flags: { demoQuestAccepted: false }
};

test('bootstrap initializes and restores the trusted demo registry runtime', () => {
  const storage = storageFixture();
  const world = createDemoWorldRegistry();
  const first = bootstrapWorldSessionRuntime({ storage, world, keys, initial });
  assert.ok(first);
  assert.equal(first.origin, 'initialized');
  assert.equal(first.snapshot().activeRegionId, 'qingzhu-village');

  const second = bootstrapWorldSessionRuntime({
    storage,
    world: createDemoWorldRegistry(),
    keys,
    initial
  });
  assert.ok(second);
  assert.equal(second.origin, 'restored');
  assert.deepEqual(second.snapshot(), first.snapshot());
  assert.equal(storage.getItem(keys.worldKey) !== null, true);
});

test('bootstrap fails closed on a partial legacy pair without creating a world save', () => {
  const storage = storageFixture({ [keys.regionKey]: 'legacy-region-present' });
  const runtime = bootstrapWorldSessionRuntime({
    storage,
    world: createDemoWorldRegistry(),
    keys,
    initial
  });
  assert.equal(runtime, null);
  assert.equal(storage.getItem(keys.worldKey), null);
  assert.deepEqual(storage.dump(), { [keys.regionKey]: 'legacy-region-present' });
});

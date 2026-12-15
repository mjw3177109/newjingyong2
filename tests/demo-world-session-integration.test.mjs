import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {createWorldSessionRuntime} from '../src/region-world-session-runtime.js';
import {resolveWorldExit, validateWorldPosition} from '../src/region-world.js';
import {VILLAGE_GATE, VILLAGE_RETURN} from '../src/region-travel.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

const initial = {
  regionId: 'qingzhu-village',
  position: { ...VILLAGE_RETURN },
  player: { hp: 100, maxHp: 100, silver: 20 },
  inventory: ['清心草'],
  flags: { demoQuestAccepted: false }
};

test('trusted demo registry and World Session runtime persist a two-region round trip', () => {
  const world = createDemoWorldRegistry();
  const storage = memoryStorage();
  const key = 'demo:integrated-world:v1';
  const runtime = createWorldSessionRuntime({ storage, world, key, initial });
  assert.ok(runtime);
  assert.equal(runtime.origin, 'initialized');

  const atVillageExit = runtime.snapshot();
  assert.equal(atVillageExit.activeRegionId, 'qingzhu-village');
  assert.deepEqual(atVillageExit.position, VILLAGE_RETURN);

  assert.equal(runtime.commit({
    ...atVillageExit,
    position: { ...VILLAGE_GATE },
    regionId: atVillageExit.activeRegionId
  }), true);

  const villageExit = resolveWorldExit(world, 'qingzhu-village', VILLAGE_GATE);
  assert.deepEqual(villageExit, {regionId:'bamboo-pass', position:BAMBOO_PASS.entry});
  assert.equal(validateWorldPosition(world, villageExit), true);
  assert.equal(resolveWorldExit(world, 'qingzhu-village', {x:VILLAGE_GATE.x-1,y:VILLAGE_GATE.y}), null);

  const atPass = runtime.snapshot();
  assert.equal(runtime.commit({
    ...atPass,
    activeRegionId: villageExit.regionId,
    regionId: villageExit.regionId,
    position: villageExit.position
  }), true);
  assert.equal(runtime.snapshot().activeRegionId, 'bamboo-pass');

  const passExit = resolveWorldExit(world, 'bamboo-pass', BAMBOO_PASS.exit);
  assert.deepEqual(passExit, {regionId:'qingzhu-village', position:VILLAGE_RETURN});
  assert.equal(validateWorldPosition(world, passExit), true);

  const returned = runtime.snapshot();
  assert.equal(runtime.commit({
    ...returned,
    activeRegionId: passExit.regionId,
    regionId: passExit.regionId,
    position: passExit.position
  }), true);

  const restored = createWorldSessionRuntime({
    storage, world, key, initial
  });
  assert.ok(restored);
  assert.equal(restored.origin, 'restored');
  assert.equal(restored.snapshot().activeRegionId, 'qingzhu-village');
  assert.deepEqual(restored.snapshot().position, VILLAGE_RETURN);
  assert.deepEqual(restored.snapshot().inventory, ['清心草']);
});

test('integrated runtime rejects a blocked village position without advancing memory or storage', () => {
  const world = createDemoWorldRegistry();
  const storage = memoryStorage();
  const key = 'demo:integrated-world:v1';
  const runtime = createWorldSessionRuntime({ storage, world, key, initial });
  assert.ok(runtime);
  const before = runtime.snapshot();
  const rawBefore = storage.getItem(key);

  assert.equal(runtime.commit({
    ...before,
    regionId: 'qingzhu-village',
    position: { x: 7, y: 6 }
  }), false);
  assert.deepEqual(runtime.snapshot(), before);
  assert.equal(storage.getItem(key), rawBefore);
});

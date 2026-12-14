import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {getWorldRegion, reachableWorldRegions, resolveWorldExit, validateWorldPosition} from '../src/region-world.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {VILLAGE_GATE, VILLAGE_RETURN} from '../src/region-travel.js';

test('demo world factory creates one trusted connected village/pass registry', () => {
  const world = createDemoWorldRegistry();
  assert.ok(world);
  assert.deepEqual(reachableWorldRegions(world, 'qingzhu-village'), ['qingzhu-village', 'bamboo-pass']);
  assert.deepEqual(reachableWorldRegions(world, 'bamboo-pass'), ['bamboo-pass', 'qingzhu-village']);
  assert.deepEqual(resolveWorldExit(world, 'qingzhu-village', VILLAGE_GATE), {
    regionId: 'bamboo-pass', position: BAMBOO_PASS.entry
  });
  assert.deepEqual(resolveWorldExit(world, 'bamboo-pass', BAMBOO_PASS.exit), {
    regionId: 'qingzhu-village', position: VILLAGE_RETURN
  });
});

test('demo world registry rejects blocked actors and invalid coordinates', () => {
  const world = createDemoWorldRegistry();
  assert.equal(validateWorldPosition(world, {
    regionId: 'qingzhu-village', position: {x: 1, y: 1}
  }), true);
  assert.equal(validateWorldPosition(world, {
    regionId: 'qingzhu-village', position: {x: 16, y: 9}
  }), false);
  assert.equal(validateWorldPosition(world, {
    regionId: 'qingzhu-village', position: {x: 7, y: 6}
  }), false);
  assert.equal(validateWorldPosition(world, {
    regionId: 'qingzhu-village', position: {x: 25, y: 7}
  }), false);
  assert.equal(getWorldRegion(world, 'qingzhu-village').name, '青竹村');
});

test('factory returns a new trusted identity and no caller-owned mutable region references', () => {
  const first = createDemoWorldRegistry();
  const second = createDemoWorldRegistry();
  assert.ok(first && second);
  assert.notEqual(first, second);
  assert.equal(validateWorldPosition(structuredClone(first), {
    regionId: 'qingzhu-village', position: {x: 1, y: 1}
  }), false);
});

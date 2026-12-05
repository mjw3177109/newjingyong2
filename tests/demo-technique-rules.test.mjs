import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_TECHNIQUES,
  canUseDemoTechnique,
  resolveDemoTechnique
} from '../src/demo-technique-rules.js';

const valid = () => ({
  playerMp: 20,
  attack: 12,
  weaponBonus: 4,
  enemyHp: 40
});

test('original demo techniques expose stable costs and labels', () => {
  assert.equal(DEMO_TECHNIQUES.bamboo_thrust.name, '竹影点穴');
  assert.equal(DEMO_TECHNIQUES.bamboo_thrust.mpCost, 8);
  assert.equal(DEMO_TECHNIQUES.returning_wind.mpCost, 12);
});

test('technique availability rejects unknown skills and insufficient MP', () => {
  assert.equal(canUseDemoTechnique(valid(), 'bamboo_thrust'), true);
  assert.equal(canUseDemoTechnique({...valid(), playerMp: 7}, 'bamboo_thrust'), false);
  assert.equal(canUseDemoTechnique(valid(), 'missing'), false);
});

test('technique resolution computes damage and MP without mutating input', () => {
  const state = valid();
  const before = structuredClone(state);
  assert.deepEqual(resolveDemoTechnique(state, 'bamboo_thrust'), {
    techniqueId: 'bamboo_thrust',
    mpCost: 8,
    remainingMp: 12,
    damage: 20,
    remainingEnemyHp: 20
  });
  assert.deepEqual(state, before);
});

test('strong technique doubles attack plus equipment bonus and clamps lethal damage', () => {
  assert.deepEqual(resolveDemoTechnique({...valid(), enemyHp: 10}, 'returning_wind'), {
    techniqueId: 'returning_wind',
    mpCost: 12,
    remainingMp: 8,
    damage: 10,
    remainingEnemyHp: 0
  });
});

test('invalid snapshots fail closed and never produce a partial result', () => {
  for (const snapshot of [
    null,
    {...valid(), playerMp: -1},
    {...valid(), playerMp: 1.5},
    {...valid(), attack: 0},
    {...valid(), weaponBonus: -1},
    {...valid(), enemyHp: 0}
  ]) {
    assert.equal(canUseDemoTechnique(snapshot, 'bamboo_thrust'), false);
    assert.equal(resolveDemoTechnique(snapshot, 'bamboo_thrust'), null);
  }
});

test('prototype property names are not accepted as technique identifiers', () => {
  for (const id of ['constructor', 'toString', '__proto__', 'valueOf', '', null, 7]) {
    assert.equal(canUseDemoTechnique(valid(), id), false);
    assert.equal(resolveDemoTechnique(valid(), id), null);
  }
});

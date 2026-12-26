import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, DEMO_SWORD, attackDamage } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { resolveEngineMultiEnemyTurn } from '../src/multi-enemy-engine-adapter.js';

const roster = () => createMultiEnemyEncounter([
  { id: 'scout', name: '山道斥候', hp: 30, maxHp: 30, attack: 3 },
  { id: 'guard', name: '竹林守卫', hp: 24, maxHp: 24, attack: 2 }
]);

test('adapter derives unarmed damage from the existing engine', () => {
  const state = initialState();
  assert.equal(attackDamage(state), 12);
  const result = resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  });
  assert.equal(result.encounter.enemies[0].hp, 18);
  assert.equal(result.damageTaken, 5);
});

test('adapter derives equipped weapon damage without accepting caller damage', () => {
  const state = initialState();
  state.inventory.push(DEMO_SWORD);
  state.equipment.weapon = DEMO_SWORD;
  assert.equal(attackDamage(state), 16);
  const result = resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  });
  assert.equal(result.encounter.enemies[0].hp, 14);
  assert.equal(result.damageTaken, 5);
});

test('adapter rejects caller-supplied damage and malformed commands', () => {
  const state = initialState();
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout', damage: 9999
  }), null);
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'guard', targetId: 'scout'
  }), null);
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'missing'
  }), null);
});

test('adapter leaves the original engine state and encounter unchanged', () => {
  const state = initialState();
  const encounter = roster();
  const beforeState = structuredClone(state);
  const beforeEncounter = structuredClone(encounter);
  resolveEngineMultiEnemyTurn(state, encounter, {
    type: 'attack', targetId: 'scout'
  });
  assert.deepEqual(state, beforeState);
  assert.deepEqual(encounter, beforeEncounter);
});

test('adapter rejects equipped weapons that are absent from inventory', () => {
  const state = initialState();
  state.equipment.weapon = DEMO_SWORD;
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter rejects unknown equipment keys and malformed inventory', () => {
  const state = initialState();
  state.equipment.cheatBonus = 999;
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
  const malformed = initialState();
  malformed.inventory = null;
  assert.equal(resolveEngineMultiEnemyTurn(malformed, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter rejects unknown weapon identifiers even when present in inventory', () => {
  const state = initialState();
  state.inventory.push('伪造神兵');
  state.equipment.weapon = '伪造神兵';
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter fails closed when equipment or player accessors throw', () => {
  const equipmentState = initialState();
  Object.defineProperty(equipmentState, 'equipment', {
    enumerable: true, get() { throw new Error('blocked equipment getter'); }
  });
  assert.equal(resolveEngineMultiEnemyTurn(equipmentState, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);

  const playerState = initialState();
  Object.defineProperty(playerState, 'player', {
    enumerable: true, get() { throw new Error('blocked player getter'); }
  });
  assert.equal(resolveEngineMultiEnemyTurn(playerState, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter fails closed when proxy traps throw during exact-key validation', () => {
  const state = initialState();
  state.equipment = new Proxy(state.equipment, {
    ownKeys() { throw new Error('blocked ownKeys'); }
  });
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter snapshots command data and rejects changing command accessors', () => {
  const state = initialState();
  const command = { targetId: 'scout' };
  Object.defineProperty(command, 'type', {
    enumerable: true,
    get() { return 'attack'; }
  });
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), command), null);
});

test('adapter rejects sparse or accessor-backed inventory arrays', () => {
  const sparse = initialState();
  sparse.inventory = new Array(1);
  assert.equal(resolveEngineMultiEnemyTurn(sparse, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);

  const accessor = initialState();
  Object.defineProperty(accessor.inventory, '0', {
    enumerable: true,
    configurable: true,
    get() { return DEMO_SWORD; }
  });
  assert.equal(resolveEngineMultiEnemyTurn(accessor, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter rejects non-plain records and never trusts inherited command fields', () => {
  const state = initialState();
  const inherited = Object.create({ type: 'attack', targetId: 'scout' });
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), inherited), null);

  const player = Object.create(state.player);
  state.player = player;
  assert.equal(resolveEngineMultiEnemyTurn(state, roster(), {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter snapshots and rejects accessor-backed encounter records and enemies', () => {
  const state = initialState();
  const hostileEncounter = roster();
  Object.defineProperty(hostileEncounter, 'round', {
    enumerable: true, get() { throw new Error('encounter getter'); }
  });
  assert.equal(resolveEngineMultiEnemyTurn(state, hostileEncounter, {
    type: 'attack', targetId: 'scout'
  }), null);

  const hostileEnemyEncounter = roster();
  Object.defineProperty(hostileEnemyEncounter.enemies[0], 'hp', {
    enumerable: true, get() { throw new Error('enemy hp getter'); }
  });
  assert.equal(resolveEngineMultiEnemyTurn(state, hostileEnemyEncounter, {
    type: 'attack', targetId: 'scout'
  }), null);
});

test('adapter rejects sparse encounter rosters and snapshots nested arrays', () => {
  const state = initialState();
  const sparseEncounter = roster();
  sparseEncounter.enemies = new Array(2);
  assert.equal(resolveEngineMultiEnemyTurn(state, sparseEncounter, {
    type: 'attack', targetId: 'scout'
  }), null);

  const encounter = roster();
  const before = structuredClone(encounter);
  const result = resolveEngineMultiEnemyTurn(state, encounter, {
    type: 'attack', targetId: 'scout'
  });
  assert.ok(result);
  assert.notEqual(result.encounter, encounter);
  assert.notEqual(result.encounter.enemies, encounter.enemies);
  assert.notEqual(result.encounter.enemies[0], encounter.enemies[0]);
  assert.deepEqual(encounter, before);
});

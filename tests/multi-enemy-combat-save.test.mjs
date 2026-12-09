import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { createMultiEnemyCombatSave, serializeMultiEnemyCombatSave, parseMultiEnemyCombatSave } from '../src/multi-enemy-combat-save.js';

function fixture() {
  return createMultiEnemyEncounter([
    { id: 'raider_a', name: '竹林试炼甲', hp: 12, maxHp: 100, attack: 2 },
    { id: 'scout', name: '山道斥候', hp: 9, maxHp: 20, attack: 3 }
  ]);
}

test('versioned multi-enemy save round-trips without changing encounter data', () => {
  const save = createMultiEnemyCombatSave(80, fixture());
  const encoded = serializeMultiEnemyCombatSave(save);
  assert.ok(encoded);
  assert.deepEqual(parseMultiEnemyCombatSave(encoded), save);
});

test('save envelope rejects unknown fields and invalid player HP', () => {
  const encounter = fixture();
  assert.equal(createMultiEnemyCombatSave(0, encounter), null);
  assert.equal(createMultiEnemyCombatSave(80, { ...encounter, injected: true }), null);
  const valid = createMultiEnemyCombatSave(80, encounter);
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify({ ...valid, debug: true })), null);
});

test('save parser rejects malformed, oversized, and unsupported versions', () => {
  assert.equal(parseMultiEnemyCombatSave('{'), null);
  assert.equal(parseMultiEnemyCombatSave(' '.repeat(65537)), null);
  const save = createMultiEnemyCombatSave(80, fixture());
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify({ ...save, version: 2 })), null);
});

test('save creation and parsing return detached snapshots', () => {
  const save = createMultiEnemyCombatSave(80, fixture());
  save.encounter.enemies[0].hp = 1;
  assert.equal(fixture().enemies[0].hp, 12);
  const encoded = serializeMultiEnemyCombatSave(createMultiEnemyCombatSave(80, fixture()));
  const parsed = parseMultiEnemyCombatSave(encoded);
  parsed.encounter.enemies[0].hp = 2;
  assert.equal(fixture().enemies[0].hp, 12);
});

test('save parser rejects forged roster identity and immutable base stats', () => {
  const valid = createMultiEnemyCombatSave(80, fixture());
  const forgedName = structuredClone(valid);
  forgedName.encounter.enemies[0].name = '伪造角色';
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify(forgedName)), null);
  const forgedAttack = structuredClone(valid);
  forgedAttack.encounter.enemies[0].attack = 999;
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify(forgedAttack)), null);
  const forgedMaxHp = structuredClone(valid);
  forgedMaxHp.encounter.enemies[0].maxHp = 9999;
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify(forgedMaxHp)), null);
  const unknown = structuredClone(valid);
  unknown.encounter.enemies[0].id = 'unknown';
  assert.equal(parseMultiEnemyCombatSave(JSON.stringify(unknown)), null);
});

test('save parser permits legitimate current HP damage while preserving roster stats', () => {
  const valid = createMultiEnemyCombatSave(80, fixture());
  valid.encounter.enemies[0].hp = 1;
  const parsed = parseMultiEnemyCombatSave(JSON.stringify(valid));
  assert.equal(parsed.encounter.enemies[0].hp, 1);
  assert.equal(parsed.encounter.enemies[0].maxHp, 100);
});

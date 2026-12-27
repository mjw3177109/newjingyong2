import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import {
  resolveMultiEnemyPlayerTurn,
  resolveMultiEnemyPlayerTurnAfterEngineEffect
} from '../src/multi-enemy-combat-controller.js';

const encounter = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '山道喽啰甲', hp: 5, maxHp: 5, attack: 2 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 9, maxHp: 9, attack: 3 }
]);
const snapshot = (playerHp = 20) => ({ encounter: encounter(), playerHp });

test('attack resolves enemy phase and advances round', () => {
  const result = resolveMultiEnemyPlayerTurn(snapshot(), { targetId:'raider_a', damage:2 });
  assert.equal(result.outcome,'continue');
  assert.equal(result.playerHp,15);
  assert.equal(result.damageTaken,5);
  assert.equal(result.encounter.round,2);
});
test('final enemy defeat skips retaliation', () => {
  const one = createMultiEnemyEncounter([{id:'raider_a',name:'山道喽啰甲',hp:5,maxHp:5,attack:9}]);
  const result = resolveMultiEnemyPlayerTurn({encounter:one,playerHp:10},{targetId:'raider_a',damage:5});
  assert.equal(result.outcome,'victory');
  assert.equal(result.playerHp,10);
  assert.equal(result.damageTaken,0);
});
test('defeat stops at zero and does not advance round', () => {
  const result = resolveMultiEnemyPlayerTurn(snapshot(3),{targetId:'raider_a',damage:1});
  assert.equal(result.outcome,'defeat');
  assert.equal(result.playerHp,0);
  assert.equal(result.encounter.round,1);
});
test('invalid target, damage, player HP, and extra command fields are rejected', () => {
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(),{targetId:'missing',damage:1}),null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(),{targetId:'raider_a',damage:0}),null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(0),{targetId:'raider_a',damage:1}),null);
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(),{targetId:'raider_a',damage:1,cheat:true}),null);
});
test('source snapshot is not mutated', () => {
  const before=snapshot();
  const result=resolveMultiEnemyPlayerTurn(before,{targetId:'raider_a',damage:1});
  assert.equal(before.encounter.enemies[0].hp,5);
  assert.equal(before.encounter.round,1);
  assert.equal(result.encounter.round,2);
});
test('guard halves each enemy hit for one round', () => {
  const result=resolveMultiEnemyPlayerTurn(snapshot(),{type:'guard'});
  assert.equal(result.outcome,'continue');
  assert.equal(result.damageTaken,3);
  assert.equal(result.playerHp,17);
  assert.equal(result.encounter.round,2);
});
test('guard rejects extra fields and stops on defeat', () => {
  assert.equal(resolveMultiEnemyPlayerTurn(snapshot(),{type:'guard',damage:0}),null);
  const result=resolveMultiEnemyPlayerTurn(snapshot(2),{type:'guard'});
  assert.equal(result.outcome,'defeat');
  assert.equal(result.playerHp,0);
  assert.equal(result.encounter.round,1);
});
test('drink is rejected until potion inventory and healing are atomic', () => {
  const before=snapshot();
  assert.equal(resolveMultiEnemyPlayerTurn(before,{type:'drink'}),null);
  assert.equal(before.encounter.round,1);
  assert.equal(before.playerHp,20);
});
test('engine-owned healing is applied before enemy retaliation', () => {
  const before=snapshot(10);
  const result=resolveMultiEnemyPlayerTurnAfterEngineEffect(before,25,30);
  assert.equal(result.outcome,'continue');
  assert.equal(result.damageTaken,5);
  assert.equal(result.playerHp,20);
  assert.equal(result.encounter.round,2);
  assert.equal(before.playerHp,10);
  assert.equal(before.encounter.round,1);
});
test('engine effect rejects non-healing or out-of-range HP', () => {
  const before=snapshot(10);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before,9,30),null);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before,10000,10000),null);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before,NaN,30),null);
});
test('engine effect rejects HP above the validated player maximum HP', () => {
  const before = snapshot(90);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before, 101, 100), null);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before, 100, 0), null);
  assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(before, 100, 10000), null);
  const valid = resolveMultiEnemyPlayerTurnAfterEngineEffect(before, 100, 100);
  assert.equal(valid.playerHp, 95);
});

test('both turn entrypoints reject malformed nested encounter snapshots without throwing', () => {
  for (const malformed of [null, {}, { version:1 }, { ...encounter(), round:0 }]) {
    const input = { encounter: malformed, playerHp: 20 };
    assert.doesNotThrow(() => resolveMultiEnemyPlayerTurn(input, { type:'guard' }));
    assert.equal(resolveMultiEnemyPlayerTurn(input, { type:'guard' }), null);
    assert.doesNotThrow(() => resolveMultiEnemyPlayerTurnAfterEngineEffect(input, 25, 30));
    assert.equal(resolveMultiEnemyPlayerTurnAfterEngineEffect(input, 25, 30), null);
  }
});

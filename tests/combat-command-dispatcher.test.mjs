import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');
const activeCombat = (overrides = {}) => ({
  ...initialState(),
  player: { ...initialState().player, x: 18, y: 7, mp: 20 },
  quest: 'active',
  combat: { enemyHp: 28, enemyMaxHp: 28, guard: false },
  ...overrides
});
const approvedEncounter = () => createMultiEnemyEncounter([
  { id: 'raider_a', name: '竹林试炼甲', hp: 100, maxHp: 100, attack: 2 },
  { id: 'scout', name: '山道斥候', hp: 20, maxHp: 20, attack: 3 }
]);

test('ordinary action and technique share one normalized result contract', () => {
  const ordinary = dispatchCombatCommand(activeCombat(), { type: 'action', action: 'guard' }, learned);
  assert.equal(ordinary.outcome, 'continue');
  assert.equal(ordinary.state.combat.guard, false, 'guard is consumed by the opponent response');
  assert.equal(ordinary.state.player.hp, 97);
  assert.equal(ordinary.progression, learned);

  const technique = dispatchCombatCommand(activeCombat({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } }),
    { type: 'technique', techniqueId: 'bamboo_thrust' }, learned);
  assert.equal(technique.outcome, 'victory');
  assert.equal(technique.state.combat, null);
  assert.equal(technique.state.flags.banditBeaten, true);
  assert.notEqual(technique.progression, learned);
});

test('flee and lethal ordinary attack report terminal outcomes consistently', () => {
  const fled = dispatchCombatCommand(activeCombat(), { type: 'action', action: 'flee' }, learned);
  assert.equal(fled.outcome, 'fled');
  assert.equal(fled.state.combat, null);

  const state = activeCombat({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } });
  const beaten = dispatchCombatCommand(state, { type: 'action', action: 'attack' }, learned);
  assert.equal(beaten.outcome, 'victory');
  assert.equal(beaten.state.flags.banditBeaten, true);
});

test('dispatcher routes an ID-only target to the engine-owned multi-enemy gateway', () => {
  const state = activeCombat({ combat: null });
  const encounter = approvedEncounter();
  const result = dispatchCombatCommand(state,
    { type: 'multi-enemy-attack', encounter, targetId: 'raider_a' }, learned);
  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.player.hp, 95, 'both living enemies retaliate for 2 + 3 damage');
  assert.equal(result.damageTaken, 5);
  assert.equal(result.encounter.enemies[0].hp, 88, 'engine attackDamage applies 12 damage to the selected target');
  assert.equal(result.progression, learned);
  assert.equal(state.player.hp, 100, 'input snapshot remains immutable');
});

test('dispatcher rejects forged roster data and malformed multi-enemy commands', () => {
  const state = activeCombat({ combat: null });
  const forged = createMultiEnemyEncounter([
    { id: 'raider_a', name: '伪造名称', hp: 100, maxHp: 100, attack: 2 }
  ]);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-attack', encounter: forged, targetId: 'raider_a' }, learned), null);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-attack', encounter: approvedEncounter(), targetId: 'raider_a', debug: true }, learned), null);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-attack', encounter: approvedEncounter(), targetId: 3 }, learned), null);
  assert.equal(dispatchCombatCommand(activeCombat(),
    { type: 'multi-enemy-attack', encounter: approvedEncounter(), targetId: 'raider_a' }, learned), null,
    'multi-enemy entry cannot overlap legacy combat');
});

test('malformed or unknown commands are rejected without mutating the input', () => {
  const state = activeCombat();
  const before = structuredClone(state);
  assert.equal(dispatchCombatCommand(state, { type: 'action', action: 'teleport' }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'action', action: 'attack', debug: true }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'technique', techniqueId: '__proto__' }, learned), null);
  assert.equal(dispatchCombatCommand(state, { type: 'unknown' }, learned), null);
  assert.deepEqual(state, before);
});

test('commands outside combat are rejected', () => {
  assert.equal(dispatchCombatCommand(initialState(), { type: 'action', action: 'attack' }, learned), null);
});


test('dispatcher routes multi-enemy guard through the engine-owned command boundary', () => {
  const state = activeCombat({ combat: null });
  const encounter = approvedEncounter();
  const result = dispatchCombatCommand(state,
    { type: 'multi-enemy-guard', encounter }, learned);
  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.outcome, 'continue');
  assert.ok(result.playerHp === undefined || result.state.player.hp < 100);
  assert.equal(result.progression, learned);
  assert.equal(state.player.hp, 100, 'input snapshot remains immutable');
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-guard', encounter, debug: true }, learned), null);
});


test('dispatcher routes multi-enemy drink through the engine-owned command boundary', () => {
  const state = activeCombat({ combat: null, player: { ...initialState().player, x: 18, y: 7, hp: 70, mp: 20 }, inventory: ['回春散'] });
  const result = dispatchCombatCommand(state,
    { type: 'multi-enemy-drink', encounter: approvedEncounter() }, learned);
  assert.ok(result);
  assert.equal(result.mode, 'multi-enemy');
  assert.equal(result.outcome, 'continue');
  assert.equal(result.healed, 30);
  assert.equal(result.damageTaken, 5);
  assert.equal(result.state.player.hp, 95);
  assert.equal(result.state.inventory.length, 0);
  assert.equal(state.player.hp, 70);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-drink', encounter: approvedEncounter(), debug: true }, learned), null);
  assert.equal(dispatchCombatCommand(state,
    { type: 'multi-enemy-drink', encounter: approvedEncounter() }, null)?.progression, null);
  assert.equal(dispatchCombatCommand(activeCombat(), 
    { type: 'multi-enemy-drink', encounter: approvedEncounter() }, learned), null,
    'multi-enemy drink cannot overlap a legacy single-enemy combat');
  const noPotion = { ...state, inventory: [] };
  assert.equal(dispatchCombatCommand(noPotion,
    { type: 'multi-enemy-drink', encounter: approvedEncounter() }, learned), null,
    'the dispatcher must preserve the gateway inventory gate');
});

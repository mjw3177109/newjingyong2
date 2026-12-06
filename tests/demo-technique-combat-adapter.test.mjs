import test from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION } from '../src/engine.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';
import { applyDemoTechniqueTurn } from '../src/demo-technique-combat-adapter.js';

const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');
const combatState = (overrides = {}) => ({
  version: SAVE_VERSION,
  player: { x: 6, y: 8, hp: 100, maxHp: 100, mp: 20, maxMp: 40, silver: 10 },
  equipment: { weapon: null },
  combat: { enemyHp: 28, enemyMaxHp: 28, guard: false },
  journal: [],
  ...overrides
});

test('learned technique spends MP, damages enemy and allows one retaliation', () => {
  const before = combatState();
  const result = applyDemoTechniqueTurn(before, learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.player.mp, 12);
  assert.equal(result.state.combat.enemyHp, 12);
  assert.equal(result.state.player.hp, 94);
  assert.equal(before.player.mp, 20, 'input state remains immutable');
});

test('equipped demo weapon bonus is included exactly once in technique damage', () => {
  const before = combatState({ equipment: { weapon: '竹纹短剑' } });
  const result = applyDemoTechniqueTurn(before, learned, 'bamboo_thrust');
  assert.equal(result.state.combat.enemyHp, 8, '16 attack + 4 technique power = 20 damage');
  assert.ok(result.state.journal.some(entry => /造成 20 点伤害/.test(entry)), 'damage entry remains in the bounded journal after retaliation is prepended');
});

test('insufficient MP or unlearned technique is a no-op', () => {
  const lowMp = combatState({ player: { ...combatState().player, mp: 7 } });
  assert.equal(applyDemoTechniqueTurn(lowMp, learned, 'bamboo_thrust'), null);
  assert.equal(applyDemoTechniqueTurn(combatState(), createDemoTechniqueProgression(), 'bamboo_thrust'), null);
});

test('lethal technique ends combat before retaliation', () => {
  const state = combatState({ combat: { enemyHp: 1, enemyMaxHp: 28, guard: false } });
  const result = applyDemoTechniqueTurn(state, learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'victory');
  assert.equal(result.state.combat, null);
  assert.equal(result.state.player.hp, 100);
});

test('guard reduces retaliation and is consumed by the turn', () => {
  const state = combatState({ combat: { enemyHp: 28, enemyMaxHp: 28, guard: true } });
  const result = applyDemoTechniqueTurn(state, learned, 'bamboo_thrust');
  assert.equal(result.state.player.hp, 97);
  assert.equal(result.state.combat.guard, false);
});

test('fatal retaliation uses the existing demo recovery location and HP', () => {
  const state = combatState({ player: { ...combatState().player, hp: 6, x: 7, y: 8 } });
  const result = applyDemoTechniqueTurn(state, learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.player.hp, 50);
  assert.deepEqual([result.state.player.x, result.state.player.y], [5, 8]);
  assert.equal(result.state.combat, null);
});

test('legacy V2 state is rejected; adapter requires the current V3 player schema', () => {
  const legacy = combatState({ version: 2 });
  assert.equal(applyDemoTechniqueTurn(legacy, learned, 'bamboo_thrust'), null);
});

test('malformed state is rejected without throwing', () => {
  assert.equal(applyDemoTechniqueTurn(null, learned, 'bamboo_thrust'), null);
  assert.equal(applyDemoTechniqueTurn(combatState({ player: {} }), learned, 'bamboo_thrust'), null);
  assert.equal(applyDemoTechniqueTurn(combatState({ player: { ...combatState().player, mp: 41 } }), learned, 'bamboo_thrust'), null);
});

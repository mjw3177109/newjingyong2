import test from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, battle, battleTechnique } from '../src/engine.js';
import { createDemoTechniqueProgression, learnDemoTechnique } from '../src/demo-technique-progression.js';

const learned = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');
const makeState = (overrides = {}) => ({
  version: SAVE_VERSION,
  player: { x: 18, y: 7, hp: 100, maxHp: 100, mp: 20, maxMp: 40, silver: 10 },
  quest: 'active',
  flags: { herbTaken: false, banditBeaten: false },
  equipment: { weapon: null },
  combat: { enemyHp: 1, enemyMaxHp: 28, guard: false },
  dialog: '',
  journal: [],
  ...overrides
});

test('engine owns lethal technique victory flag and does not retaliate', () => {
  const before = makeState();
  const result = battleTechnique(before, learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'victory');
  assert.equal(result.state.combat, null);
  assert.equal(result.state.flags.banditBeaten, true);
  assert.equal(result.state.player.hp, 100);
  assert.ok(result.state.journal.some(line => line.includes('试炼胜利')));
  assert.equal(before.flags.banditBeaten, false, 'input state remains immutable');
});

test('repeat technique victory preserves the existing completion flag without first-clear messaging', () => {
  const result = battleTechnique(makeState({
    quest: 'completed',
    player: { ...makeState().player, x: 7, y: 7 },
    flags: { herbTaken: true, banditBeaten: true }
  }), learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'victory');
  assert.equal(result.state.flags.banditBeaten, true);
  assert.ok(result.state.journal.some(line => line.includes('不重复发放任务奖励')));
  assert.ok(!result.state.journal.some(line => line.includes('返回竹隐老人处复命')));
});

test('nonlethal technique uses the adapter turn but leaves victory flag unset', () => {
  const result = battleTechnique(makeState({
    combat: { enemyHp: 28, enemyMaxHp: 28, guard: false }
  }), learned, 'bamboo_thrust');
  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.flags.banditBeaten, false);
  assert.equal(result.state.player.mp, 12);
  assert.equal(result.state.player.hp, 94);
});

test('unlearned, insufficient-MP and malformed encounters are rejected without mutation', () => {
  const before = makeState();
  assert.equal(battleTechnique(before, createDemoTechniqueProgression(), 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, mp: 7 }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    combat: { enemyHp: 29, enemyMaxHp: 28, guard: false }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(before.player.mp, 20);
  assert.equal(before.flags.banditBeaten, false);
});

test('technique settlement rejects unaccepted quests, active dialogs and inconsistent quest flags', () => {
  assert.equal(battleTechnique(makeState({ quest: 'unstarted' }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({ dialog: '对话尚未结束' }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    quest: 'active',
    flags: { herbTaken: false, banditBeaten: true }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    quest: 'completed',
    flags: { herbTaken: true, banditBeaten: false }
  }), learned, 'bamboo_thrust'), null);
});

test('technique settlement rejects combat objects with unrecognized fields', () => {
  const state = makeState({
    combat: { enemyHp: 1, enemyMaxHp: 28, guard: false, rewardGranted: true }
  });
  assert.equal(battleTechnique(state, learned, 'bamboo_thrust'), null);
  assert.equal(state.combat.rewardGranted, true, 'rejected input remains untouched');
});

test('technique settlement rejects malformed dialog types and noncanonical flags', () => {
  assert.equal(battleTechnique(makeState({ dialog: 7 }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    flags: { herbTaken: false, banditBeaten: false, debug: true }
  }), learned, 'bamboo_thrust'), null);
});

test('technique settlement rejects invalid player vitals and impossible combat locations', () => {
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, hp: 0 }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, hp: 101 }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, mp: 41 }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, x: 5, y: 8 }
  }), learned, 'bamboo_thrust'), null);
  assert.equal(battleTechnique(makeState({
    player: { ...makeState().player, debug: true }
  }), learned, 'bamboo_thrust'), null);
});


test('ordinary battle rejects malformed combat snapshots without consuming a turn', () => {
  const malformedEnemy = makeState({
    combat: { enemyHp: 29, enemyMaxHp: 28, guard: false }
  });
  const malformedPlayer = makeState({
    player: { ...makeState().player, hp: 0 }
  });
  const malformedDialog = makeState({ dialog: '对话仍在进行' });
  for (const state of [malformedEnemy, malformedPlayer, malformedDialog]) {
    const before = structuredClone(state);
    const result = battle(state, 'attack');
    assert.deepEqual(result, before);
    assert.deepEqual(state, before, 'rejected state is not mutated');
  }
});

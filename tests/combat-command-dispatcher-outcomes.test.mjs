import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, startRematch } from '../src/engine.js';
import { createDemoTechniqueProgression } from '../src/demo-technique-progression.js';
import { dispatchCombatCommand } from '../src/combat-command-dispatcher.js';

const progression = createDemoTechniqueProgression();
function combatState(overrides = {}) {
  return {
    ...initialState(),
    player: { ...initialState().player, x: 18, y: 7, hp: 1 },
    quest: 'active',
    combat: { enemyHp: 28, enemyMaxHp: 28, guard: false },
    ...overrides
  };
}

test('lethal enemy response reports defeat and returns the demo player to the village checkpoint', () => {
  const before = combatState();
  const result = dispatchCombatCommand(before, { type: 'action', action: 'attack' }, progression);

  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.combat, null);
  assert.equal(result.state.player.hp, 50);
  assert.deepEqual([result.state.player.x, result.state.player.y], [5, 8]);
  assert.equal(before.player.hp, 1, 'the input snapshot remains immutable');
});

test('a valid combat potion consumes one item, heals, and still resolves the enemy response', () => {
  const before = combatState({
    player: { ...combatState().player, hp: 20 },
    inventory: ['回春散']
  });
  const result = dispatchCombatCommand(before, { type: 'action', action: 'drink' }, progression);

  assert.equal(result.outcome, 'continue');
  assert.equal(result.state.player.hp, 44);
  assert.deepEqual(result.state.inventory, []);
  assert.equal(before.player.hp, 20);
  assert.deepEqual(before.inventory, ['回春散']);
});

test('an unusable potion is rejected without consuming an enemy turn or an item', () => {
  const before = combatState({ inventory: [] });
  assert.equal(
    dispatchCombatCommand(before, { type: 'action', action: 'drink' }, progression),
    null
  );
  assert.equal(before.player.hp, 1);
  assert.deepEqual(before.inventory, []);
});


test('a defeated post-quest rematch is not misreported as victory by its persistent quest flag', () => {
  const ready = initialState();
  ready.quest = 'completed';
  ready.flags.herbTaken = true;
  ready.flags.banditBeaten = true;
  ready.inventory = ['清心草', '竹纹短剑'];
  ready.player.x = 7;
  ready.player.y = 5;
  ready.player.hp = 3;
  const active = startRematch(ready);
  const result = dispatchCombatCommand(active, { type: 'action', action: 'guard' }, progression);

  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.combat, null);
  assert.equal(result.state.quest, 'completed');
  assert.equal(result.state.flags.banditBeaten, true);
  assert.equal(result.state.player.hp, 50);
});

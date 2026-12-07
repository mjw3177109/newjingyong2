// Guard regression coverage: malformed snapshots must fail closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, canDrinkPotion, interact} from '../src/engine.js';

const legalCombatState = (state) => {
  const ready = structuredClone(state);
  ready.quest = 'active';
  ready.player.x = 18;
  ready.player.y = 8;
  return interact(ready);
};

test('shared potion availability guard only enables a valid combat heal', () => {
  const base = initialState();
  const fighting = legalCombatState({...base, player:{...base.player, hp:70}, inventory:['回春散']});

  assert.equal(canDrinkPotion(null), false);
  assert.equal(canDrinkPotion(undefined), false);
  assert.equal(canDrinkPotion({combat:{}, player:null, inventory:['回春散']}), false,
    'missing player');
  assert.equal(canDrinkPotion({combat:{}, player:{hp:70,maxHp:100}, inventory:null}), false,
    'invalid inventory');
  assert.equal(canDrinkPotion({combat:{}, player:{hp:100,maxHp:100}, inventory:['回春散']}), false,
    'full health with minimal state');
  assert.equal(canDrinkPotion(base), false, 'no active combat');
  assert.equal(canDrinkPotion({...fighting, inventory:[]}), false, 'no potion');
  assert.equal(canDrinkPotion({...fighting, player:{...fighting.player, hp:100}}), false,
    'full health');
  assert.equal(canDrinkPotion(fighting), true, 'combat, missing health and stock');
});

test('shared potion availability guard rejects malformed combat snapshots', () => {
  const base = initialState();
  const fighting = {...base, combat:{enemyHp:28, enemyMaxHp:28, guard:false},
    player:{...base.player, hp:70}, inventory:['回春散']};
  for (const combat of [
    {}, {enemyHp:0, enemyMaxHp:28, guard:false},
    {enemyHp:29, enemyMaxHp:28, guard:false},
    {enemyHp:10, enemyMaxHp:27, guard:false},
    {enemyHp:10, enemyMaxHp:28, guard:0},
    null,
  ]) assert.equal(canDrinkPotion({...fighting, combat}), false, JSON.stringify(combat));
});

test('shared potion availability guard does not mutate the supplied state', () => {
  const base = initialState();
  const fighting = {...base, combat:{enemyHp:28, enemyMaxHp:28, guard:false},
    player:{...base.player, hp:70}, inventory:['回春散']};
  const before = structuredClone(fighting);
  assert.equal(canDrinkPotion(fighting), true);
  assert.deepEqual(fighting, before);
});


test('battle drink rejects malformed combat without consuming a turn, item, or log entry', async () => {
  const {battle} = await import('../src/engine.js');
  const base = initialState();
  const state = {...legalCombatState({...base, player:{...base.player, hp:70}, inventory:['回春散']}),
    combat:{enemyHp:0, enemyMaxHp:28, guard:false}};
  const before = structuredClone(state);
  assert.deepEqual(battle(state, 'drink'), before);
  assert.equal(state.inventory.length, 1);
  assert.equal(state.player.hp, 70);
  assert.equal(state.combat.enemyHp, 0);
  assert.deepEqual(state.journal, before.journal);
});

test('battle drink applies the shared guard before changing a valid combat state', async () => {
  const {battle} = await import('../src/engine.js');
  const base = initialState();
  const state = {...base, combat:{enemyHp:28, enemyMaxHp:28, guard:false},
    player:{...base.player, hp:70}, inventory:['回春散']};
  const next = battle(state, 'drink');
  assert.equal(next.inventory.length, 0);
  assert.equal(next.player.hp, 94);
  assert.equal(next.combat.enemyHp, 28);
  assert.equal(next.player.hp, 94, 'heal is capped by available missing HP');
  assert.equal(state.inventory.length, 1, 'input snapshot remains unchanged');
});

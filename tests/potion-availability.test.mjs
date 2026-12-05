// Guard regression coverage: malformed snapshots must fail closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, canDrinkPotion} from '../src/engine.js';

test('shared potion availability guard only enables a valid combat heal', () => {
  const base = initialState();
  const fighting = {...base, combat:{enemyHp:28, enemyMaxHp:28, guard:false},
    player:{...base.player, hp:70}, inventory:['回春散']};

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

import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createMultiEnemyEncounter } from '../src/multi-enemy-battle.js';
import { commitMultiEnemyEngineTurn } from '../src/multi-enemy-engine-turn.js';

// Original demo-only fixtures; these are not jin.swf enemy or combat values.
const encounter = (enemies = [
  { id: 'raider_a', name: '山道喽啰甲', hp: 12, maxHp: 12, attack: 3 },
  { id: 'raider_b', name: '山道喽啰乙', hp: 8, maxHp: 8, attack: 4 }
]) => createMultiEnemyEncounter(enemies);

test('commits one validated attack and enemy phase to a detached world snapshot', () => {
  const world = initialState();
  const battle = encounter();
  const result = commitMultiEnemyEngineTurn(world, battle, {
    type: 'attack', targetId: 'raider_a'
  });
  assert.equal(result.outcome, 'continue');
  assert.equal(result.encounter.enemies[0].hp, 0);
  assert.equal(result.encounter.enemies[1].hp, 8);
  assert.equal(result.state.player.hp, 96);
  assert.equal(world.player.hp, 100);
  assert.equal(battle.enemies[0].hp, 12);
});

test('commits defense and applies the enemy-phase guard reduction', () => {
  const world = initialState();
  const result = commitMultiEnemyEngineTurn(world, encounter(), { type: 'guard' });
  assert.equal(result.outcome, 'continue');
  assert.equal(result.damageTaken, 4);
  assert.equal(result.state.player.hp, 96);
  assert.equal(world.player.hp, 100);
});

test('does not apply enemy damage after the encounter reaches victory', () => {
  const world = initialState();
  const battle = encounter([
    { id: 'last_enemy', name: '试炼木偶', hp: 12, maxHp: 12, attack: 90 }
  ]);
  const result = commitMultiEnemyEngineTurn(world, battle, {
    type: 'attack', targetId: 'last_enemy'
  });
  assert.equal(result.outcome, 'victory');
  assert.equal(result.damageTaken, 0);
  assert.equal(result.state.player.hp, 100);
  assert.equal(result.encounter.status, 'victory');
});

test('returns defeat without mutating the source world or encounter', () => {
  const world = initialState();
  world.player.hp = 10;
  const battle = encounter([
    { id: 'heavy_a', name: '木桩甲', hp: 20, maxHp: 20, attack: 80 },
    { id: 'heavy_b', name: '木桩乙', hp: 20, maxHp: 20, attack: 80 }
  ]);
  const result = commitMultiEnemyEngineTurn(world, battle, { type: 'guard' });
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.state.player.hp, 0);
  assert.equal(world.player.hp, 10);
  assert.equal(battle.round, 1);
});

test('rejects malformed commands and invalid engine state without partial writes', () => {
  const world = initialState();
  const battle = encounter();
  assert.equal(commitMultiEnemyEngineTurn(world, battle, {
    type: 'attack', targetId: 'raider_a', damage: 999
  }), null);
  assert.equal(commitMultiEnemyEngineTurn({ ...world, equipment: { weapon: 'missing' } },
    battle, { type: 'attack', targetId: 'raider_a' }), null);
  assert.equal(world.player.hp, 100);
  assert.equal(battle.enemies[0].hp, 12);
});

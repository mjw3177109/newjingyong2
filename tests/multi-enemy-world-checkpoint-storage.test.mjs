import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {createMultiEnemyEncounter} from '../src/multi-enemy-battle.js';
import {
  saveWorldCheckpoint, loadWorldCheckpoint,
  saveMultiEnemyWorldCheckpoint, loadMultiEnemyWorldCheckpoint,
  WORLD_CHECKPOINT_STORAGE_KEY
} from '../src/world-checkpoint-storage.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key,value) => values.set(key,String(value)),
    removeItem: key => values.delete(key)
  };
}
function checkpoint() {
  const game = initialState();
  return {game,eventHistory:{DEMO_ONLY:true},bambooSession:null};
}
function encounter() {
  return createMultiEnemyEncounter([
    {id:'demo-a',name:'Demo A',hp:12,maxHp:12,attack:3},
    {id:'demo-b',name:'Demo B',hp:18,maxHp:18,attack:4}
  ]);
}

test('multi-enemy session round-trips through the existing single checkpoint key',()=>{
  const storage=memoryStorage(), state=checkpoint(), battle=encounter();
  assert.equal(saveMultiEnemyWorldCheckpoint(storage,{...state,encounter:battle}),true);
  assert.equal(typeof storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),'string');
  assert.deepEqual(loadMultiEnemyWorldCheckpoint(storage),{...state,encounter:battle});
  // The generic loader must not misclassify a valid battle envelope as corruption.
  assert.deepEqual(loadWorldCheckpoint(storage),{...state,encounter:battle});
});

test('legacy world-only saves remain readable and can be replaced by a battle envelope',()=>{
  const storage=memoryStorage(), state=checkpoint(), battle=encounter();
  assert.equal(saveWorldCheckpoint(storage,state),true);
  assert.deepEqual(loadWorldCheckpoint(storage),{...state,bambooSession:null});
  assert.equal(saveMultiEnemyWorldCheckpoint(storage,{...state,encounter:battle}),true);
  assert.deepEqual(loadMultiEnemyWorldCheckpoint(storage),{...state,encounter:battle});
  assert.deepEqual(loadWorldCheckpoint(storage),{...state,encounter:battle});
});

test('invalid battle state and failed writes preserve the previous authoritative value',()=>{
  const storage=memoryStorage(), state=checkpoint();
  assert.equal(saveWorldCheckpoint(storage,state),true);
  const before=storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY);
  assert.equal(saveMultiEnemyWorldCheckpoint(storage,{...state,encounter:{bad:true}}),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
  const silent={getItem:key=>storage.getItem(key),setItem(){},removeItem:key=>storage.removeItem(key)};
  assert.equal(saveMultiEnemyWorldCheckpoint(silent,{...state,encounter:encounter()}),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
});

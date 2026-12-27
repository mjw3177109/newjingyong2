import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {VILLAGE_GATE,enterBambooPass} from '../src/region-travel.js';
import {createMultiEnemyEncounter} from '../src/multi-enemy-battle.js';
import {saveWorldCheckpoint,loadWorldCheckpoint,loadMultiEnemyWorldCheckpoint,saveMultiEnemyWorldCheckpoint,clearWorldCheckpoint,WORLD_CHECKPOINT_STORAGE_KEY} from '../src/world-checkpoint-storage.js';

function memoryStorage() {
  const data=new Map();
  return {
    getItem:key=>data.has(key)?data.get(key):null,
    setItem:(key,value)=>data.set(key,String(value)),
    removeItem:key=>data.delete(key)
  };
}
function villageCheckpoint() {
  const initial=initialState();
  return {game:{...initial,player:{...initial.player,...VILLAGE_GATE}},eventHistory:{DEMO_INTRO_SEEN:true}};
}
function encounter() {
  return createMultiEnemyEncounter([{id:'demo-a',name:'Demo A',hp:12,maxHp:12,attack:3}]);
}

test('world checkpoint storage saves and restores village progress through one key',()=>{
  const storage=memoryStorage(), checkpoint=villageCheckpoint();
  assert.equal(saveWorldCheckpoint(storage,checkpoint),true);
  assert.deepEqual(loadWorldCheckpoint(storage),{...checkpoint,bambooSession:null});
  assert.equal(typeof storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),'string');
});

test('world checkpoint storage preserves validated region session and unrelated saves',()=>{
  const storage=memoryStorage(), checkpoint=villageCheckpoint();
  const session=enterBambooPass(checkpoint.game);
  storage.setItem('jianghu-q-save-v2','untouched');
  assert.equal(saveWorldCheckpoint(storage,{...checkpoint,bambooSession:session}),true);
  assert.deepEqual(loadWorldCheckpoint(storage),{...checkpoint,bambooSession:session});
  assert.equal(storage.getItem('jianghu-q-save-v2'),'untouched');
});

test('invalid checkpoint never overwrites the previous valid world checkpoint',()=>{
  const storage=memoryStorage(), checkpoint=villageCheckpoint();
  assert.equal(saveWorldCheckpoint(storage,checkpoint),true);
  const before=storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY);
  assert.equal(saveWorldCheckpoint(storage,{game:{bad:true}}),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
  assert.deepEqual(loadWorldCheckpoint(storage),{...checkpoint,bambooSession:null});
});

test('silent or throwing writes fail closed and restore the previous checkpoint',()=>{
  const storage=memoryStorage(), checkpoint=villageCheckpoint();
  assert.equal(saveWorldCheckpoint(storage,checkpoint),true);
  const before=storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY);
  const changed={...checkpoint,eventHistory:{...checkpoint.eventHistory,WRITE_PROBE:true}};
  const silent={getItem:key=>storage.getItem(key),setItem(){},removeItem:key=>storage.removeItem(key)};
  assert.equal(saveWorldCheckpoint(silent,changed),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
  const throwing={getItem:key=>storage.getItem(key),setItem(){throw Error('quota');},removeItem:key=>storage.removeItem(key)};
  assert.equal(saveWorldCheckpoint(throwing,changed),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
});

test('corrupt data, inaccessible storage and incomplete adapters fail closed',()=>{
  const storage=memoryStorage();
  storage.setItem(WORLD_CHECKPOINT_STORAGE_KEY,'{broken');
  assert.equal(loadWorldCheckpoint(storage),null);
  assert.equal(loadWorldCheckpoint(null),null);
  assert.equal(saveWorldCheckpoint({},villageCheckpoint()),false);
  assert.equal(clearWorldCheckpoint({}),false);
  const denied={getItem(){throw Error('denied');},setItem(){},removeItem(){}};
  assert.equal(loadWorldCheckpoint(denied),null);
  assert.equal(saveWorldCheckpoint(denied,villageCheckpoint()),false);
});

test('clear verifies deletion and leaves unrelated V2 save untouched',()=>{
  const storage=memoryStorage(), checkpoint=villageCheckpoint();
  storage.setItem('jianghu-q-save-v2','keep');
  assert.equal(saveWorldCheckpoint(storage,checkpoint),true);
  assert.equal(clearWorldCheckpoint(storage),true);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),null);
  assert.equal(storage.getItem('jianghu-q-save-v2'),'keep');
  const retained={getItem:key=>storage.getItem(key),setItem:(key,value)=>storage.setItem(key,value),removeItem(){}};
  assert.equal(saveWorldCheckpoint(retained,checkpoint),true);
  const before=storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY);
  assert.equal(clearWorldCheckpoint(retained),false);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),before);
});

test('unreadable prior state is never replaced with an undefined rollback value',()=>{
  let writes=0,deletes=0;
  const unreadable={getItem(){throw Error('read denied');},setItem(){writes++;},removeItem(){deletes++;}};
  assert.equal(saveWorldCheckpoint(unreadable,villageCheckpoint()),false);
  assert.equal(clearWorldCheckpoint(unreadable),false);
  assert.equal(writes,0);
  assert.equal(deletes,0);
});

test('generic world loader preserves an encounter stored in the canonical key',()=>{
  const storage=memoryStorage(), game=villageCheckpoint(), roster=encounter();
  assert.equal(saveMultiEnemyWorldCheckpoint(storage,{...game,encounter:roster}),true);
  const restored=loadWorldCheckpoint(storage);
  assert.deepEqual(restored.game,game.game);
  assert.deepEqual(restored.eventHistory,game.eventHistory);
  assert.deepEqual(restored.encounter,roster);
  assert.deepEqual(loadMultiEnemyWorldCheckpoint(storage),{...game,bambooSession:null,encounter:roster});
});

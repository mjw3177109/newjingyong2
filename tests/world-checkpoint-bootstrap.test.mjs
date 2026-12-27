import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {encodeCheckpoint} from '../src/browser-checkpoint.js';
import {createMultiEnemyEncounter} from '../src/multi-enemy-battle.js';
import {VILLAGE_GATE} from '../src/region-travel.js';
import {encodeWorldCheckpoint} from '../src/world-checkpoint.js';
import {encodeMultiEnemyWorldCheckpoint} from '../src/multi-enemy-world-checkpoint.js';
import {WORLD_CHECKPOINT_STORAGE_KEY} from '../src/world-checkpoint-storage.js';
import {LEGACY_GAME_SAVE_KEY} from '../src/world-checkpoint-legacy-migration.js';
import {bootstrapWorldCheckpoint} from '../src/world-checkpoint-bootstrap.js';

function memoryStorage(seed={}) {
  const data=new Map(Object.entries(seed));
  return {
    getItem:key=>data.has(key)?data.get(key):null,
    setItem:(key,value)=>data.set(key,String(value)),
    removeItem:key=>data.delete(key)
  };
}
function gameAtGate() {
  const game=initialState();
  return {...game,player:{...game.player,...VILLAGE_GATE}};
}

test('restores an existing valid world checkpoint ahead of stale legacy save',()=>{
  const oldGame=gameAtGate();
  const newer={...oldGame,player:{...oldGame.player,silver:77}};
  const storage=memoryStorage({
    [WORLD_CHECKPOINT_STORAGE_KEY]:encodeWorldCheckpoint({game:newer,eventHistory:{NEW:true}}),
    [LEGACY_GAME_SAVE_KEY]:encodeCheckpoint(oldGame,{OLD:true})
  });
  const result=bootstrapWorldCheckpoint(storage);
  assert.equal(result.status,'restored');
  assert.equal(result.source,'world');
  assert.equal(result.checkpoint.game.player.silver,77);
  assert.deepEqual(result.checkpoint.eventHistory,{NEW:true});
});

test('fails closed on a corrupt world key instead of migrating stale legacy state',()=>{
  const legacy=encodeCheckpoint(gameAtGate(),{OLD:true});
  const corrupt='not-json';
  const storage=memoryStorage({
    [WORLD_CHECKPOINT_STORAGE_KEY]:corrupt,
    [LEGACY_GAME_SAVE_KEY]:legacy
  });
  const result=bootstrapWorldCheckpoint(storage);
  assert.equal(result.status,'invalid-world-checkpoint');
  assert.equal(result.checkpoint,null);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),corrupt);
});

test('migrates a valid legacy village checkpoint only when world key is absent',()=>{
  const game=gameAtGate(),history={LEGACY:true};
  const storage=memoryStorage({[LEGACY_GAME_SAVE_KEY]:encodeCheckpoint(game,history)});
  const result=bootstrapWorldCheckpoint(storage);
  assert.equal(result.status,'restored');
  assert.equal(result.source,'legacy-migration');
  assert.deepEqual(result.checkpoint,{game,eventHistory:history,bambooSession:null});
  assert.notEqual(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),null);
});

test('does not mutate storage when access is unavailable',()=>{
  const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');},removeItem(){throw Error('denied');}};
  assert.deepEqual(bootstrapWorldCheckpoint(denied),{status:'storage-unavailable',checkpoint:null});
  assert.deepEqual(bootstrapWorldCheckpoint(null),{status:'storage-unavailable',checkpoint:null});
});

test('bootstraps a valid multi-enemy envelope without falling back to legacy data',()=>{
  const game=gameAtGate();
  const encounter=createMultiEnemyEncounter([{id:'demo-a',name:'Demo A',hp:12,maxHp:12,attack:3}]);
  const raw=encodeMultiEnemyWorldCheckpoint({game,eventHistory:{DEMO:true},encounter});
  const storage=memoryStorage({
    [WORLD_CHECKPOINT_STORAGE_KEY]:raw,
    [LEGACY_GAME_SAVE_KEY]:encodeCheckpoint(game,{STALE:true})
  });
  const result=bootstrapWorldCheckpoint(storage);
  assert.equal(result.status,'restored');
  assert.equal(result.source,'world');
  assert.deepEqual(result.checkpoint.game,game);
  assert.deepEqual(result.checkpoint.eventHistory,{DEMO:true});
  assert.deepEqual(result.checkpoint.encounter,encounter);
  assert.equal(storage.getItem(WORLD_CHECKPOINT_STORAGE_KEY),raw);
});

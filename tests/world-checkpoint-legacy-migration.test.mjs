import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {encodeCheckpoint} from '../src/browser-checkpoint.js';
import {VILLAGE_GATE,enterBambooPass,moveBambooSession} from '../src/region-travel.js';
import {encodeBambooSession} from '../src/bamboo-session-codec.js';
import {WORLD_CHECKPOINT_STORAGE_KEY,loadWorldCheckpoint} from '../src/world-checkpoint-storage.js';
import {
  migrateLegacyWorldCheckpoint,LEGACY_GAME_SAVE_KEY,
  LEGACY_BAMBOO_ENTRY_KEY,LEGACY_BAMBOO_SESSION_KEY
} from '../src/world-checkpoint-legacy-migration.js';

function memoryStorage(seed={}) {
  const data=new Map(Object.entries(seed));
  return {
    getItem:key=>data.has(key)?data.get(key):null,
    setItem:(key,value)=>data.set(key,String(value)),
    removeItem:key=>data.delete(key)
  };
}
function villageGame() {
  const initial=initialState();
  return {...initial,player:{...initial.player,...VILLAGE_GATE}};
}

test('migrates a valid legacy village save and preserves every legacy key',()=>{
  const game=villageGame(),history={DEMO_INTRO_SEEN:true};
  const raw=encodeCheckpoint(game,history);
  const storage=memoryStorage({[LEGACY_GAME_SAVE_KEY]:raw});
  const result=migrateLegacyWorldCheckpoint(storage);
  assert.equal(result.status,'migrated');
  assert.deepEqual(result.checkpoint,{game,eventHistory:history,bambooSession:null});
  assert.deepEqual(loadWorldCheckpoint(storage),result.checkpoint);
  assert.equal(storage.getItem(LEGACY_GAME_SAVE_KEY),raw);
  assert.equal(storage.getItem(LEGACY_BAMBOO_ENTRY_KEY),null);
  assert.equal(storage.getItem(LEGACY_BAMBOO_SESSION_KEY),null);
});

test('migrates a valid bamboo entry/session pair as one anchored world checkpoint',()=>{
  const game=villageGame(),history={DEMO_HERB_PICKUP:true};
  const entry=encodeCheckpoint(game,history);
  const entered=enterBambooPass(game);
  const session=moveBambooSession(entered,1,0);
  const storage=memoryStorage({
    [LEGACY_BAMBOO_ENTRY_KEY]:entry,
    [LEGACY_BAMBOO_SESSION_KEY]:encodeBambooSession(session)
  });
  const result=migrateLegacyWorldCheckpoint(storage);
  assert.equal(result.status,'migrated');
  assert.deepEqual(result.checkpoint,{game,eventHistory:history,bambooSession:session});
  assert.equal(storage.getItem(LEGACY_BAMBOO_ENTRY_KEY),entry);
  assert.equal(storage.getItem(LEGACY_BAMBOO_SESSION_KEY),encodeBambooSession(session));
});

test('refuses orphaned or invalid region recovery without writing a world key',()=>{
  const game=villageGame(),entry=encodeCheckpoint(game,{});
  const orphan=memoryStorage({[LEGACY_BAMBOO_ENTRY_KEY]:entry});
  assert.equal(migrateLegacyWorldCheckpoint(orphan).status,'orphaned-region-entry');
  assert.equal(orphan.getItem(WORLD_CHECKPOINT_STORAGE_KEY),null);
  const broken=memoryStorage({
    [LEGACY_BAMBOO_ENTRY_KEY]:entry,
    [LEGACY_BAMBOO_SESSION_KEY]:'{"regionId":"bamboo-pass","position":{"x":999,"y":999}}'
  });
  assert.equal(migrateLegacyWorldCheckpoint(broken).status,'invalid-region-pair');
  assert.equal(broken.getItem(WORLD_CHECKPOINT_STORAGE_KEY),null);
});

test('never overwrites an existing valid or corrupt world checkpoint',()=>{
  const valid='{"format":"jianghu-world-checkpoint-v1","version":1,"gameCheckpoint":"bad","regionSession":null}';
  const corrupt=memoryStorage({[WORLD_CHECKPOINT_STORAGE_KEY]:valid,[LEGACY_GAME_SAVE_KEY]:encodeCheckpoint(villageGame(),{})});
  assert.equal(migrateLegacyWorldCheckpoint(corrupt).status,'invalid-world-checkpoint');
  assert.equal(corrupt.getItem(WORLD_CHECKPOINT_STORAGE_KEY),valid);
  const good=memoryStorage({[LEGACY_GAME_SAVE_KEY]:encodeCheckpoint(villageGame(),{})});
  assert.equal(migrateLegacyWorldCheckpoint(good).status,'migrated');
  const snapshot=good.getItem(WORLD_CHECKPOINT_STORAGE_KEY);
  assert.equal(migrateLegacyWorldCheckpoint(good).status,'already-present');
  assert.equal(good.getItem(WORLD_CHECKPOINT_STORAGE_KEY),snapshot);
});

test('reports absent legacy saves and inaccessible storage without mutation',()=>{
  assert.equal(migrateLegacyWorldCheckpoint(memoryStorage()).status,'no-valid-legacy-save');
  const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');},removeItem(){throw Error('denied');}};
  assert.equal(migrateLegacyWorldCheckpoint(denied).status,'storage-unavailable');
  assert.equal(migrateLegacyWorldCheckpoint(null).status,'storage-unavailable');
});

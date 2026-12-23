import test from 'node:test';
import assert from 'node:assert/strict';
import {commitVerifiedNpcCheckpoint} from '../src/npc-quest-checkpoint-transaction.js';

function memoryStorage(initial=null, hooks={}) {
  let value=initial;
  return {
    getItem(key) { if(hooks.get) hooks.get(); return value; },
    setItem(key,next) { if(hooks.set) hooks.set(next); value=next; },
    removeItem(key) { if(hooks.remove) hooks.remove(); value=null; },
    value:()=>value
  };
}
const verify=raw=>raw.startsWith('checkpoint:');

test('NPC checkpoint is committed only after exact read-back',()=>{
  const storage=memoryStorage('checkpoint:old');
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:new',verify
  }),{status:'saved'});
  assert.equal(storage.value(),'checkpoint:new');
});

test('stale NPC command conflicts without overwriting newer progress',()=>{
  const storage=memoryStorage('checkpoint:newer');
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:next',verify
  }),{status:'conflict'});
  assert.equal(storage.value(),'checkpoint:newer');
});

test('initial Storage read failure performs no writes',()=>{
  let writes=0;
  const storage=memoryStorage('checkpoint:old',{get(){throw Error('blocked');},set(){writes++;}});
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:new',verify
  }),{status:'unavailable'});
  assert.equal(writes,0);
});

test('silently discarded write is compensated and verified',()=>{
  let value='checkpoint:old',sets=0;
  const storage={
    getItem(){return value;},
    setItem(_key,next){sets++;if(sets===1)return;value=next;},
    removeItem(){value=null;}
  };
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:new',verify
  }),{status:'rolled_back'});
  assert.equal(value,'checkpoint:old');
});

test('write exception after mutation restores the previous checkpoint',()=>{
  let value='checkpoint:old',sets=0;
  const storage={
    getItem(){return value;},
    setItem(_key,next){sets++;value=next;if(sets===1)throw Error('quota');},
    removeItem(){value=null;}
  };
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:new',verify
  }),{status:'rolled_back'});
  assert.equal(value,'checkpoint:old');
});

test('failed compensation is explicit and never reported as saved',()=>{
  let value='checkpoint:old',sets=0;
  const storage={
    getItem(){return value;},
    setItem(_key,next){sets++;if(sets===1){value=next;throw Error('quota');}throw Error('compensation blocked');},
    removeItem(){throw Error('compensation blocked');}
  };
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:'checkpoint:old',nextRaw:'checkpoint:new',verify
  }),{status:'rollback_failed'});
  assert.equal(value,'checkpoint:new');
});

test('invalid candidate and parameters never touch Storage',()=>{
  let touched=0;
  const storage={getItem(){touched++;return null;},setItem(){touched++;},removeItem(){touched++;}};
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'save',expectedRaw:null,nextRaw:'bad',verify
  }),{status:'invalid'});
  assert.deepEqual(commitVerifiedNpcCheckpoint({
    storage,key:'',expectedRaw:null,nextRaw:'checkpoint:new',verify
  }),{status:'invalid'});
  assert.equal(touched,0);
});

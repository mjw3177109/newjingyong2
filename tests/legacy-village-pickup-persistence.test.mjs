import test from 'node:test';
import assert from 'node:assert/strict';
import {commitVerifiedCheckpoint} from '../src/legacy-village-pickup-persistence.js';

function memoryStorage(initial=null,mode='ok'){
  let value=initial;
  let failed=false;
  return {
    getItem(){return value;},
    setItem(_key,next){
      if(mode==='throw-first-write'&&!failed){failed=true;throw new Error('write failed');}
      if(mode==='drop-write')return;
      value=String(next);
    },
    removeItem(){if(mode==='throw-rollback')throw new Error('remove failed');value=null;},
    snapshot(){return value;}
  };
}

test('pickup checkpoint commits only after exact storage readback',()=>{
  const storage=memoryStorage('old');
  assert.deepEqual(commitVerifiedCheckpoint(storage,'save','new',100),{status:'saved'});
  assert.equal(storage.snapshot(),'new');
});

test('failed or silently dropped write restores the previous checkpoint',()=>{
  for(const mode of ['throw-first-write','drop-write']){
    const storage=memoryStorage('old',mode);
    assert.deepEqual(commitVerifiedCheckpoint(storage,'save','new',100),{status:'rolled_back'});
    assert.equal(storage.snapshot(),'old');
  }
});

test('invalid and oversized checkpoint never touches storage',()=>{
  const storage=memoryStorage('old');
  assert.deepEqual(commitVerifiedCheckpoint(storage,'save','new',1),{status:'invalid'});
  assert.equal(storage.snapshot(),'old');
});

test('rollback failure is reported distinctly and never claims success',()=>{
  const storage={
    getItem(){return 'old';},
    setItem(){throw new Error('write failed');},
    removeItem(){throw new Error('rollback failed');}
  };
  assert.deepEqual(commitVerifiedCheckpoint(storage,'save','new',100),{status:'rollback_failed'});
});

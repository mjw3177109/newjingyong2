import test from 'node:test';
import assert from 'node:assert/strict';
import {commitBambooRecoveryPair} from '../src/bamboo-entry-session-transaction.js';

const ENTRY='newjingyong2:bamboo-entry:v1';
const SESSION='newjingyong2:bamboo-session:v1';

function storageWith(initial={}, hooks={}) {
  const values=new Map(Object.entries(initial));
  return {
    values,
    getItem(key) {
      if (hooks.getItem) hooks.getItem(key, values);
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (hooks.setItem) hooks.setItem(key, value, values);
      values.set(key, String(value));
    },
    removeItem(key) {
      if (hooks.removeItem) hooks.removeItem(key, values);
      values.delete(key);
    }
  };
}

test('manual bamboo save commits both real recovery keys and verifies exact readback',()=>{
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'});
  const result=commitBambooRecoveryPair(store,'new-entry','new-session');
  assert.equal(result.status,'saved');
  assert.equal(store.getItem(ENTRY),'new-entry');
  assert.equal(store.getItem(SESSION),'new-session');
});

test('second-key write failure compensates both keys to their prior values',()=>{
  let failed=false;
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'},{
    setItem(key,value) {
      if(key===SESSION && value==='new-session' && !failed) {
        failed=true;
        throw new Error('simulated second-key write failure');
      }
    }
  });
  const result=commitBambooRecoveryPair(store,'new-entry','new-session');
  assert.equal(result.status,'rolled_back');
  assert.equal(result.entryRestored,true);
  assert.equal(result.sessionRestored,true);
  assert.equal(store.getItem(ENTRY),'old-entry');
  assert.equal(store.getItem(SESSION),'old-session');
});

test('failed compensation is reported as rollback_failed without claiming save success',()=>{
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'},{
    setItem(key,value) {
      if(key===SESSION) throw new Error('session key unavailable');
    }
  });
  const result=commitBambooRecoveryPair(store,'new-entry','new-session');
  assert.equal(result.status,'rollback_failed');
  assert.equal(result.sessionRestored,false);
  assert.equal(result.entryRestored,true);
  assert.equal(store.getItem(ENTRY),'old-entry');
  assert.equal(store.getItem(SESSION),'old-session');
});

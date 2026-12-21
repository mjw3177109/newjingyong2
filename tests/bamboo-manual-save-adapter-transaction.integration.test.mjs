import test from 'node:test';
import assert from 'node:assert/strict';
import {saveBambooManualProgress} from '../src/bamboo-manual-save.js';
import {commitBambooRecoveryPair} from '../src/bamboo-entry-session-transaction.js';

const ENTRY='newjingyong2:bamboo-entry:v1';
const SESSION='newjingyong2:bamboo-session:v1';
const checkpoint=Object.freeze({region:'bamboo-pass',position:Object.freeze({x:3,y:4})});

function storageWith(initial={}, hooks={}) {
  const values=new Map(Object.entries(initial));
  return {
    values,
    getItem(key) {
      if (hooks.getItem) hooks.getItem(key,values);
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key,value) {
      if (hooks.setItem) hooks.setItem(key,String(value),values);
      values.set(key,String(value));
    },
    removeItem(key) {
      if (hooks.removeItem) hooks.removeItem(key,values);
      values.delete(key);
    }
  };
}

function runSave(store, lockState) {
  const notices=[];
  const ok=saveBambooManualProgress(
    checkpoint,
    session => commitBambooRecoveryPair(store,JSON.stringify({region:'village',anchor:session.position}),JSON.stringify(session)),
    () => { lockState.locked=true; },
    message => notices.push(message)
  );
  return {ok,notices};
}

test('Canvas manual-save adapter reaches the real pair transaction and reports verified success',()=>{
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'});
  const state={locked:false};
  const result=runSave(store,state);
  assert.equal(result.ok,true);
  assert.equal(state.locked,false);
  assert.match(result.notices[0],/入口快照与当前位置均已校验/);
  assert.deepEqual(JSON.parse(store.getItem(ENTRY)),{region:'village',anchor:{x:3,y:4}});
  assert.deepEqual(JSON.parse(store.getItem(SESSION)),checkpoint);
});

test('Canvas manual-save adapter reports rollback after the real second-key write fails',()=>{
  let injected=false;
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'},{
    setItem(key,value) {
      if(key===SESSION && value.includes('"bamboo-pass"') && !injected) {
        injected=true;
        throw new Error('injected second-key failure');
      }
    }
  });
  const state={locked:false};
  const result=runSave(store,state);
  assert.equal(result.ok,false);
  assert.equal(state.locked,false);
  assert.match(result.notices[0],/旧记录已恢复/);
  assert.equal(store.getItem(ENTRY),'old-entry');
  assert.equal(store.getItem(SESSION),'old-session');
});

test('Canvas manual-save adapter locks gameplay when real transaction compensation fails',()=>{
  const store=storageWith({[ENTRY]:'old-entry',[SESSION]:'old-session'},{
    setItem(key,value) {
      if(key===SESSION) throw new Error('session key unavailable');
    }
  });
  const state={locked:false};
  const result=runSave(store,state);
  assert.equal(result.ok,false);
  assert.equal(state.locked,true);
  assert.match(result.notices[0],/游戏操作已锁定/);
  assert.equal(store.getItem(ENTRY),'old-entry');
  assert.equal(store.getItem(SESSION),'old-session');
});

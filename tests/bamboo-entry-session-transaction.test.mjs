import test from 'node:test';
import assert from 'node:assert/strict';
import {commitBambooRecoveryPair} from '../src/bamboo-entry-session-transaction.js';

const ENTRY='newjingyong2:bamboo-entry:v1';
const SESSION='newjingyong2:bamboo-session:v1';
function storage(seed={}) {
 const data=new Map(Object.entries(seed));
 return {getItem:key=>data.has(key)?data.get(key):null,
  setItem:(key,value)=>data.set(key,String(value)),
  removeItem:key=>data.delete(key),raw:key=>data.has(key)?data.get(key):null};
}
const nextEntry='{"entry":"new"}', nextSession='{"session":"new"}';

test('pair commit writes and verifies both recovery keys',()=>{
 const s=storage();
 assert.deepEqual(commitBambooRecoveryPair(s,nextEntry,nextSession),{status:'saved'});
 assert.equal(s.raw(ENTRY),nextEntry); assert.equal(s.raw(SESSION),nextSession);
});
test('both snapshots precede mutation',()=>{
 let writes=0;
 const s={getItem(){throw Error('snapshot denied');},setItem(){writes++;},removeItem(){}};
 assert.deepEqual(commitBambooRecoveryPair(s,nextEntry,nextSession),{status:'snapshot_unavailable'});
 assert.equal(writes,0);
});
test('second-key failure restores both previous keys',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'}); let attempts=0;
 const a={getItem:k=>s.getItem(k),setItem(k,v){if(k===SESSION&&++attempts===1)throw Error('quota');s.setItem(k,v);},removeItem:k=>s.removeItem(k)};
 assert.deepEqual(commitBambooRecoveryPair(a,nextEntry,nextSession),{status:'rolled_back',sessionRestored:true,entryRestored:true});
 assert.equal(s.raw(ENTRY),'old-entry'); assert.equal(s.raw(SESSION),'old-session');
});
test('write-after-apply failure restores original absence',()=>{
 const s=storage(); let fail=true;
 const a={getItem:k=>s.getItem(k),setItem(k,v){s.setItem(k,v);if(fail){fail=false;throw Error('after apply');}},removeItem:k=>s.removeItem(k)};
 assert.deepEqual(commitBambooRecoveryPair(a,nextEntry,nextSession),{status:'rolled_back',sessionRestored:true,entryRestored:true});
 assert.equal(s.raw(ENTRY),null); assert.equal(s.raw(SESSION),null);
});
test('rollback failure is explicit per key',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});let attempts=0;
 const a={getItem:k=>s.getItem(k),setItem(k,v){if(k===SESSION&&++attempts===1)throw Error('primary');if(k===ENTRY&&v==='old-entry')throw Error('rollback denied');s.setItem(k,v);},removeItem:k=>s.removeItem(k)};
 assert.deepEqual(commitBambooRecoveryPair(a,nextEntry,nextSession),{status:'rollback_failed',sessionRestored:true,entryRestored:false});
});
test('invalid payload does not read or mutate storage',()=>{
 let reads=0;const s={getItem(){reads++;return null;},setItem(){},removeItem(){}};
 assert.deepEqual(commitBambooRecoveryPair(s,'',nextSession),{status:'invalid_payload'});assert.equal(reads,0);
});

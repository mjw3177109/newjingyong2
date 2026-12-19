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

test('second-key write that applies and then throws restores both original values',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});
 let failedAfterApply=false;
 const wrapped={
  getItem:key=>s.getItem(key),
  setItem(key,value){
   s.setItem(key,value);
   if(key===SESSION && value===nextSession && !failedAfterApply){
    failedAfterApply=true;
    throw new Error('session write applied before quota error');
   }
  },
  removeItem:key=>s.removeItem(key)
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rolled_back',sessionRestored:true,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),'old-entry');
 assert.equal(s.raw(SESSION),'old-session');
});

test('second-key read-back mismatch compensates both keys before reporting rollback',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});
 const wrapped={
  getItem(key){
   if(key===SESSION && s.raw(SESSION)===nextSession) return '{"session":"corrupt"}';
   return s.getItem(key);
  },
  setItem:(key,value)=>s.setItem(key,value),
  removeItem:key=>s.removeItem(key)
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rolled_back',sessionRestored:true,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),'old-entry');
 assert.equal(s.raw(SESSION),'old-session');
});

test('session-key compensation failure is reported while entry compensation still runs',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});
 let primaryFailed=false;
 const wrapped={
  getItem:key=>s.getItem(key),
  setItem(key,value){
   if(key===SESSION && value===nextSession && !primaryFailed){
    primaryFailed=true;
    s.setItem(key,value);
    throw new Error('primary session write applied before failure');
   }
   if(key===SESSION && value==='old-session') throw new Error('session compensation denied');
   s.setItem(key,value);
  },
  removeItem:key=>s.removeItem(key)
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rollback_failed',sessionRestored:false,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),'old-entry');
 assert.equal(s.raw(SESSION),nextSession);
});


test('failed removal of a newly-created entry key is reported while session absence is restored',()=>{
 const s=storage();
 const wrapped={
  getItem:key=>s.getItem(key),
  setItem(key,value){
   if(key===SESSION) throw new Error('session write denied');
   s.setItem(key,value);
  },
  removeItem(key){
   if(key===ENTRY) throw new Error('entry compensation remove denied');
   s.removeItem(key);
  }
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rollback_failed',sessionRestored:true,entryRestored:false
 });
 assert.equal(s.raw(ENTRY),nextEntry);
 assert.equal(s.raw(SESSION),null);
});


test('entry removal that applies and then throws is verified as restored',()=>{
 const s=storage();
 const wrapped={
  getItem:key=>s.getItem(key),
  setItem(key,value){
   if(key===SESSION) throw new Error('session write denied');
   s.setItem(key,value);
  },
  removeItem(key){
   s.removeItem(key);
   if(key===ENTRY) throw new Error('entry removal reported late failure');
  }
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rolled_back',sessionRestored:true,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),null);
 assert.equal(s.raw(SESSION),null);
});

test('session restoration that applies and then throws is verified by read-back',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});
 const wrapped={
  getItem:key=>s.getItem(key),
  setItem(key,value){
   if(key===SESSION && value===nextSession) throw new Error('primary session write denied');
   s.setItem(key,value);
   if(key===SESSION && value==='old-session') throw new Error('session restore reported late failure');
  },
  removeItem:key=>s.removeItem(key)
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rolled_back',sessionRestored:true,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),'old-entry');
 assert.equal(s.raw(SESSION),'old-session');
});


test('unverifiable session compensation remains rollback_failed when read-back throws',()=>{
 const s=storage({[ENTRY]:'old-entry',[SESSION]:'old-session'});
 let sessionReads=0;
 const wrapped={
  getItem(key){
   if(key===SESSION && ++sessionReads===2) throw new Error('session read-back unavailable');
   return s.getItem(key);
  },
  setItem(key,value){
   if(key===SESSION && value===nextSession) throw new Error('primary session write denied');
   s.setItem(key,value);
  },
  removeItem:key=>s.removeItem(key)
 };
 assert.deepEqual(commitBambooRecoveryPair(wrapped,nextEntry,nextSession),{
  status:'rollback_failed',sessionRestored:false,entryRestored:true
 });
 assert.equal(s.raw(ENTRY),'old-entry');
 assert.equal(s.raw(SESSION),'old-session');
});

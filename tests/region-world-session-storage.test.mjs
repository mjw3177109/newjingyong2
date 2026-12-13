import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {createWorldSession} from '../src/region-world-session.js';
import {loadWorldSessionStorage,saveWorldSessionStorage} from '../src/region-world-session-storage.js';

const courtyard={...structuredClone(BAMBOO_PASS),id:'stone-courtyard',name:'石阶小院',entry:{x:1,y:4},exit:{x:10,y:4},npc:{id:'guide',name:'行者',x:6,y:3,dialog:'继续。'}};
const world=createRegionWorld([BAMBOO_PASS,courtyard],[
 {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:courtyard.entry},
 {from:'stone-courtyard',to:'bamboo-pass',at:courtyard.exit,arrive:BAMBOO_PASS.entry}
]);
const key='demo:world-session:v1';
const input=()=>({regionId:'bamboo-pass',position:{...BAMBOO_PASS.entry},player:{hp:80,maxHp:100},inventory:['herb'],flags:{trialAccepted:true},regionStates:{'bamboo-pass':{npcs:{guide:'met'},pickups:{herb:false}}}});
function storage(seed={}) {
 const data=new Map(Object.entries(seed));
 return {data,getItem(k){return data.has(k)?data.get(k):null;},setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};
}

test('saves a canonical validated session and reads it back',()=>{
 const s=storage(),candidate=input();
 assert.equal(saveWorldSessionStorage(s,world,key,candidate),true);
 assert.deepEqual(loadWorldSessionStorage(s,world,key),createWorldSession(world,candidate));
 assert.deepEqual(candidate.regionStates['bamboo-pass'].npcs,{guide:'met'});
});

test('rejects invalid world position without touching storage',()=>{
 const s=storage({[key]:'keep-me'}),before=[...s.data];
 const candidate=input();candidate.position={x:-1,y:4};
 assert.equal(saveWorldSessionStorage(s,world,key,candidate),false);
 assert.deepEqual([...s.data],before);
});

test('rejects malformed or noncanonical stored data on read',()=>{
 const s=storage({[key]:'{bad'});
 assert.equal(loadWorldSessionStorage(s,world,key),null);
 s.setItem(key,JSON.stringify({...input(),extra:'not-allowed'}));
 assert.equal(loadWorldSessionStorage(s,world,key),null);
});

test('returns null when storage read throws',()=>{
 const s=storage();s.getItem=()=>{throw Error('blocked');};
 assert.equal(loadWorldSessionStorage(s,world,key),null);
});

test('restores the previous session when a write mutates then throws',()=>{
 const previous=JSON.stringify(createWorldSession(world,input()));
 const s=storage({[key]:previous}),set=s.setItem.bind(s);let once=true;
 s.setItem=(k,v)=>{set(k,v);if(k===key&&once){once=false;throw Error('mutated then failed');}};
 const next=input();next.position={...BAMBOO_PASS.exit};
 assert.equal(saveWorldSessionStorage(s,world,key,next),false);
 assert.equal(s.getItem(key),previous);
});

test('removes a partial first write when no previous session existed',()=>{
 const s=storage(),set=s.setItem.bind(s);
 s.setItem=(k,v)=>{set(k,v);throw Error('mutated then failed');};
 assert.equal(saveWorldSessionStorage(s,world,key,input()),false);
 assert.equal(s.getItem(key),null);
});

test('does not claim success when readback differs from the committed value',()=>{
 const s=storage(),get=s.getItem.bind(s);let reads=0;
 s.getItem=k=>{if(k===key&&++reads===2)return '{"schemaVersion":1}';return get(k);};
 assert.equal(saveWorldSessionStorage(s,world,key,input()),false);
 assert.equal(s.getItem(key),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {createWorldSession} from '../src/region-world-session.js';
import {createWorldSessionRuntime} from '../src/region-world-session-runtime.js';

const courtyard={...structuredClone(BAMBOO_PASS),id:'stone-courtyard',name:'石阶小院',entry:{x:1,y:4},exit:{x:10,y:4},npc:{id:'guide',name:'行者',x:6,y:3,dialog:'继续。'}};
const world=createRegionWorld([BAMBOO_PASS,courtyard],[
 {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:courtyard.entry},
 {from:'stone-courtyard',to:'bamboo-pass',at:courtyard.exit,arrive:BAMBOO_PASS.entry}
]);
const key='demo:world-session:v1';
const initial=()=>({regionId:'bamboo-pass',position:{...BAMBOO_PASS.entry},player:{hp:80,maxHp:100},inventory:['herb'],flags:{trialAccepted:true}});
function storage(seed={}) {
 const data=new Map(Object.entries(seed));
 return {data,getItem(k){return data.has(k)?data.get(k):null;},setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};
}

test('initializes an absent save and exposes an isolated snapshot',()=>{
 const s=storage(),runtime=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 assert.ok(runtime);assert.equal(runtime.origin,'initialized');
 const snapshot=runtime.snapshot();snapshot.player.hp=1;
 assert.equal(runtime.snapshot().player.hp,80);
 assert.ok(s.getItem(key));
});

test('restores an existing canonical save without replacing it',()=>{
 const s=storage(),first=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 const saved=s.getItem(key),second=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 assert.equal(second.origin,'restored');assert.equal(s.getItem(key),saved);
 assert.deepEqual(second.snapshot(),first.snapshot());
});

test('does not overwrite a present invalid save',()=>{
 const s=storage({[key]:'corrupt'}),runtime=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 assert.equal(runtime,null);assert.equal(s.getItem(key),'corrupt');
});

test('commits a valid transition and advances the authoritative snapshot',()=>{
 const s=storage(),runtime=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 const next=runtime.snapshot();next.position={...BAMBOO_PASS.exit};
 assert.equal(runtime.commit({...next,regionId:next.activeRegionId}),true);
 assert.deepEqual(runtime.snapshot().position,BAMBOO_PASS.exit);
 assert.deepEqual(JSON.parse(s.getItem(key)).position,BAMBOO_PASS.exit);
});

test('failed persistence never advances the authoritative snapshot',()=>{
 const s=storage(),runtime=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 const before=runtime.snapshot(),set=s.setItem.bind(s);
 s.setItem=(k,v)=>{set(k,v);throw Error('mutated then failed');};
 const next={...before,position:{...BAMBOO_PASS.exit},regionId:before.activeRegionId};
 assert.equal(runtime.commit(next),false);
 assert.deepEqual(runtime.snapshot(),before);
});

test('rejects invalid candidates without touching the current session',()=>{
 const s=storage(),runtime=createWorldSessionRuntime({storage:s,world,key,initial:initial()});
 const before=runtime.snapshot(),bad={...before,regionId:before.activeRegionId,position:{x:-1,y:0}};
 assert.equal(runtime.commit(bad),false);
 assert.deepEqual(runtime.snapshot(),before);
});

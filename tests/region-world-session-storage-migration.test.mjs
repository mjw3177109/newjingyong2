import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {VILLAGE_GATE} from '../src/region-travel.js';
import {createRegionWorld} from '../src/region-world.js';
import {encodeDemoProgressCheckpoint} from '../src/demo-progress-checkpoint.js';
import {initialState} from '../src/engine.js';
import {migrateWorldSessionStorage} from '../src/region-world-session-storage-migration.js';

const keys={regionKey:'legacy:region',checkpointKey:'legacy:checkpoint',worldKey:'world:v1'};
const courtyard={...structuredClone(BAMBOO_PASS),id:'stone-courtyard',name:'石阶小院',entry:{x:1,y:4},exit:{x:10,y:4},npc:{id:'guide',name:'行者',x:6,y:3,dialog:'继续。'}};
const world=createRegionWorld([BAMBOO_PASS,courtyard],[
 {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:courtyard.entry},
 {from:'stone-courtyard',to:'bamboo-pass',at:courtyard.exit,arrive:BAMBOO_PASS.entry}
]);
const game=()=>{const state=initialState();state.player.x=VILLAGE_GATE.x;state.player.y=VILLAGE_GATE.y;return state;};
function fixture(){const data=new Map([[keys.regionKey,JSON.stringify({regionId:'bamboo-pass',position:{x:2,y:4}})],[keys.checkpointKey,encodeDemoProgressCheckpoint(game(),{introSeen:true},{learned:['bamboo_thrust']})]]);return {data,getItem(k){return data.has(k)?data.get(k):null;},setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};}

test('writes and verifies V1 before removing both legacy checkpoints while preserving technique progress',()=>{
 const s=fixture();assert.equal(migrateWorldSessionStorage(s,world,keys),true);
 const v=JSON.parse(s.getItem(keys.worldKey));assert.equal(v.schemaVersion,1);assert.equal(v.activeRegionId,'bamboo-pass');assert.deepEqual(v.position,{x:2,y:4});
 assert.deepEqual(v.flags.techniqueProgression,{learned:['bamboo_thrust']});
 assert.equal(s.getItem(keys.regionKey),null);assert.equal(s.getItem(keys.checkpointKey),null);
});

test('refuses corrupt sources or an existing destination without changing data',()=>{
 const s=fixture();s.setItem(keys.worldKey,'existing');const before=[...s.data];
 assert.equal(migrateWorldSessionStorage(s,world,keys),false);assert.deepEqual([...s.data],before);
 const bad=fixture();bad.setItem(keys.regionKey,'{bad');const badBefore=[...bad.data];
 assert.equal(migrateWorldSessionStorage(bad,world,keys),false);assert.deepEqual([...bad.data],badBefore);
});

test('readback failure removes the partial destination and retains legacy sources',()=>{
 const s=fixture();const get=s.getItem.bind(s);s.getItem=k=>k===keys.worldKey?'{broken':get(k);
 assert.equal(migrateWorldSessionStorage(s,world,keys),false);
 assert.ok(get(keys.regionKey));assert.ok(get(keys.checkpointKey));assert.equal(s.data.has(keys.worldKey),false);
});

test('failure deleting the second legacy key restores the first and removes destination',()=>{
 const s=fixture();const originalRegion=s.getItem(keys.regionKey),originalCheckpoint=s.getItem(keys.checkpointKey);
 const remove=s.removeItem.bind(s);s.removeItem=k=>{if(k===keys.checkpointKey)throw Error('blocked');remove(k);};
 assert.equal(migrateWorldSessionStorage(s,world,keys),false);
 assert.equal(s.getItem(keys.regionKey),originalRegion);assert.equal(s.getItem(keys.checkpointKey),originalCheckpoint);assert.equal(s.getItem(keys.worldKey),null);
});

test('restores both legacy keys when the first removal mutates storage and then throws',()=>{
 const s=fixture();const originalRegion=s.getItem(keys.regionKey),originalCheckpoint=s.getItem(keys.checkpointKey);
 const remove=s.removeItem.bind(s);let injected=false;
 s.removeItem=k=>{remove(k);if(k===keys.regionKey&&!injected){injected=true;throw Error('removed then failed');}};
 assert.equal(migrateWorldSessionStorage(s,world,keys),false);
 assert.equal(s.getItem(keys.regionKey),originalRegion);
 assert.equal(s.getItem(keys.checkpointKey),originalCheckpoint);
 assert.equal(s.getItem(keys.worldKey),null);
});

test('cleans a destination when setItem mutates storage and then throws',()=>{
 const s=fixture();const originalRegion=s.getItem(keys.regionKey),originalCheckpoint=s.getItem(keys.checkpointKey);
 const set=s.setItem.bind(s);let injected=false;
 s.setItem=(key,value)=>{set(key,value);if(key===keys.worldKey&&!injected){injected=true;throw Error('written then failed');}};
 assert.equal(migrateWorldSessionStorage(s,world,keys),false);
 assert.equal(s.getItem(keys.regionKey),originalRegion);
 assert.equal(s.getItem(keys.checkpointKey),originalCheckpoint);
 assert.equal(s.getItem(keys.worldKey),null);
});

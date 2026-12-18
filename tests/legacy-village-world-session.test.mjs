import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {projectTrustedVillageSession} from '../src/legacy-village-world-session.js';

const fixture=()=>({
  world:createDemoWorldRegistry(),state:initialState(),
  eventHistory:{introSeen:true},techniqueProgression:{learned:['demo-bamboo-thrust']}
});

test('projects the actual initial village position through the trusted demo registry',()=>{
  const input=fixture(),before=structuredClone(input.state);
  const session=projectTrustedVillageSession(input);
  assert.ok(session);
  assert.equal(session.schemaVersion,1);
  assert.equal(session.activeRegionId,'qingzhu-village');
  assert.deepEqual(session.position,{x:5,y:8});
  assert.deepEqual(session.player,{hp:100,maxHp:100,mp:40,maxMp:40,silver:10});
  assert.deepEqual(session.inventory,[]);
  assert.equal(session.flags.quest,'unstarted');
  assert.deepEqual(session.flags.eventHistory,{introSeen:true});
  assert.deepEqual(session.flags.techniqueProgression,{learned:['demo-bamboo-thrust']});
  assert.deepEqual(input.state,before);
});

test('rejects non-village, blocked, out-of-bounds and untrusted registry positions',()=>{
  const input=fixture();
  assert.equal(projectTrustedVillageSession({...input,state:{...input.state,player:{...input.state.player,x:16,y:9}}}),null);
  assert.equal(projectTrustedVillageSession({...input,state:{...input.state,player:{...input.state.player,x:25,y:7}}}),null);
  assert.equal(projectTrustedVillageSession({...input,world:structuredClone(input.world)}),null);
});

test('fails closed for dialog, combat and missing progression fields',()=>{
  const input=fixture();
  assert.equal(projectTrustedVillageSession({...input,state:{...input.state,dialog:'hello'}}),null);
  assert.equal(projectTrustedVillageSession({...input,state:{...input.state,combat:{enemyHp:1}}}),null);
  assert.equal(projectTrustedVillageSession({...input,techniqueProgression:null}),null);
  assert.equal(projectTrustedVillageSession({...input,eventHistory:null}),null);
});


test('dynamic actor cells follow the original demo lifecycle flags without weakening other blockers',()=>{
  const {world}=fixture();
  const valid=(x,y,flags)=>import('../src/region-world.js').then(({validateWorldPosition})=>
    validateWorldPosition(world,{regionId:'qingzhu-village',position:{x,y},flags}));
  return Promise.all([
    valid(12,10,{herbTaken:false,banditBeaten:false}),
    valid(12,10,{herbTaken:true,banditBeaten:false}),
    valid(19,7,{herbTaken:false,banditBeaten:false}),
    valid(19,7,{herbTaken:false,banditBeaten:true}),
    valid(16,9,{herbTaken:true,banditBeaten:true}),
    valid(7,6,{herbTaken:true,banditBeaten:true}),
    valid(13,2,{herbTaken:true,banditBeaten:true}),
    valid(12,10,{herbTaken:'yes',banditBeaten:false})
  ]).then(results=>assert.deepEqual(results,[false,true,false,true,false,false,false,false]));
});

test('projects a legitimate post-herb and post-trialist position using legacy flags',()=>{
  const input=fixture();
  const herbState={...input.state,player:{...input.state.player,x:12,y:10},
    inventory:['清心草'],flags:{herbTaken:true,banditBeaten:false}};
  const banditState={...input.state,player:{...input.state.player,x:19,y:7},
    flags:{herbTaken:false,banditBeaten:true}};
  assert.ok(projectTrustedVillageSession({...input,state:herbState}));
  assert.ok(projectTrustedVillageSession({...input,state:banditState}));
});

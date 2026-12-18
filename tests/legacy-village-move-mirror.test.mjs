import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,move} from '../src/engine.js';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {projectTrustedVillageSession} from '../src/legacy-village-world-session.js';
import {mirrorLegacyVillageMove} from '../src/legacy-village-move-mirror.js';

const fixture=()=>{
  const world=createDemoWorldRegistry();
  const state=initialState();
  const session=projectTrustedVillageSession({world,state,eventHistory:{},techniqueProgression:{learned:[]}});
  return {world,state,session};
};

test('mirrors a successful cardinal legacy move without mutating either input',()=>{
  const f=fixture(),before=structuredClone(f.state),sessionBefore=structuredClone(f.session);
  const after=move(f.state,1,0);
  const result=mirrorLegacyVillageMove(f.world,f.session,before,after);
  assert.ok(result);
  assert.equal(result.moved,true);
  assert.deepEqual(result.session.position,{x:6,y:8});
  assert.deepEqual(f.state,before);
  assert.deepEqual(f.session,sessionBefore);
});

test('keeps the candidate unchanged when the legacy engine blocks movement',()=>{
  const f=fixture();
  const before={...f.state,player:{...f.state.player,x:6,y:6}};
  const session=projectTrustedVillageSession({world:f.world,state:before,eventHistory:{},techniqueProgression:{learned:[]}});
  const after=move(before,1,0); // elder occupies (7,6)
  const result=mirrorLegacyVillageMove(f.world,session,before,after);
  assert.ok(result);
  assert.equal(result.moved,false);
  assert.deepEqual(result.session.position,{x:6,y:6});
});

test('mirrors a move into a released herb cell after the legacy quest flag changes',()=>{
  const f=fixture();
  const before={...f.state,player:{...f.state.player,x:11,y:10},flags:{herbTaken:true,banditBeaten:false}};
  const session=projectTrustedVillageSession({world:f.world,state:before,eventHistory:{},techniqueProgression:{learned:[]}});
  const after=move(before,1,0);
  const result=mirrorLegacyVillageMove(f.world,session,before,after);
  assert.ok(result);
  assert.equal(result.moved,true);
  assert.deepEqual(result.session.position,{x:12,y:10});
});

test('rejects a destination that conflicts with the current registry lifecycle flags',()=>{
  const f=fixture();
  const before={...f.state,player:{...f.state.player,x:11,y:10}};
  const session=projectTrustedVillageSession({world:f.world,state:before,eventHistory:{},techniqueProgression:{learned:[]}});
  const forgedAfter={...before,player:{...before.player,x:12,y:10}};
  assert.equal(mirrorLegacyVillageMove(f.world,session,before,forgedAfter),null);
});

test('rejects non-cardinal jumps and state changes outside player position',()=>{
  const f=fixture(),before=f.state;
  const jump={...before,player:{...before.player,x:7,y:8}};
  const mutation={...before,player:{...before.player,x:6,y:8},inventory:['伪造物品']};
  assert.equal(mirrorLegacyVillageMove(f.world,f.session,before,jump),null);
  assert.equal(mirrorLegacyVillageMove(f.world,f.session,before,mutation),null);
});

test('rejects a stale session position and an untrusted registry',()=>{
  const f=fixture(),after=move(f.state,1,0);
  assert.equal(mirrorLegacyVillageMove(f.world,{...f.session,position:{x:4,y:8}},f.state,after),null);
  assert.equal(mirrorLegacyVillageMove(structuredClone(f.world),f.session,f.state,after),null);
});

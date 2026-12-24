import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {createDemoTechniqueProgression} from '../src/demo-technique-progression.js';
import {collectLegacyVillagePickup,restoreLegacyVillageSession} from '../src/legacy-village-pickup-command.js';

const fixture=()=>{
 const state=initialState();
 state.player.x=11;
 state.player.y=10;
 state.quest='active';
 return {state,eventHistory:{},techniqueProgression:createDemoTechniqueProgression()};
};

test('bridges the real demo-village pickup into a legacy-state copy without mutating Canvas state',()=>{
 const input=fixture(),before=structuredClone(input.state),result=collectLegacyVillagePickup(input);
 assert.equal(result.outcome,'collected');
 assert.deepEqual(result.state.inventory,['清心草']);
 assert.equal(result.state.flags.herbTaken,true);
 assert.equal(input.state.flags.herbTaken,false);
 assert.deepEqual(input.state,before);
 assert.deepEqual(result.session.regionStates['demo-village'].pickups.herb,{taken:true});
});

test('pickup bridge is idempotent across projected region state and legacy flag',()=>{
 const first=collectLegacyVillagePickup(fixture());
 const second=collectLegacyVillagePickup({...fixture(),state:first.state,regionStates:first.session.regionStates});
 assert.equal(second.outcome,'already-collected');
 assert.deepEqual(second.state,first.state);
});

test('bridge fails closed during bamboo, combat, dialogue, and out-of-range states',()=>{
 const input=fixture();
 assert.equal(collectLegacyVillagePickup({...input,bambooSession:{position:{x:1,y:1}}}).outcome,'unsupported-state');
 assert.equal(collectLegacyVillagePickup({...input,state:{...input.state,combat:{enemyHp:1}}}).outcome,'unsupported-state');
 assert.equal(collectLegacyVillagePickup({...input,state:{...input.state,dialog:'talking'}}).outcome,'unsupported-state');
 const distant={...input,state:{...input.state,player:{...input.state.player,x:5,y:8}}};
 assert.equal(collectLegacyVillagePickup(distant).outcome,'out-of-range');
});

test('bridge rejects occupied NPC/enemy tiles and non-pickup actors without granting items',()=>{
 const input=fixture(),elder=collectLegacyVillagePickup(input,'elder');
 assert.equal(elder.outcome,'not-pickup');
 assert.deepEqual(elder.state,input.state);
 for(const [x,y] of [[16,9],[19,7]]){
  const occupied={...input,state:{...input.state,player:{...input.state.player,x,y}}};
  assert.equal(collectLegacyVillagePickup(occupied).outcome,'unsupported-state');
 }
});

test('bridge fails closed for null, array, and non-cloneable region sidecars without throwing',()=>{
 const input=fixture();
 for(const regionStates of [null,[],{invalid:()=>{}}]){
  assert.doesNotThrow(()=>collectLegacyVillagePickup({...input,regionStates}));
  assert.equal(collectLegacyVillagePickup({...input,regionStates}).outcome,'unsupported-state');
 }
});

test('bridge fails closed when unrelated legacy state extensions cannot be cloned',()=>{
 const input=fixture();
 input.state.unrelatedExtension=()=>{};
 assert.doesNotThrow(()=>collectLegacyVillagePickup(input));
 const result=collectLegacyVillagePickup(input);
 assert.equal(result.outcome,'unsupported-state');
 assert.equal(result.state,input.state);
 assert.equal(input.state.flags.herbTaken,false);
});

test('bridge rejects conflicting legacy and shadow pickup flags without choosing a winner',()=>{
 const input=fixture();
 const shadowTaken={...input,regionStates:{'demo-village':{npcs:{},pickups:{herb:{taken:true}}}}};
 const legacyTaken={...input,state:{...input.state,flags:{...input.state.flags,herbTaken:true}},regionStates:{'demo-village':{npcs:{},pickups:{herb:{taken:false}}}}};
 for(const candidate of [shadowTaken,legacyTaken]){
  const before=structuredClone(candidate.state);
  assert.doesNotThrow(()=>collectLegacyVillagePickup(candidate));
  const result=collectLegacyVillagePickup(candidate);
  assert.equal(result.outcome,'unsupported-state');
  assert.deepEqual(result.state,before);
  assert.equal(result.session,null);
 }
});

test('bridge rejects disagreement between legacy herb flag and inventory membership',()=>{
 const input=fixture();
 const flagWithoutItem={...input,state:{...input.state,flags:{...input.state.flags,herbTaken:true}}};
 const itemWithoutFlag={...input,state:{...input.state,inventory:['清心草']}};
 for(const candidate of [flagWithoutItem,itemWithoutFlag]){
  const before=structuredClone(candidate.state);
  const result=collectLegacyVillagePickup(candidate);
  assert.equal(result.outcome,'unsupported-state');
  assert.deepEqual(result.state,before);
  assert.equal(result.session,null);
 }
});

test('bridge permits a missing legacy shadow pickup entry to be projected from the legacy checkpoint',()=>{
 const input=fixture();
 const result=collectLegacyVillagePickup(input);
 assert.equal(result.outcome,'collected');
 assert.equal(result.state.flags.herbTaken,true);
 assert.deepEqual(result.session.regionStates['demo-village'].pickups.herb,{taken:true});
});

test('bridge rejects malformed canonical save fields using the engine save validator',()=>{
 const invalidSnapshots=[
  {...fixture(),state:{...fixture().state,player:{...fixture().state.player,hp:0}}},
  {...fixture(),state:{...fixture().state,equipment:{weapon:'竹纹短剑'}}},
  {...fixture(),state:{...fixture().state,player:{...fixture().state.player,x:999}}},
  {...fixture(),state:{...fixture().state,quest:'completed'}}
 ];
 for(const candidate of invalidSnapshots){
  const before=structuredClone(candidate.state);
  const result=collectLegacyVillagePickup(candidate);
  assert.equal(result.outcome,'unsupported-state');
  assert.deepEqual(result.state,before);
  assert.equal(result.session,null);
 }
});

test('bridge continues to preserve cloneable non-save extension properties',()=>{
 const input=fixture();
 input.state.runtimeExtension={source:'canvas-runtime'};
 const result=collectLegacyVillagePickup(input);
 assert.equal(result.outcome,'collected');
 assert.deepEqual(result.state.runtimeExtension,{source:'canvas-runtime'});
});

test('reload projection reconstructs the shadow session from a persisted legacy checkpoint',()=>{
 const collected=collectLegacyVillagePickup(fixture());
 const reloadedInput={
  ...fixture(),
  state:structuredClone(collected.state),
  regionStates:structuredClone(collected.session.regionStates)
 };
 const before=structuredClone(reloadedInput);
 const restored=restoreLegacyVillageSession(reloadedInput);
 assert.equal(restored.outcome,'restored');
 assert.deepEqual(restored.session.regionStates['demo-village'].pickups.herb,{taken:true});
 assert.deepEqual(restored.session.inventory,['清心草']);
 assert.deepEqual(reloadedInput,before,'reload projection must not mutate persisted legacy or sidecar data');
 const duplicate=collectLegacyVillagePickup(reloadedInput);
 assert.equal(duplicate.outcome,'already-collected');
 assert.deepEqual(duplicate.state,reloadedInput.state);
});

test('reload projection migrates a missing sidecar from the authoritative legacy checkpoint',()=>{
 const input=fixture();
 input.state.flags.herbTaken=true;
 input.state.inventory=['清心草'];
 const before=structuredClone(input);
 const restored=restoreLegacyVillageSession(input);
 assert.equal(restored.outcome,'restored');
 assert.deepEqual(restored.session.regionStates['demo-village'].pickups.herb,{taken:true});
 assert.deepEqual(restored.session.inventory,['清心草']);
 assert.deepEqual(input,before,'migration is a read-only projection');
});

test('reload projection rejects a contradictory persisted sidecar without modifying either source',()=>{
 const input=fixture();
 input.state.flags.herbTaken=true;
 input.state.inventory=['清心草'];
 input.regionStates={'demo-village':{npcs:{},pickups:{herb:{taken:false}}}};
 const before=structuredClone(input);
 const restored=restoreLegacyVillageSession(input);
 assert.equal(restored.outcome,'unsupported-state');
 assert.equal(restored.session,null);
 assert.deepEqual(input,before);
});


test('reload projection rejects malformed village sidecar containers without throwing',()=>{
 const input=fixture();
 input.state.flags.herbTaken=true;
 input.state.inventory=['清心草'];
 const malformed=[
  'not-a-record',
  {pickups:'not-a-record'},
  {pickups:[]},
  []
 ];
 for(const village of malformed){
  const candidate={...input,regionStates:{'demo-village':village}};
  const before=structuredClone(candidate.state);
  assert.doesNotThrow(()=>restoreLegacyVillageSession(candidate));
  const result=restoreLegacyVillageSession(candidate);
  assert.equal(result.outcome,'unsupported-state');
  assert.equal(result.session,null);
  assert.deepEqual(candidate.state,before);
 }
});

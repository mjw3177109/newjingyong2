import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {projectLegacyVillageState} from '../src/legacy-village-shadow-projection.js';
import {createLegacyWorldExtension,parseLegacyWorldExtension} from '../src/legacy-world-extension-sidecar.js';

const VILLAGE_REGION=Object.freeze({...BAMBOO_PASS,id:'demo-village',name:'云溪村',kind:'village'});
const world=createRegionWorld([VILLAGE_REGION],[]);
const bambooWorld=createRegionWorld([BAMBOO_PASS],[]);
const fixture=()=>{
  const state=initialState();
  state.player.x=2; state.player.y=4;
  state.inventory=['清心草'];
  state.quest='active';
  return {world,regionId:'demo-village',state,eventHistory:{demoIntroSeen:true},
    techniqueProgression:{learned:['demo-basic-strike']}};
};

test('shadow projection accepts an explicitly classified idle village without mutating legacy input',()=>{
  const input=fixture(), before=structuredClone(input.state);
  const session=projectLegacyVillageState(input);
  assert.equal(session.schemaVersion,1);
  assert.equal(session.activeRegionId,'demo-village');
  assert.deepEqual(session.position,{x:2,y:4});
  assert.deepEqual(session.inventory,['清心草']);
  assert.deepEqual(session.flags.eventHistory,{demoIntroSeen:true});
  assert.deepEqual(session.flags.techniqueProgression,{learned:['demo-basic-strike']});
  assert.deepEqual(input.state,before);
});

test('shadow projection rejects bamboo even when caller omits bambooSession',()=>{
  const input=fixture();
  assert.equal(projectLegacyVillageState({...input,world:bambooWorld,regionId:'bamboo-pass'}),null);
});

test('shadow projection fails closed for active bamboo, combat and dialogue states',()=>{
  const input=fixture();
  assert.equal(projectLegacyVillageState({...input,bambooSession:{position:{x:1,y:1}}}),null);
  assert.equal(projectLegacyVillageState({...input,multiEnemyEncounter:{enemies:[]}}),null);
  assert.equal(projectLegacyVillageState({...input,state:{...input.state,combat:{enemyHp:1}}}),null);
  assert.equal(projectLegacyVillageState({...input,state:{...input.state,dialog:'active'}}),null);
});

test('versioned sidecar round-trips all extension fields beside the projected session',()=>{
  const input=fixture();
  const sidecar=createLegacyWorldExtension({
    equipment:input.state.equipment,journal:input.state.journal,
    eventHistory:input.eventHistory,techniqueProgression:input.techniqueProgression
  });
  assert.ok(sidecar);
  assert.deepEqual(parseLegacyWorldExtension(JSON.stringify(sidecar)),sidecar);
  assert.deepEqual(Object.keys(sidecar).sort(),
    ['equipment','eventHistory','format','journal','techniqueProgression','version']);
});

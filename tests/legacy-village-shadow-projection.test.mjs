import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {projectLegacyVillageState} from '../src/legacy-village-shadow-projection.js';

const world=createRegionWorld([BAMBOO_PASS],[]);
const fixture=()=>{
  const state=initialState();
  state.player.x=2;state.player.y=4;
  state.inventory=['清心草'];
  state.quest='active';
  return {world,regionId:'bamboo-pass',state,eventHistory:{introSeen:true},
    techniqueProgression:{learned:['bamboo_thrust']}};
};

test('projects idle village state without mutating its legacy source',()=>{
  const input=fixture(),before=structuredClone(input.state);
  const session=projectLegacyVillageState(input);
  assert.equal(session.schemaVersion,1);
  assert.equal(session.activeRegionId,'bamboo-pass');
  assert.deepEqual(session.position,{x:2,y:4});
  assert.deepEqual(session.player,{hp:100,maxHp:100,mp:40,maxMp:40,silver:10});
  assert.deepEqual(session.inventory,['清心草']);
  assert.deepEqual(session.flags,{
    quest:'active',gameFlags:{herbTaken:true===false,banditBeaten:false},
    equipment:{weapon:null},journal:['抵达青竹村，江湖之路由此开始。'],
    eventHistory:{introSeen:true},techniqueProgression:{learned:['bamboo_thrust']}
  });
  assert.deepEqual(input.state,before);
});

test('fails closed for active dialog/combat and separately persisted region or encounter state',()=>{
  const input=fixture();
  assert.equal(projectLegacyVillageState({...input,state:{...input.state,combat:{enemyHp:1}}}),null);
  assert.equal(projectLegacyVillageState({...input,state:{...input.state,dialog:'对话'}}),null);
  assert.equal(projectLegacyVillageState({...input,bambooSession:{position:{x:1,y:1}}}),null);
  assert.equal(projectLegacyVillageState({...input,multiEnemyEncounter:{enemies:[]}}),null);
});

test('fails closed when progression fields are absent instead of silently dropping them',()=>{
  const input=fixture();
  assert.equal(projectLegacyVillageState({...input,techniqueProgression:null}),null);
  assert.equal(projectLegacyVillageState({...input,eventHistory:null}),null);
});

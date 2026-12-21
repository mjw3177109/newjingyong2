import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {projectLegacyVillageState} from '../src/legacy-village-shadow-projection.js';

test('shadow projection deeply detaches every persisted legacy input',()=>{
  const world=createRegionWorld([BAMBOO_PASS],[]);
  const state=initialState();
  state.player.x=2;state.player.y=4;
  state.inventory=['清心草'];
  state.quest='active';
  const eventHistory={introSeen:true,nested:{counter:2}};
  const techniqueProgression={learned:['bamboo_thrust'],mastery:{bamboo_thrust:1}};
  const regionStates={'bamboo-pass':{
    npcs:{guide:{spoken:false}},
    pickups:{herb:{taken:false}}
  }};
  const input={world,regionId:'bamboo-pass',state,eventHistory,techniqueProgression,regionStates};
  const before={
    state:structuredClone(state),
    eventHistory:structuredClone(eventHistory),
    techniqueProgression:structuredClone(techniqueProgression),
    regionStates:structuredClone(regionStates)
  };

  const projected=projectLegacyVillageState(input);
  assert.ok(projected);
  assert.deepEqual(state,before.state);
  assert.deepEqual(eventHistory,before.eventHistory);
  assert.deepEqual(techniqueProgression,before.techniqueProgression);
  assert.deepEqual(regionStates,before.regionStates);

  projected.player.hp=1;
  projected.inventory.push('伪造物品');
  projected.flags.eventHistory.nested.counter=99;
  projected.flags.gameFlags.herbTaken=true;
  projected.flags.equipment.weapon='forged_weapon';
  projected.flags.journal.push('伪造日志');
  projected.flags.techniqueProgression.mastery.bamboo_thrust=99;
  projected.regionStates['bamboo-pass'].npcs.guide.spoken=true;
  projected.regionStates['bamboo-pass'].pickups.herb.taken=true;

  assert.deepEqual(state,before.state);
  assert.deepEqual(eventHistory,before.eventHistory);
  assert.deepEqual(techniqueProgression,before.techniqueProgression);
  assert.deepEqual(regionStates,before.regionStates);
});

test('shadow projection rejects accessor-backed legacy state without leaking getter failures',()=>{
  const world=createRegionWorld([BAMBOO_PASS],[]);
  const state=initialState();
  Object.defineProperty(state,'quest',{
    enumerable:true,
    get(){throw new Error('untrusted getter executed');}
  });
  assert.equal(projectLegacyVillageState({
    world,regionId:'bamboo-pass',state,eventHistory:{},
    techniqueProgression:{learned:[]}
  }),null);
});

test('shadow projection accepts deeply frozen legacy snapshots without mutation',()=>{
  const world=createRegionWorld([BAMBOO_PASS],[]);
  const state=initialState();
  state.player.x=3;state.player.y=2;
  state.inventory=['清心草'];
  state.quest='active';
  const eventHistory={introSeen:true,nested:{counter:4}};
  const techniqueProgression={learned:['bamboo_thrust'],mastery:{bamboo_thrust:2}};
  const regionStates={'bamboo-pass':{
    npcs:{guide:{spoken:true}},
    pickups:{herb:{taken:true}}
  }};
  const before={
    state:structuredClone(state),
    eventHistory:structuredClone(eventHistory),
    techniqueProgression:structuredClone(techniqueProgression),
    regionStates:structuredClone(regionStates)
  };
  const freezeDeep=value=>{
    if(value && typeof value==='object' && !Object.isFrozen(value)){
      Object.values(value).forEach(freezeDeep);
      Object.freeze(value);
    }
    return value;
  };
  freezeDeep(state);
  freezeDeep(eventHistory);
  freezeDeep(techniqueProgression);
  freezeDeep(regionStates);

  const projected=projectLegacyVillageState({
    world,regionId:'bamboo-pass',state,eventHistory,
    techniqueProgression,regionStates
  });
  assert.ok(projected);
  projected.player.hp=1;
  projected.inventory.push('投影侧测试物品');
  projected.flags.eventHistory.nested.counter=100;
  projected.regionStates['bamboo-pass'].npcs.guide.spoken=false;

  assert.deepEqual(state,before.state);
  assert.deepEqual(eventHistory,before.eventHistory);
  assert.deepEqual(techniqueProgression,before.techniqueProgression);
  assert.deepEqual(regionStates,before.regionStates);
});

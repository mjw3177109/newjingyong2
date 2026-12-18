import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,move} from '../src/engine.js';
import {createDemoWorldRegistry} from '../src/demo-world-registry.js';
import {projectTrustedVillageSession} from '../src/legacy-village-world-session.js';
import {mirrorLegacyVillageMoveSequence} from '../src/legacy-village-move-sequence-mirror.js';

const fixture=()=>{
  const world=createDemoWorldRegistry();
  const state=initialState();
  const session=projectTrustedVillageSession({world,state,eventHistory:{},techniqueProgression:{learned:[]}});
  return {world,state,session};
};

test('mirrors a continuous sequence and returns only the final candidate',()=>{
  const f=fixture();
  const s0=structuredClone(f.state),s1=move(s0,1,0),s2=move(s1,1,0),s3=move(s2,0,1);
  const input=structuredClone(f.session);
  const result=mirrorLegacyVillageMoveSequence(f.world,input,[
    {before:s0,after:s1},{before:s1,after:s2},{before:s2,after:s3}
  ]);
  assert.ok(result);
  assert.equal(result.stepCount,3);
  assert.equal(result.movedCount,3);
  assert.deepEqual(result.session.position,{x:7,y:9});
  assert.deepEqual(input,f.session);
  assert.deepEqual(f.state,initialState());
});

test('rejects the whole sequence when a later snapshot is discontinuous',()=>{
  const f=fixture(),s0=structuredClone(f.state),s1=move(s0,1,0);
  const forged=move(s1,1,0);
  forged.inventory=['unexpected side effect'];
  const result=mirrorLegacyVillageMoveSequence(f.world,f.session,[
    {before:s0,after:s1},{before:s1,after:forged}
  ]);
  assert.equal(result,null);
});

test('rejects non-position state changes between adjacent movement snapshots',()=>{
  const f=fixture(),s0=structuredClone(f.state),s1=move(s0,1,0);
  const discontinuousBefore=structuredClone(s1);
  discontinuousBefore.inventory.push('unexpected pickup between commands');
  const discontinuousAfter=move(discontinuousBefore,0,1);
  const result=mirrorLegacyVillageMoveSequence(f.world,f.session,[
    {before:s0,after:s1},
    {before:discontinuousBefore,after:discontinuousAfter}
  ]);
  assert.equal(result,null);
});

test('rejects empty, malformed and blocked-to-forged sequences',()=>{
  const f=fixture(),s0=structuredClone(f.state);
  const blockedBefore={...s0,player:{...s0.player,x:6,y:6}};
  const blockedAfter=move(blockedBefore,1,0);
  const forged={...s0,player:{...s0.player,x:7,y:8}};
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,[]),null);
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,[null]),null);
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,[{before:s0,after:forged}]),null);
  const blockedSession=projectTrustedVillageSession({world:f.world,state:blockedBefore,eventHistory:{},techniqueProgression:{learned:[]}});
  const blocked=mirrorLegacyVillageMoveSequence(f.world,blockedSession,[{before:blockedBefore,after:blockedAfter}]);
  assert.ok(blocked);
  assert.equal(blocked.movedCount,0);
  assert.deepEqual(blocked.session.position,{x:6,y:6});
});

test('rejects snapshots with JSON-lossy undefined fields between commands',()=>{
  const f=fixture(),s0=structuredClone(f.state),s1=move(s0,1,0);
  const lossyBefore=structuredClone(s1);
  lossyBefore.unpersistable=undefined;
  const lossyAfter=move(lossyBefore,0,1);
  const result=mirrorLegacyVillageMoveSequence(f.world,f.session,[
    {before:s0,after:s1},{before:lossyBefore,after:lossyAfter}
  ]);
  assert.equal(result,null);
});

test('rejects non-finite, sparse and accessor-bearing snapshot data',()=>{
  const f=fixture(),s0=structuredClone(f.state),s1=move(s0,1,0);
  const nonFinite=structuredClone(s1);
  nonFinite.player.mp=Number.NaN;
  const sparse=structuredClone(s1);
  sparse.inventory=new Array(1);
  const accessor=structuredClone(s1);
  Object.defineProperty(accessor,'hiddenState',{enumerable:true,get(){return 'side effect';}});
  for (const invalid of [nonFinite,sparse,accessor]) {
    assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,[
      {before:s0,after:invalid}
    ]),null);
  }
});

test('validates the sequence container and accepts arrays with double-digit indexes',()=>{
  const f=fixture(),s0=structuredClone(f.state),s1=move(s0,1,0);
  s0.inventory=Array.from({length:12},(_,index)=>`item-${index}`);
  s1.inventory=[...s0.inventory];
  const valid=mirrorLegacyVillageMoveSequence(f.world,f.session,[{before:s0,after:s1}]);
  assert.ok(valid);
  assert.equal(valid.movedCount,1);

  const accessorSteps=[{before:s0,after:s1}];
  Object.defineProperty(accessorSteps,'metadata',{enumerable:true,get(){throw new Error('must not execute');}});
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,accessorSteps),null);

  const symbolSteps=[{before:s0,after:s1}];
  symbolSteps[Symbol('hidden')]=true;
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,symbolSteps),null);

  const sparseSteps=new Array(1);
  assert.equal(mirrorLegacyVillageMoveSequence(f.world,f.session,sparseSteps),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {createWorldSession} from '../src/region-world-session.js';
import {travelWorldSession} from '../src/region-world-travel.js';

const courtyard = () => ({
  ...structuredClone(BAMBOO_PASS), id:'stone-courtyard', name:'石阶小院',
  entry:{x:1,y:4}, exit:{x:10,y:4},
  npc:{id:'courtyard-guide',name:'院中行者',x:6,y:3,dialog:'前路仍需自行探索。'}
});
const makeWorld = () => {
  const target = courtyard();
  return createRegionWorld([BAMBOO_PASS,target],[
    {from:BAMBOO_PASS.id,to:target.id,at:BAMBOO_PASS.exit,arrive:target.entry},
    {from:target.id,to:BAMBOO_PASS.id,at:target.exit,arrive:BAMBOO_PASS.entry}
  ]);
};

test('world travel changes region and arrival position while preserving player state',()=>{
  const world=makeWorld();
  const session={regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit},
    player:{hp:73,mp:21,gold:8},inventory:['herb'],flags:{quest:'active'}};
  const next=travelWorldSession(world,session);
  assert.deepEqual(next,{...session,regionId:'stone-courtyard',position:{x:1,y:4}});
  assert.deepEqual(session.position,BAMBOO_PASS.exit);
  assert.deepEqual(session.player,{hp:73,mp:21,gold:8});
  assert.deepEqual(session.inventory,['herb']);
});

test('travel is rejected away from the exit, during combat/dialog, or for unknown regions',()=>{
  const world=makeWorld(), base={regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit}};
  assert.equal(travelWorldSession(world,{...base,position:{x:9,y:4}}),null);
  assert.equal(travelWorldSession(world,{...base,combat:{active:true}}),null);
  assert.equal(travelWorldSession(world,{...base,dialog:{npc:'pass-keeper'}}),null);
  assert.equal(travelWorldSession(world,{...base,regionId:'missing'}),null);
  assert.equal(travelWorldSession(world,null),null);
});

test('travel returns a detached snapshot and does not mutate world or session',()=>{
  const world=makeWorld(), session={regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit},player:{hp:50}};
  const next=travelWorldSession(world,session);
  next.player.hp=1; next.position.x=99;
  assert.equal(session.player.hp,50);
  assert.deepEqual(session.position,BAMBOO_PASS.exit);
  assert.equal(world.regions[1].entry.x,1);
});

test('travel rejects a session that cannot be detached without throwing',()=>{
  const world=makeWorld();
  const session={regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit},unsafe:()=>{}};
  assert.doesNotThrow(()=>travelWorldSession(world,session));
  assert.equal(travelWorldSession(world,session),null);
});

test('world travel completes a round trip through the declared exits',()=>{
  const world=makeWorld();
  const original={regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit},
    player:{hp:61,mp:17,gold:12},inventory:['herb'],flags:{courtyardVisited:false}};
  const courtyardState=travelWorldSession(world,original);
  assert.equal(courtyardState.regionId,'stone-courtyard');
  assert.deepEqual(courtyardState.position,{x:1,y:4});

  const returnState=travelWorldSession(world,{
    ...courtyardState,
    position:{...courtyard().exit}
  });
  assert.equal(returnState.regionId,'bamboo-pass');
  assert.deepEqual(returnState.position,BAMBOO_PASS.entry);
  assert.deepEqual(returnState.player,original.player);
  assert.deepEqual(returnState.inventory,original.inventory);
  assert.deepEqual(returnState.flags,original.flags);
  assert.equal(original.regionId,'bamboo-pass');
  assert.deepEqual(original.position,BAMBOO_PASS.exit);
});

test('versioned World Session V1 can travel both ways without changing its schema',()=>{
  const world=makeWorld();
  const original=createWorldSession(world,{
    regionId:'bamboo-pass',
    position:{...BAMBOO_PASS.exit},
    player:{hp:61,mp:17,gold:12},
    inventory:['herb'],
    flags:{courtyardVisited:false},
    regionStates:{
      'bamboo-pass':{npcs:{keeper:{met:true}},pickups:{herb:{taken:true}}},
      'stone-courtyard':{npcs:{guide:{met:false}},pickups:{}}
    }
  });
  assert.ok(original);
  assert.equal(original.schemaVersion,1);
  assert.equal(original.activeRegionId,'bamboo-pass');

  const courtyardState=travelWorldSession(world,original);
  assert.ok(courtyardState);
  assert.equal(courtyardState.schemaVersion,1);
  assert.equal(courtyardState.activeRegionId,'stone-courtyard');
  assert.equal(Object.hasOwn(courtyardState,'regionId'),false);
  assert.deepEqual(courtyardState.position,courtyard().entry);
  assert.deepEqual(courtyardState.player,original.player);
  assert.deepEqual(courtyardState.regionStates,original.regionStates);

  const returnState=travelWorldSession(world,{
    ...courtyardState,
    position:{...courtyard().exit}
  });
  assert.equal(returnState.activeRegionId,'bamboo-pass');
  assert.deepEqual(returnState.position,BAMBOO_PASS.entry);
  assert.deepEqual(returnState.player,original.player);
  assert.deepEqual(returnState.inventory,original.inventory);
  assert.deepEqual(returnState.flags,original.flags);
  assert.deepEqual(returnState.regionStates,original.regionStates);
  assert.equal(original.activeRegionId,'bamboo-pass');
  assert.deepEqual(original.position,BAMBOO_PASS.exit);
});

test('versioned world session rejects missing or conflicting active region identity',()=>{
  const world=makeWorld();
  const base=createWorldSession(world,{
    regionId:'bamboo-pass',position:{...BAMBOO_PASS.exit},
    player:{hp:50},inventory:[],flags:{}
  });
  assert.equal(travelWorldSession(world,{...base,activeRegionId:undefined}),null);
  assert.equal(travelWorldSession(world,{...base,regionId:'stone-courtyard'}),null);
});

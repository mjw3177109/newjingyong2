import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {createWorldSession} from '../src/region-world-session.js';

const courtyard={...structuredClone(BAMBOO_PASS),id:'stone-courtyard',name:'石阶小院',entry:{x:1,y:4},exit:{x:10,y:4},npc:{id:'courtyard-guide',name:'院中行者',x:6,y:3,dialog:'继续探索。'}};
const world=createRegionWorld([BAMBOO_PASS,courtyard],[
 {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:courtyard.entry},
 {from:'stone-courtyard',to:'bamboo-pass',at:courtyard.exit,arrive:BAMBOO_PASS.entry}
]);
const base=()=>({regionId:'bamboo-pass',position:{x:2,y:4},player:{hp:70,mp:20,gold:9},inventory:['herb'],flags:{quest:'active'}});

test('world session creates one versioned state with isolated per-region NPC and pickup state',()=>{
 const input=base();input.regionStates={'bamboo-pass':{npcs:{keeper:{met:true}},pickups:{herb:{taken:true}}}};
 const result=createWorldSession(world,input);
 assert.equal(result.schemaVersion,1);assert.equal(result.activeRegionId,'bamboo-pass');
 assert.deepEqual(result.regionStates['bamboo-pass'],input.regionStates['bamboo-pass']);
 assert.deepEqual(result.regionStates['stone-courtyard'],{npcs:{},pickups:{}});
 result.regionStates['bamboo-pass'].npcs.keeper.met=false;
 assert.equal(input.regionStates['bamboo-pass'].npcs.keeper.met,true);
});

test('world session rejects invalid location, active combat/dialog, unknown region and unknown region-state keys',()=>{
 assert.equal(createWorldSession(world,{...base(),position:{x:4,y:1}}),null);
 assert.equal(createWorldSession(world,{...base(),combat:{active:true}}),null);
 assert.equal(createWorldSession(world,{...base(),dialog:'open'}),null);
 assert.equal(createWorldSession(world,{...base(),regionId:'missing'}),null);
 assert.equal(createWorldSession(world,{...base(),regionStates:{ghost:{}}}),null);
});

test('world session rejects malformed per-region state and non-cloneable data without throwing',()=>{
 assert.equal(createWorldSession(world,{...base(),regionStates:{'bamboo-pass':{npcs:[]}}}),null);
 const bad=base();bad.player.callback=()=>{};
 assert.doesNotThrow(()=>createWorldSession(world,bad));
 assert.equal(createWorldSession(world,bad),null);
 const badRegion=base();badRegion.regionStates={'bamboo-pass':{npcs:{callback:()=>{}}}};
 assert.doesNotThrow(()=>createWorldSession(world,badRegion));
 assert.equal(createWorldSession(world,badRegion),null);
});

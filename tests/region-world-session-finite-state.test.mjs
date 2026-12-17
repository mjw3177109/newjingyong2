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

test('world session preserves finite player state and clones the accepted snapshot',()=>{
 const input=base();
 const result=createWorldSession(world,input);
 assert.equal(result.player.hp,70);
 result.player.hp=1;
 assert.equal(input.player.hp,70);
});

test('world session rejects NaN and infinities in player numeric fields',()=>{
 for (const value of [NaN,Infinity,-Infinity]) {
  assert.equal(createWorldSession(world,{...base(),player:{...base().player,hp:value}}),null);
 }
});

test('world session rejects non-finite values nested in player stats and arrays',()=>{
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats:{strength:NaN}}}),null);
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,modifiers:[1,Infinity]}}),null);
});

test('world session rejects non-JSON player containers and cyclic state',()=>{
 for (const value of [new Map([['strength',Infinity]]),new Set([Infinity]),new Date()]) {
  assert.equal(createWorldSession(world,{...base(),player:{...base().player,extension:value}}),null);
 }
 const cyclic={strength:10};
 cyclic.self=cyclic;
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats:cyclic}}),null);
});

test('world session rejects enumerable named properties on arrays',()=>{
 const modifiers=[1,2];
 modifiers.extra=3;
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,modifiers}}),null);
});

test('world session rejects undefined, sparse arrays and accessor-backed player state',()=>{
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,extension:undefined}}),null);
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,modifiers:Array(1)}}),null);
 const accessor={};
 Object.defineProperty(accessor,'strength',{enumerable:true,get(){return 10;}});
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats:accessor}}),null);
});

test('world session rejects JSON-unsafe values in every persisted input section',()=>{
 const cases=[
  {...base(),inventory:[new Map([['item',1]])]},
  {...base(),flags:{quest:undefined}},
  {...base(),regionStates:{'bamboo-pass':{npcs:{guide:new Set(['seen'])}}}},
  {...base(),position:{x:2,y:4,extra:Infinity}}
 ];
 for (const input of cases) assert.equal(createWorldSession(world,input),null);
});

test('world session rejects malformed location, active combat/dialog and unknown region state',()=>{
 assert.equal(createWorldSession(world,{...base(),position:{x:4,y:1}}),null);
 assert.equal(createWorldSession(world,{...base(),combat:{active:true}}),null);
 assert.equal(createWorldSession(world,{...base(),dialog:'open'}),null);
 assert.equal(createWorldSession(world,{...base(),regionId:'missing'}),null);
 assert.equal(createWorldSession(world,{...base(),regionStates:{ghost:{}}}),null);
});

test('world session rejects non-enumerable object properties that persistence would omit',()=>{
 const stats={strength:10};
 Object.defineProperty(stats,'hidden',{value:99,enumerable:false});
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats}}),null);
});

test('world session rejects non-enumerable named array properties',()=>{
 const modifiers=[1,2];
 Object.defineProperty(modifiers,'hidden',{value:3,enumerable:false});
 assert.equal(createWorldSession(world,{...base(),player:{...base().player,modifiers}}),null);
});


test('world session rejects revoked proxies and proxy traps without throwing',()=>{
 const revoked=Proxy.revocable({strength:10},{});
 revoked.revoke();
 assert.doesNotThrow(()=>assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats:revoked.proxy}}),null));
 const hostile=new Proxy({strength:10},{ownKeys(){throw new Error('blocked');}});
 assert.doesNotThrow(()=>assert.equal(createWorldSession(world,{...base(),player:{...base().player,stats:hostile}}),null));
});


test('world session rejects a revoked top-level proxy without throwing',()=>{
 const revoked=Proxy.revocable(base(),{});
 revoked.revoke();
 assert.doesNotThrow(()=>assert.equal(createWorldSession(world,revoked.proxy),null));
});

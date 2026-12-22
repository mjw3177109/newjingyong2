import test from 'node:test';
import assert from 'node:assert/strict';
import {DEMO_VILLAGE_REGION,createDemoVillageRegion} from '../src/demo-village-region.js';
import {createRegionWorld} from '../src/region-world.js';
import {createWorldSession} from '../src/region-world-session.js';
import {collectWorldPickup} from '../src/region-world-interactions.js';

const world=createRegionWorld([createDemoVillageRegion()],[]);
const base=()=>createWorldSession(world,{
  regionId:'demo-village',position:{x:12,y:9},
  player:{hp:100,mp:40,silver:10},inventory:[],flags:{quest:'active'}
});

test('collects a source-backed pickup in range and updates inventory plus region state atomically',()=>{
  const input=base();
  const result=collectWorldPickup(world,input,'herb');
  assert.equal(result.outcome,'collected');
  assert.deepEqual(result.session.inventory,['清心草']);
  assert.deepEqual(result.session.regionStates['demo-village'].pickups.herb,{taken:true});
  assert.deepEqual(input.inventory,[]);
  assert.deepEqual(input.regionStates['demo-village'].pickups,{});
});

test('pickup collection is idempotent and cannot duplicate an item',()=>{
  const once=collectWorldPickup(world,base(),'herb').session;
  const again=collectWorldPickup(world,once,'herb');
  assert.equal(again.outcome,'already-collected');
  assert.deepEqual(again.session,once);
  assert.equal(again.session.inventory.length,1);
});

test('rejects distant, non-pickup and unknown actor interactions without mutation',()=>{
  const input=base();
  assert.equal(collectWorldPickup(world,{...input,position:{x:5,y:8}},'herb').outcome,'out-of-range');
  assert.equal(collectWorldPickup(world,input,'elder').outcome,'not-pickup');
  assert.equal(collectWorldPickup(world,input,'missing').outcome,'not-pickup');
  assert.deepEqual(input.inventory,[]);
});

test('rejects forged registry/session and preserves caller data on failure',()=>{
  const input=base();
  assert.equal(collectWorldPickup({...world},input,'herb').outcome,'invalid-session');
  assert.equal(collectWorldPickup(world,{...input,position:{x:2,y:2}},'herb').outcome,'invalid-session');
  assert.equal(collectWorldPickup(world,{...input,combat:{active:true}},'herb').outcome,'invalid-session');
  assert.deepEqual(input.inventory,[]);
});

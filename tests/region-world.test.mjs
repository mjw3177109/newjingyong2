import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld,getWorldRegion,resolveWorldExit,reachableWorldRegions,validateWorldPosition} from '../src/region-world.js';

function secondRegion() {
  return {
    ...structuredClone(BAMBOO_PASS),
    id:'stone-courtyard', name:'石阶小院',
    entry:{x:1,y:4}, exit:{x:10,y:4},
    npc:{id:'courtyard-guide',name:'院中行者',x:6,y:3,dialog:'前路仍需自行探索。'}
  };
}
const world = () => createRegionWorld(
  [BAMBOO_PASS,secondRegion()],
  [
    {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:secondRegion().entry},
    {from:'stone-courtyard',to:'bamboo-pass',at:secondRegion().exit,arrive:BAMBOO_PASS.entry}
  ]
);

test('world registry validates unique regions and reciprocal exit-entry links',()=>{
  assert.ok(world());
  assert.equal(createRegionWorld([],[]),null);
  assert.equal(createRegionWorld([BAMBOO_PASS,BAMBOO_PASS],[]),null);
  assert.equal(createRegionWorld([BAMBOO_PASS],[{from:'bamboo-pass',to:'missing',at:BAMBOO_PASS.exit,arrive:BAMBOO_PASS.entry}]),null);
  assert.equal(createRegionWorld([BAMBOO_PASS],[{from:'bamboo-pass',to:'bamboo-pass',at:BAMBOO_PASS.exit,arrive:BAMBOO_PASS.entry}]),null);
  assert.equal(createRegionWorld([BAMBOO_PASS,secondRegion()],[{from:'bamboo-pass',to:'stone-courtyard',at:{x:9,y:4},arrive:secondRegion().entry}]),null);
});

test('world exit only resolves at the declared source exit and returns destination entry',()=>{
  const w=world();
  assert.deepEqual(resolveWorldExit(w,'bamboo-pass',BAMBOO_PASS.exit),{regionId:'stone-courtyard',position:{x:1,y:4}});
  assert.equal(resolveWorldExit(w,'bamboo-pass',{x:9,y:4}),null);
  assert.equal(resolveWorldExit(w,'unknown',BAMBOO_PASS.exit),null);
  assert.equal(resolveWorldExit(w,'bamboo-pass',null),null);
});

test('world reachability follows connected region links without duplicates',()=>{
  const w=world();
  assert.deepEqual(reachableWorldRegions(w,'bamboo-pass'),['bamboo-pass','stone-courtyard']);
  assert.deepEqual(reachableWorldRegions(w,'missing'),[]);
});

test('registry owns immutable snapshots and lookups return detached region data',()=>{
  const source=secondRegion(), w=createRegionWorld([BAMBOO_PASS,source],[
    {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:source.entry}
  ]);
  source.blocks.push('2,2');
  assert.equal(w.regions[1].blocks.includes('2,2'),false);
  assert.equal(Object.isFrozen(w.regions[1].blocks),true);
  const detached=getWorldRegion(w,'stone-courtyard');
  detached.blocks.push('2,2');
  assert.equal(w.regions[1].blocks.includes('2,2'),false);
  assert.equal(getWorldRegion(w,'unknown'),null);
});

test('position validator accepts registered walkable tiles and rejects invalid positions',()=>{
  const w=world();
  assert.equal(validateWorldPosition(w,{regionId:'bamboo-pass',position:{x:5,y:5}}),true);
  assert.equal(validateWorldPosition(w,{regionId:'stone-courtyard',position:{x:5,y:5}}),true);
  assert.equal(validateWorldPosition(w,{regionId:'missing',position:{x:5,y:5}}),false);
  assert.equal(validateWorldPosition(w,{regionId:'bamboo-pass',position:{x:12,y:5}}),false);
  assert.equal(validateWorldPosition(w,{regionId:'bamboo-pass',position:{x:4,y:2}}),false);
  assert.equal(validateWorldPosition(w,{regionId:'bamboo-pass',position:{x:6,y:3}}),false);
  assert.equal(validateWorldPosition(w,{regionId:'bamboo-pass',position:{x:1.5,y:3}}),false);
  assert.equal(validateWorldPosition(null,{regionId:'bamboo-pass',position:{x:5,y:5}}),false);
});

test('session registry APIs reject forged, cloned and shallow-copied registries',()=>{
  const trusted=world();
  const forged=structuredClone(trusted);
  assert.equal(validateWorldPosition(forged,{regionId:'bamboo-pass',position:{x:5,y:5}}),false);
  assert.equal(getWorldRegion(forged,'bamboo-pass'),null);
  assert.equal(resolveWorldExit(forged,'bamboo-pass',BAMBOO_PASS.exit),null);
  assert.deepEqual(reachableWorldRegions(forged,'bamboo-pass'),[]);
  assert.equal(validateWorldPosition({...trusted},{regionId:'bamboo-pass',position:{x:5,y:5}}),false);
});

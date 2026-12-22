import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,ACTORS,BLOCKS} from '../src/demo-data.js';
import {VILLAGE_GATE,VILLAGE_RETURN} from '../src/region-travel.js';
import {DEMO_VILLAGE_REGION,createDemoVillageRegion} from '../src/demo-village-region.js';
import {createRegionWorld,getWorldRegion,validateWorldPosition} from '../src/region-world.js';

test('demo village registry is derived from the actual 25x15 Canvas map sources',()=>{
  assert.equal(DEMO_VILLAGE_REGION.width,WIDTH);
  assert.equal(DEMO_VILLAGE_REGION.height,HEIGHT);
  assert.equal(DEMO_VILLAGE_REGION.width,25);
  assert.equal(DEMO_VILLAGE_REGION.height,15);
  assert.deepEqual(DEMO_VILLAGE_REGION.entry,VILLAGE_RETURN);
  assert.deepEqual(DEMO_VILLAGE_REGION.exit,VILLAGE_GATE);
  assert.deepEqual(DEMO_VILLAGE_REGION.blocks,[...BLOCKS].sort());
  assert.equal(DEMO_VILLAGE_REGION.blocks.length,BLOCKS.size);
});

test('all original-demo actors retain exact coordinates and explicit gameplay kinds',()=>{
  const roster=Object.fromEntries(DEMO_VILLAGE_REGION.actors.map(actor=>[actor.id,actor]));
  const expectedKinds={elder:'npc',merchant:'npc',herb:'pickup',bandit:'enemy'};
  for(const [id,source] of Object.entries(ACTORS)){
    assert.deepEqual({x:roster[id].x,y:roster[id].y},{x:source.x,y:source.y});
    assert.equal(roster[id].label,source.name);
    assert.equal(roster[id].kind,expectedKinds[id]);
  }
  assert.deepEqual(
    {id:DEMO_VILLAGE_REGION.npc.id,x:DEMO_VILLAGE_REGION.npc.x,y:DEMO_VILLAGE_REGION.npc.y},
    {id:'village-elder',x:ACTORS.elder.x,y:ACTORS.elder.y}
  );
});

test('real demo village passes the trusted registry and position gates',()=>{
  const world=createRegionWorld([createDemoVillageRegion()],[]);
  assert.ok(world);
  const region=getWorldRegion(world,'demo-village');
  assert.equal(region.kind,'village');
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:{x:VILLAGE_RETURN.x,y:VILLAGE_RETURN.y}}),true);
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:{x:2,y:2}}),false);
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:{x:ACTORS.elder.x,y:ACTORS.elder.y}}),false);
});

test('NPC and enemy actor tiles are occupied while pickup tiles remain walkable',()=>{
  const world=createRegionWorld([createDemoVillageRegion()],[]);
  const positions=Object.fromEntries(DEMO_VILLAGE_REGION.actors.map(actor=>[actor.id,{x:actor.x,y:actor.y}]));
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:positions.elder}),false);
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:positions.merchant}),false);
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:positions.bandit}),false);
  assert.equal(validateWorldPosition(world,{regionId:'demo-village',position:positions.herb}),true);
});

test('demo village descriptor is detached from mutable source collections',()=>{
  const copy=createDemoVillageRegion();
  copy.blocks.push('0,0');
  copy.actors[0].label='tampered';
  assert.equal(DEMO_VILLAGE_REGION.blocks.includes('0,0'),false);
  assert.notEqual(DEMO_VILLAGE_REGION.actors[0].label,'tampered');
});

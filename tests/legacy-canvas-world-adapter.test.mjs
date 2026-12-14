import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {projectTrustedLegacyCanvasVillage} from '../src/legacy-canvas-world-adapter.js';

const village = () => ({
  ...structuredClone(BAMBOO_PASS),
  id:'demo-village', name:'青竹村',
  width:25, height:15,
  entry:{x:1,y:1}, exit:{x:23,y:13},
  npc:{id:'elder',name:'竹隐老人',x:7,y:6,dialog:'原创演示对话。'}
});
const trustedWorld = () => createRegionWorld([village()],[]);
const game = () => ({
  version:2,
  player:{x:5,y:8,hp:73,maxHp:100,mp:21,maxMp:40,silver:17},
  quest:'active', inventory:['清心草','回春散'],
  flags:{herbTaken:true}, equipment:{weapon:'demo-bamboo-blade'},
  combat:null, dialog:'', journal:['accepted demo quest']
});
const args = world => ({
  world, game:game(), eventHistory:{demo_quest_accepted:true},
  techniqueProgression:{learned:['demo-basic-strike']},
  regionId:'demo-village',
  regionStates:{'demo-village':{npcs:{elder:'met'},pickups:{herb:true}}}
});

test('trusted adapter builds a real World Session using the registered region',()=>{
  const result=projectTrustedLegacyCanvasVillage(args(trustedWorld()));
  assert.ok(result);
  assert.equal(result.worldSession.schemaVersion,1);
  assert.equal(result.worldSession.activeRegionId,'demo-village');
  assert.deepEqual(result.worldSession.position,{x:5,y:8});
  assert.deepEqual(result.worldSession.inventory,['清心草','回春散']);
  assert.deepEqual(result.extension.equipment,{weapon:'demo-bamboo-blade'});
  assert.deepEqual(result.extension.journal,['accepted demo quest']);
  assert.deepEqual(result.extension.eventHistory,{demo_quest_accepted:true});
  assert.deepEqual(result.extension.techniqueProgression,{learned:['demo-basic-strike']});
});

test('trusted adapter rejects forged, cloned and shallow-copied registries',()=>{
  const trusted=trustedWorld();
  assert.equal(projectTrustedLegacyCanvasVillage(args(structuredClone(trusted))),null);
  assert.equal(projectTrustedLegacyCanvasVillage(args({...trusted})),null);
  assert.equal(projectTrustedLegacyCanvasVillage(args({
    regions:trusted.regions,links:trusted.links
  })),null);
});

test('trusted adapter rejects an unregistered region, blocked tile and NPC tile',()=>{
  const world=trustedWorld();
  const unknown=args(world); unknown.regionId='not-registered';
  assert.equal(projectTrustedLegacyCanvasVillage(unknown),null);
  const blocked=args(world); blocked.game.player={...blocked.game.player,x:4,y:2};
  assert.equal(projectTrustedLegacyCanvasVillage(blocked),null);
  const npc=args(world); npc.game.player={...npc.game.player,x:7,y:6};
  assert.equal(projectTrustedLegacyCanvasVillage(npc),null);
});

test('trusted adapter rejects transient combat and bamboo sessions',()=>{
  const fighting=args(trustedWorld()); fighting.game.combat={active:true};
  assert.equal(projectTrustedLegacyCanvasVillage(fighting),null);
  const bamboo=args(trustedWorld()); bamboo.bambooSession={regionId:'bamboo-pass'};
  assert.equal(projectTrustedLegacyCanvasVillage(bamboo),null);
});

test('projection leaves the source Canvas save unchanged',()=>{
  const input=args(trustedWorld()), before=structuredClone(input.game);
  projectTrustedLegacyCanvasVillage(input);
  assert.deepEqual(input.game,before);
});

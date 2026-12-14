import test from 'node:test';
import assert from 'node:assert/strict';
import {projectLegacyCanvasVillage} from '../src/legacy-canvas-world-projection.js';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';

const game = () => ({
  version:2,
  player:{x:5,y:8,hp:73,maxHp:100,mp:21,maxMp:40,silver:17},
  quest:'active',
  inventory:['清心草','回春散'],
  flags:{herbTaken:true,banditBeaten:false},
  equipment:{weapon:'demo-bamboo-blade'},
  combat:null,
  dialog:'',
  journal:['collected herb','accepted demo quest']
});
const history = () => ({demo_quest_accepted:true});
const progression = () => ({learned:['demo-basic-strike']});
const regions = () => ({'demo-village':{npcs:{elder:'met'},pickups:{herb:true}}});
const worldRegistry = createRegionWorld([BAMBOO_PASS], []);
const createSession = input => ({schemaVersion:1,activeRegionId:input.regionId,
  position:input.position,player:input.player,inventory:input.inventory,
  flags:input.flags,regionStates:input.regionStates});
const input = overrides => ({
  game:game(),eventHistory:history(),techniqueProgression:progression(),
  regionId:'bamboo-pass',regionStates:regions(),worldRegistry,createSession,
  ...overrides
});

test('projects legacy state only through the canonical registered-region validator',()=>{
  const result=projectLegacyCanvasVillage(input());
  assert.deepEqual(result.worldSession.player,{hp:73,maxHp:100,mp:21,maxMp:40,silver:17});
  assert.deepEqual(result.worldSession.position,{x:5,y:8});
  assert.deepEqual(result.worldSession.inventory,['清心草','回春散']);
  assert.deepEqual(result.worldSession.flags,{quest:'active',legacy:{herbTaken:true,banditBeaten:false}});
  assert.deepEqual(result.extension.equipment,{weapon:'demo-bamboo-blade'});
  assert.deepEqual(result.extension.journal,game().journal);
  assert.deepEqual(result.extension.eventHistory,history());
  assert.deepEqual(result.extension.techniqueProgression,progression());
});

test('projection does not mutate the old save or its nested collections',()=>{
  const old=game(), before=structuredClone(old), state=regions();
  projectLegacyCanvasVillage(input({game:old,regionStates:state}));
  assert.deepEqual(old,before);
  assert.deepEqual(state,regions());
});

test('rejects active combat and unfinished dialog',()=>{
  const fighting=game(); fighting.combat={enemyHp:4};
  const talking=game(); talking.dialog='unfinished conversation';
  assert.equal(projectLegacyCanvasVillage(input({game:fighting})),null);
  assert.equal(projectLegacyCanvasVillage(input({game:talking})),null);
});

test('rejects bamboo and multi-enemy sessions until paired migration exists',()=>{
  assert.equal(projectLegacyCanvasVillage(input({bambooSession:{regionId:'bamboo-pass'}})),null);
  assert.equal(projectLegacyCanvasVillage(input({multiEnemySession:{version:1}})),null);
});

test('rejects malformed resources, missing registry, unknown region and out-of-bounds coordinates',()=>{
  const bad=game(); bad.player.hp=101;
  assert.equal(projectLegacyCanvasVillage(input({game:bad})),null);
  assert.equal(projectLegacyCanvasVillage(input({worldRegistry:null})),null);
  assert.equal(projectLegacyCanvasVillage(input({regionId:'unregistered-region'})),null);
  const outside=game(); outside.player.x=999;
  assert.equal(projectLegacyCanvasVillage(input({game:outside})),null);
});

test('rejects constructor output that cannot be safely cloned or has an invalid shape',()=>{
  const unsafe = data => ({...createSession(data),uncloneable:()=>true});
  assert.equal(projectLegacyCanvasVillage(input({createSession:unsafe})),null);
  for (const create of [()=>null,()=>[],()=>undefined]) {
    assert.equal(projectLegacyCanvasVillage(input({createSession:create})),null);
  }
});

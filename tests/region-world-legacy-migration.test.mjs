import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {VILLAGE_GATE} from '../src/region-travel.js';
import {createRegionWorld} from '../src/region-world.js';
import {migrateBambooCheckpointsToWorldSession} from '../src/region-world-legacy-migration.js';

const courtyard={...structuredClone(BAMBOO_PASS),id:'stone-courtyard',name:'石阶小院',
  entry:{x:1,y:4},exit:{x:10,y:4},
  npc:{id:'courtyard-guide',name:'院中行者',x:6,y:3,dialog:'继续探索。'}};
const world=createRegionWorld([BAMBOO_PASS,courtyard],[
  {from:'bamboo-pass',to:'stone-courtyard',at:BAMBOO_PASS.exit,arrive:courtyard.entry},
  {from:'stone-courtyard',to:'bamboo-pass',at:courtyard.exit,arrive:BAMBOO_PASS.entry}
]);
const legacyRegion={regionId:'bamboo-pass',position:{x:2,y:4}};
const checkpoint=()=>({game:{
  player:{x:VILLAGE_GATE.x,y:VILLAGE_GATE.y,hp:76,maxHp:100,mp:22,maxMp:40,silver:31},
  inventory:['回春散'],flags:{herbTaken:true,banditBeaten:false},equipment:{weapon:null},
  quest:'active',journal:['已到村口'],combat:null,dialog:''
},eventHistory:{introSeen:true},techniqueProgression:{learned:['bamboo_thrust']}});

test('migration preserves player, event history, and technique progression without losing fields',()=>{
  const cp=checkpoint();
  const result=migrateBambooCheckpointsToWorldSession(world,legacyRegion,cp);
  assert.ok(result);
  assert.equal(result.schemaVersion,1);
  assert.equal(result.activeRegionId,'bamboo-pass');
  assert.deepEqual(result.position,legacyRegion.position);
  assert.equal(result.player.hp,76);
  assert.equal(Object.hasOwn(result.player,'x'),false);
  assert.equal(Object.hasOwn(result.player,'y'),false);
  assert.deepEqual(result.inventory,['回春散']);
  assert.deepEqual(result.flags,{quest:'active',gameFlags:cp.game.flags,equipment:cp.game.equipment,
    journal:cp.game.journal,eventHistory:cp.eventHistory,
    techniqueProgression:cp.techniqueProgression});
  assert.deepEqual(legacyRegion,{regionId:'bamboo-pass',position:{x:2,y:4}});
  assert.equal(cp.game.player.x,VILLAGE_GATE.x);
});

test('migration rejects missing, mismatched, active-combat, or invalid legacy checkpoints',()=>{
  assert.equal(migrateBambooCheckpointsToWorldSession(world,legacyRegion,null),null);
  const wrong=checkpoint();wrong.game.player.x=VILLAGE_GATE.x-1;
  assert.equal(migrateBambooCheckpointsToWorldSession(world,legacyRegion,wrong),null);
  const fighting=checkpoint();fighting.game.combat={active:true};
  assert.equal(migrateBambooCheckpointsToWorldSession(world,legacyRegion,fighting),null);
  const missingProgression=checkpoint();delete missingProgression.techniqueProgression;
  assert.equal(migrateBambooCheckpointsToWorldSession(world,legacyRegion,missingProgression),null);
  assert.equal(migrateBambooCheckpointsToWorldSession(world,{...legacyRegion,position:{x:4,y:1}},checkpoint()),null);
  assert.equal(migrateBambooCheckpointsToWorldSession(world,{...legacyRegion,regionId:'other'},checkpoint()),null);
});

test('migration is pure and rejects non-plain checkpoint payloads without throwing',()=>{
  const cp=checkpoint();
  const before=structuredClone(cp);
  const result=migrateBambooCheckpointsToWorldSession(world,legacyRegion,cp);
  assert.ok(result);
  assert.deepEqual(cp,before);
  const bad=checkpoint();bad.eventHistory.callback=()=>{};
  assert.doesNotThrow(()=>migrateBambooCheckpointsToWorldSession(world,legacyRegion,bad));
  assert.equal(migrateBambooCheckpointsToWorldSession(world,legacyRegion,bad),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {projectLegacyCanvasVillage} from '../src/legacy-canvas-world-projection.js';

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
const validatePosition = ({regionId, position}) => regionId === 'demo-village' &&
  position.x >= 0 && position.x < 20 && position.y >= 0 && position.y < 20;
const createSession = input => ({schemaVersion:1,activeRegionId:input.regionId,
  position:input.position,player:input.player,inventory:input.inventory,
  flags:input.flags,regionStates:input.regionStates});

test('projects village V2 state and preserves every sidecar field',()=>{
  const result=projectLegacyCanvasVillage({
    game:game(),eventHistory:history(),techniqueProgression:progression(),
    regionId:'demo-village',regionStates:regions(),createSession,validatePosition
  });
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
  const input=game(), before=structuredClone(input), state=regions();
  projectLegacyCanvasVillage({game:input,eventHistory:history(),
    techniqueProgression:progression(),regionId:'demo-village',
    regionStates:state,createSession,validatePosition});
  assert.deepEqual(input,before);
  assert.deepEqual(state,regions());
});

test('rejects active combat and dialog rather than flattening transient state',()=>{
  const fighting=game(); fighting.combat={enemyHp:4};
  const talking=game(); talking.dialog='unfinished conversation';
  for(const candidate of [fighting,talking]) {
    assert.equal(projectLegacyCanvasVillage({game:candidate,eventHistory:history(),
      techniqueProgression:progression(),regionId:'demo-village',
      regionStates:regions(),createSession}),null);
  }
});

test('rejects bamboo and multi-enemy sessions until paired migration exists',()=>{
  for(const extra of [{bambooSession:{regionId:'bamboo-pass',position:{x:2,y:2}}},
    {multiEnemySession:{version:1}}]) {
    assert.equal(projectLegacyCanvasVillage({game:game(),eventHistory:history(),
      techniqueProgression:progression(),regionId:'demo-village',
      regionStates:regions(),createSession,validatePosition,...extra}),null);
  }
});

test('rejects missing, malformed, and out-of-range source fields',()=>{
  const bad=game(); bad.player.hp=101;
  assert.equal(projectLegacyCanvasVillage({game:bad,eventHistory:history(),
    techniqueProgression:progression(),regionId:'demo-village',
    regionStates:regions(),createSession}),null);
  assert.equal(projectLegacyCanvasVillage({game:game(),eventHistory:history(),
    techniqueProgression:progression(),regionId:'demo-village',
    regionStates:regions(),createSession:null}),null);
});


test('rejects a constructor result that cannot be safely cloned',()=>{
  const unsafe = input => ({...createSession(input),uncloneable:()=>true});
  const result=projectLegacyCanvasVillage({game:game(),eventHistory:history(),
    techniqueProgression:progression(),regionId:'demo-village',
    regionStates:regions(),createSession:unsafe});
  assert.equal(result,null);
});

test('rejects constructor output with an unsupported top-level shape',()=>{
  for (const create of [()=>null,()=>[],()=>undefined]) {
    const result=projectLegacyCanvasVillage({game:game(),eventHistory:history(),
      techniqueProgression:progression(),regionId:'demo-village',
      regionStates:regions(),createSession:create});
    assert.equal(result,null);
  }
});

test('rejects cloneable constructor output that drops or changes projected state',()=>{
  const input={game:game(),eventHistory:history(),techniqueProgression:progression(),
    regionId:'demo-village',regionStates:regions(),validatePosition,createSession};
  const alteredPlayer=source=>({...createSession(source),player:{...source.player,hp:1}});
  const extraField=source=>({...createSession(source),unmapped:true});
  const wrongRegion=source=>({...createSession(source),activeRegionId:'other-region'});
  for(const create of [()=>({}),alteredPlayer,extraField,wrongRegion]){
    assert.equal(projectLegacyCanvasVillage({...input,createSession:create}),null);
  }
});


test('requires a registry-backed position validator and rejects unknown regions or out-of-bounds coordinates',()=>{
  const input={game:game(),eventHistory:history(),techniqueProgression:progression(),
    regionId:'demo-village',regionStates:regions(),createSession,validatePosition};
  assert.equal(projectLegacyCanvasVillage({...input,validatePosition:undefined}),null);
  assert.equal(projectLegacyCanvasVillage({...input,regionId:'unregistered-region'}),null);
  const outside=game(); outside.player.x=999;
  assert.equal(projectLegacyCanvasVillage({...input,game:outside}),null);
  assert.equal(projectLegacyCanvasVillage({...input,validatePosition:()=>{throw new Error('registry unavailable');}}),null);
});

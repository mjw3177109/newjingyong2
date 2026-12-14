import test from 'node:test';
import assert from 'node:assert/strict';
import {createLegacyWorldExtension,parseLegacyWorldExtension} from '../src/legacy-world-extension-sidecar.js';

const valid = () => ({
  equipment:{weapon:'demo-blade'},
  journal:['demo-entry-1'],
  eventHistory:{demo_quest_accepted:true},
  techniqueProgression:{learned:['demo-basic-strike']}
});

test('sidecar preserves every V2 field outside World Session V1',()=>{
  const value=createLegacyWorldExtension(valid());
  assert.deepEqual(value.equipment,valid().equipment);
  assert.deepEqual(value.journal,valid().journal);
  assert.deepEqual(value.eventHistory,valid().eventHistory);
  assert.deepEqual(value.techniqueProgression,valid().techniqueProgression);
  assert.equal(value.version,1);
});

test('sidecar is detached from caller-owned mutable data',()=>{
  const input=valid(), value=createLegacyWorldExtension(input);
  input.journal.push('mutated');
  assert.deepEqual(value.journal,['demo-entry-1']);
});

test('missing fields and malformed event/progression records fail closed',()=>{
  const input=valid(); delete input.journal;
  assert.equal(createLegacyWorldExtension(input),null);
  assert.equal(createLegacyWorldExtension({...valid(),eventHistory:[]}),null);
  assert.equal(createLegacyWorldExtension({...valid(),techniqueProgression:null}),null);
});

test('field types must match the versioned sidecar contract',()=>{
  assert.equal(createLegacyWorldExtension({...valid(),equipment:null}),null);
  assert.equal(createLegacyWorldExtension({...valid(),journal:{entry:'x'}}),null);
  assert.equal(createLegacyWorldExtension({...valid(),journal:['ok',3]}),null);
});

test('non-JSON and lossy values are rejected instead of silently normalized',()=>{
  const withUndefined=valid(); withUndefined.eventHistory.extra=undefined;
  assert.equal(createLegacyWorldExtension(withUndefined),null);
  const withFunction=valid(); withFunction.techniqueProgression.run=()=>{};
  assert.equal(createLegacyWorldExtension(withFunction),null);
  const withInfinity=valid(); withInfinity.equipment.power=Infinity;
  assert.equal(createLegacyWorldExtension(withInfinity),null);
  const cyclic=valid(); cyclic.eventHistory.self=cyclic.eventHistory;
  assert.equal(createLegacyWorldExtension(cyclic),null);
});

test('parser accepts canonical sidecar and rejects unknown schema fields',()=>{
  const value=createLegacyWorldExtension(valid());
  assert.deepEqual(parseLegacyWorldExtension(JSON.stringify(value)),value);
  assert.equal(parseLegacyWorldExtension(JSON.stringify({...value,extra:true})),null);
  assert.equal(parseLegacyWorldExtension(JSON.stringify({...value,version:2})),null);
});

test('parser rejects malformed and oversized payloads',()=>{
  assert.equal(parseLegacyWorldExtension('{'),null);
  assert.equal(parseLegacyWorldExtension(' '.repeat(65537)),null);
});

test('rejects symbol keys, hidden properties and accessor properties',()=>{
  const symbolKey=valid(); symbolKey.eventHistory[Symbol('hidden')]=true;
  assert.equal(createLegacyWorldExtension(symbolKey),null);
  const hidden=valid(); Object.defineProperty(hidden.equipment,'secret',{value:'x',enumerable:false});
  assert.equal(createLegacyWorldExtension(hidden),null);
  const accessor=valid(); Object.defineProperty(accessor.eventHistory,'computed',{enumerable:true,get(){return true;}});
  assert.equal(createLegacyWorldExtension(accessor),null);
});

test('rejects unknown and accessor properties at the sidecar root',()=>{
  assert.equal(createLegacyWorldExtension({...valid(),unexpected:true}),null);
  const accessor=valid();
  Object.defineProperty(accessor,'equipment',{enumerable:true,get(){return {};}});
  assert.equal(createLegacyWorldExtension(accessor),null);
});

test('round-trips dense arrays with multiple entries at every index',()=>{
  const input=valid();
  input.journal=['first','second','third'];
  input.techniqueProgression.learned=['demo-basic-strike','demo-guard'];
  const encoded=createLegacyWorldExtension(input);
  assert.deepEqual(encoded.journal,input.journal);
  assert.deepEqual(encoded.techniqueProgression.learned,input.techniqueProgression.learned);
  assert.deepEqual(parseLegacyWorldExtension(JSON.stringify(encoded)),encoded);
});

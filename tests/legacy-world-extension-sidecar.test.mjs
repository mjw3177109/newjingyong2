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

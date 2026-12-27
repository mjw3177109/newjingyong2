import test from 'node:test';
import assert from 'node:assert/strict';
import { persistRuntimeCheckpoint } from '../src/multi-enemy-runtime-checkpoint.js';

function writers() {
  const calls=[];
  return {calls, saveWorldCheckpoint:(storage,checkpoint)=>{calls.push(['world',storage,checkpoint]);return true;},
    saveMultiEnemyWorldCheckpoint:(storage,checkpoint)=>{calls.push(['encounter',storage,checkpoint]);return true;}};
}

test('world-only runtime state uses canonical world checkpoint writer',()=>{
  const w=writers(), storage={id:'memory'};
  assert.equal(persistRuntimeCheckpoint(storage,{game:{hp:10},eventHistory:{},bambooSession:null,encounter:null},w),true);
  assert.equal(w.calls.length,1);assert.equal(w.calls[0][0],'world');
});

test('restored encounter is preserved through the multi-enemy envelope writer',()=>{
  const w=writers(), storage={id:'memory'}, encounter={version:1,status:'active'};
  const checkpoint={game:{hp:10},eventHistory:{},bambooSession:null,encounter};
  assert.equal(persistRuntimeCheckpoint(storage,checkpoint,w),true);
  assert.equal(w.calls.length,1);assert.equal(w.calls[0][0],'encounter');
  assert.equal(w.calls[0][2].encounter,encounter);
});

test('missing encounter does not invoke battle writer',()=>{
  const w=writers();
  persistRuntimeCheckpoint({}, {game:{},eventHistory:{},bambooSession:null},w);
  assert.deepEqual(w.calls.map(call=>call[0]),['world']);
});

test('invalid writer dependencies fail closed',()=>{
  assert.equal(persistRuntimeCheckpoint({}, {}, {}),false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS} from '../src/bamboo-pass.js';
import {createRegionWorld} from '../src/region-world.js';
import {bootstrapWorldSessionRuntime} from '../src/region-world-session-bootstrap.js';

const world=createRegionWorld([BAMBOO_PASS],[]);
const keys={regionKey:'legacy:region',checkpointKey:'legacy:checkpoint',worldKey:'world:v1'};
const initial={regionId:'bamboo-pass',position:{...BAMBOO_PASS.entry},player:{hp:80,maxHp:100},inventory:[],flags:{}};
function storage(seed={}) {
  const data=new Map(Object.entries(seed));
  return {data,getItem(k){return data.has(k)?data.get(k):null;},
    setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};
}

test('bootstraps a fresh world only when no world or legacy keys exist',()=>{
  const s=storage();
  const runtime=bootstrapWorldSessionRuntime({storage:s,world,keys,initial});
  assert.ok(runtime);
  assert.equal(runtime.origin,'initialized');
  assert.ok(s.getItem(keys.worldKey));
});

test('restores an existing world save without consulting legacy checkpoints',()=>{
  const s=storage();
  const first=bootstrapWorldSessionRuntime({storage:s,world,keys,initial});
  const raw=s.getItem(keys.worldKey);
  s.setItem(keys.regionKey,'stale-legacy-region');
  const second=bootstrapWorldSessionRuntime({storage:s,world,keys,initial});
  assert.ok(second);
  assert.equal(second.origin,'restored');
  assert.equal(s.getItem(keys.worldKey),raw);
  assert.equal(s.getItem(keys.regionKey),'stale-legacy-region');
});

test('fails closed on a partial legacy pair instead of starting a new world',()=>{
  const s=storage({[keys.regionKey]:'legacy-region-only'});
  const runtime=bootstrapWorldSessionRuntime({storage:s,world,keys,initial});
  assert.equal(runtime,null);
  assert.equal(s.getItem(keys.regionKey),'legacy-region-only');
  assert.equal(s.getItem(keys.worldKey),null);
});

test('fails closed when browser storage cannot be inspected',()=>{
  const s=storage();
  s.getItem=()=>{throw Error('storage blocked');};
  assert.equal(bootstrapWorldSessionRuntime({storage:s,world,keys,initial}),null);
});

test('rejects colliding or blank storage keys before reading or writing',()=>{
  const invalid=[
    {...keys,checkpointKey:keys.regionKey},
    {...keys,worldKey:keys.regionKey},
    {...keys,worldKey:keys.checkpointKey},
    {...keys,worldKey:'   '}
  ];
  for (const candidate of invalid) {
    const s=storage({[keys.regionKey]:'keep-me'});
    assert.equal(bootstrapWorldSessionRuntime({storage:s,world,keys:candidate,initial}),null);
    assert.equal(s.getItem(keys.regionKey),'keep-me');
    assert.equal(s.getItem(keys.worldKey),null);
  }
});

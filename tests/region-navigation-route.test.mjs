import test from 'node:test';
import assert from 'node:assert/strict';
import {BAMBOO_PASS, validateRegion} from '../src/bamboo-pass.js';
import {shortestRegionRoute, stepInRegion, reachedRegionExit, regionInteraction} from '../src/region-navigation.js';

const key = p => `${p.x},${p.y}`;
const inside = p => p.x >= 0 && p.y >= 0 && p.x < BAMBOO_PASS.width && p.y < BAMBOO_PASS.height;
const walkable = p => inside(p) && !BAMBOO_PASS.blocks.includes(key(p)) && key(p) !== key(BAMBOO_PASS.npc);

function referenceDistance(start, destination) {
  const queue = [{...start, distance: 0}], seen = new Set([key(start)]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (key(p) === key(destination)) return p.distance;
    for (const [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const next = {x:p.x+dx,y:p.y+dy}, k = key(next);
      if (walkable(next) && !seen.has(k)) { seen.add(k); queue.push({...next,distance:p.distance+1}); }
    }
  }
  return null;
}

test('route finder returns a shortest legal path from entry to exit', () => {
  const route = shortestRegionRoute(BAMBOO_PASS, BAMBOO_PASS.entry);
  assert.ok(Array.isArray(route));
  assert.deepEqual(route.at(-1), BAMBOO_PASS.exit);
  assert.equal(route.length, referenceDistance(BAMBOO_PASS.entry, BAMBOO_PASS.exit));
  let cursor = BAMBOO_PASS.entry;
  for (const next of route) {
    assert.ok(walkable(next), `route crossed blocked or occupied tile ${key(next)}`);
    assert.equal(Math.abs(next.x-cursor.x)+Math.abs(next.y-cursor.y), 1);
    assert.deepEqual(stepInRegion(BAMBOO_PASS,cursor,next.x-cursor.x,next.y-cursor.y),next);
    cursor = next;
  }
  assert.equal(reachedRegionExit(BAMBOO_PASS,cursor),true);
});

test('route finder distinguishes already-there from unreachable', () => {
  assert.deepEqual(shortestRegionRoute(BAMBOO_PASS,BAMBOO_PASS.exit,BAMBOO_PASS.exit),[]);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:4,y:1}),null);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:6,y:3}),null);
});

test('route finder rejects malformed regions and coordinates', () => {
  assert.equal(shortestRegionRoute(null,{x:1,y:1}),null);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,null),null);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:1.5,y:1}),null);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:1,y:4},{x:99,y:99}),null);
  assert.equal(shortestRegionRoute({...BAMBOO_PASS,blocks:[...BAMBOO_PASS.blocks,'1,4']},BAMBOO_PASS.entry),null);
});

test('route finder is deterministic and does not mutate region or endpoints', () => {
  const regionBefore = structuredClone(BAMBOO_PASS);
  const start = {...BAMBOO_PASS.entry}, destination = {...BAMBOO_PASS.exit};
  const first = shortestRegionRoute(BAMBOO_PASS,start,destination);
  const second = shortestRegionRoute(BAMBOO_PASS,start,destination);
  assert.deepEqual(first,second);
  assert.deepEqual(BAMBOO_PASS,regionBefore);
  assert.deepEqual(start,{x:1,y:4});
  assert.deepEqual(destination,{x:10,y:4});
});

test('NPC interaction remains adjacent-only and route may pass around but not through NPC', () => {
  const adjacent = [{x:6,y:2},{x:5,y:3},{x:7,y:3},{x:6,y:4}];
  for (const position of adjacent) assert.equal(regionInteraction(BAMBOO_PASS,position).npcId,'pass-keeper');
  assert.equal(regionInteraction(BAMBOO_PASS,BAMBOO_PASS.npc),null);
  const route = shortestRegionRoute(BAMBOO_PASS,{x:1,y:4},{x:10,y:4});
  assert.ok(route.every(p=>key(p)!==key(BAMBOO_PASS.npc)));
});


test('route finder rejects occupied or blocked destinations and blocked starts', () => {
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:1,y:4},BAMBOO_PASS.npc),null);
  const blockedDestination = BAMBOO_PASS.blocks[0].split(',').map(Number);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:1,y:4},{x:blockedDestination[0],y:blockedDestination[1]}),null);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,{x:blockedDestination[0],y:blockedDestination[1]},BAMBOO_PASS.exit),null);
});

test('returned route is detached from caller-owned endpoints and region data', () => {
  const start = {...BAMBOO_PASS.entry};
  const destination = {...BAMBOO_PASS.exit};
  const before = structuredClone(BAMBOO_PASS);
  const route = shortestRegionRoute(BAMBOO_PASS,start,destination);
  assert.ok(route.length > 0);
  route[0].x = 999;
  assert.deepEqual(start,BAMBOO_PASS.entry);
  assert.deepEqual(destination,BAMBOO_PASS.exit);
  assert.deepEqual(BAMBOO_PASS,before);
  assert.equal(shortestRegionRoute(BAMBOO_PASS,start,destination).at(-1).x,destination.x);
});

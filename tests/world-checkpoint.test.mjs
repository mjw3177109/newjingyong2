import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/engine.js';
import {encodeCheckpoint} from '../src/browser-checkpoint.js';
import {encodeBambooSession} from '../src/bamboo-session-codec.js';
import {VILLAGE_GATE,enterBambooPass,moveBambooSession} from '../src/region-travel.js';
import {encodeWorldCheckpoint,decodeWorldCheckpoint,WORLD_CHECKPOINT_FORMAT} from '../src/world-checkpoint.js';

test('world checkpoint round-trips village progress and event history',()=>{
  const game={...initialState(),player:{...initialState().player,...VILLAGE_GATE}};
  const eventHistory={DEMO_INTRO_SEEN:true};
  const raw=encodeWorldCheckpoint({game,eventHistory});
  assert.ok(raw);
  const restored=decodeWorldCheckpoint(raw);
  assert.deepEqual(restored,{game,eventHistory,bambooSession:null});
});

test('world checkpoint carries a validated bamboo region session beside the village game checkpoint',()=>{
  const initial=initialState();
  const game={...initial,player:{...initial.player,...VILLAGE_GATE}};
  const entered=enterBambooPass(game);
  assert.ok(entered);
  const moved=moveBambooSession(entered,1,0);
  assert.ok(moved);
  const raw=encodeWorldCheckpoint({game,eventHistory:{DEMO_INTRO_SEEN:true},bambooSession:moved});
  assert.ok(raw);
  const restored=decodeWorldCheckpoint(raw);
  assert.deepEqual(restored.game,game);
  assert.deepEqual(restored.eventHistory,{DEMO_INTRO_SEEN:true});
  assert.deepEqual(restored.bambooSession,moved);
  const mismatchedGame={...game,player:{...game.player,x:game.player.x-1}};
  assert.equal(encodeWorldCheckpoint({game:mismatchedGame,bambooSession:moved}),null,'a bamboo region must retain its validated village gate anchor');
});

test('world checkpoint rejects malformed, oversized, unknown-key and invalid-region envelopes',()=>{
  const game=initialState();
  const raw=encodeWorldCheckpoint({game});
  assert.ok(raw);
  assert.equal(decodeWorldCheckpoint('{'),null);
  assert.equal(decodeWorldCheckpoint('x'.repeat(65*1024)),null);
  const extra=JSON.parse(raw); extra.injected=true;
  assert.equal(decodeWorldCheckpoint(JSON.stringify(extra)),null);
  const badRegion=JSON.parse(raw); badRegion.regionSession=JSON.stringify({regionId:'bamboo-pass',position:{x:999,y:999}});
  assert.equal(decodeWorldCheckpoint(JSON.stringify(badRegion)),null);
  const badGame=JSON.parse(raw); badGame.gameCheckpoint='{}';
  assert.equal(decodeWorldCheckpoint(JSON.stringify(badGame)),null);
  assert.equal(JSON.parse(raw).format,WORLD_CHECKPOINT_FORMAT);
  const gate={...game,player:{...game.player,...VILLAGE_GATE}};
  const session=enterBambooPass(gate);
  const mismatched={...gate,player:{...gate.player,x:gate.player.x-1}};
  const forged=JSON.stringify({format:WORLD_CHECKPOINT_FORMAT,version:1,gameCheckpoint:encodeCheckpoint(mismatched),regionSession:encodeBambooSession(session)});
  assert.equal(decodeWorldCheckpoint(forged),null,'decoder must reject a forged region/game anchor mismatch');
});

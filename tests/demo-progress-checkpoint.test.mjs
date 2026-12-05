import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createDemoTechniqueProgression } from '../src/demo-technique-progression.js';
import { encodeDemoProgressCheckpoint, decodeDemoProgressCheckpoint } from '../src/demo-progress-checkpoint.js';

test('round-trips game state, event history, and technique progress together', () => {
  const game = initialState();
  const history = { demo_quest_accepted: true };
  const progression = createDemoTechniqueProgression(['bamboo_thrust']);
  const raw = encodeDemoProgressCheckpoint(game, history, progression);
  const decoded = decodeDemoProgressCheckpoint(raw);
  assert.deepEqual(decoded.game, game);
  assert.deepEqual(decoded.eventHistory, history);
  assert.deepEqual(decoded.techniqueProgression.learned, ['bamboo_thrust']);
});

test('rejects malformed wrappers, unknown versions, and extra keys', () => {
  assert.equal(decodeDemoProgressCheckpoint('{'), null);
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const value = JSON.parse(raw);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify({ ...value, version: 2 })), null);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify({ ...value, extra: true })), null);
});

test('rejects invalid checkpoints and forged technique progression', () => {
  const base = {
    format: 'jianghu-q-demo-progress-checkpoint',
    version: 1,
    checkpoint: 'not-a-checkpoint',
    techniqueProgression: { learned: [] }
  };
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(base)), null);
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const forged = JSON.parse(raw);
  forged.techniqueProgression.learned = ['constructor'];
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(forged)), null);
});

test('rejects sparse technique progress and oversized wrapper input', () => {
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const value = JSON.parse(raw);
  value.techniqueProgression.learned = new Array(1);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(value)), null);
  assert.equal(decodeDemoProgressCheckpoint(' '.repeat(65537)), null);
});

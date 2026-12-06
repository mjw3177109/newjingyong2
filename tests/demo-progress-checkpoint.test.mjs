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
  const visible = JSON.parse(raw);
  assert.equal(visible.format, 'demo-event-envelope');
  assert.equal(visible.game.version, 2);
  assert.deepEqual(visible.eventHistory, history);
});

test('rejects malformed wrappers, unknown versions, and extra keys', () => {
  assert.equal(decodeDemoProgressCheckpoint('{'), null);
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const value = JSON.parse(raw);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify({ ...value, version: 2 })), null);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify({ ...value, extra: true })), null);
});

test('rejects invalid checkpoints and forged technique progression', () => {
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const forged = JSON.parse(raw);
  forged.game.version = 999;
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(forged)), null);
  const forgedTechnique = JSON.parse(raw);
  forgedTechnique.techniqueProgression.learned = ['constructor'];
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(forgedTechnique)), null);
});

test('rejects sparse technique progress and oversized wrapper input', () => {
  const raw = encodeDemoProgressCheckpoint(initialState(), {}, createDemoTechniqueProgression());
  const value = JSON.parse(raw);
  value.techniqueProgression.learned = new Array(1);
  assert.equal(decodeDemoProgressCheckpoint(JSON.stringify(value)), null);
  assert.equal(decodeDemoProgressCheckpoint(' '.repeat(65537)), null);
});

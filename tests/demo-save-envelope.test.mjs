import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/engine.js';
import { createDemoTechniqueProgression } from '../src/demo-technique-progression.js';
import { encodeDemoSaveEnvelope, decodeDemoSaveEnvelope } from '../src/demo-save-envelope.js';

const progression = () => createDemoTechniqueProgression(['bamboo_thrust']);

test('round-trips a valid legacy engine save with separate demo technique progress', () => {
  const save = initialState();
  const encoded = encodeDemoSaveEnvelope(save, progression());
  assert.equal(typeof encoded, 'string');
  const decoded = decodeDemoSaveEnvelope(encoded);
  assert.deepEqual(decoded.save, save);
  assert.deepEqual(decoded.techniqueProgression.learned, ['bamboo_thrust']);
});

test('does not mutate the supplied legacy save or progression', () => {
  const save = initialState();
  const learned = progression();
  const beforeSave = structuredClone(save);
  encodeDemoSaveEnvelope(save, learned);
  assert.deepEqual(save, beforeSave);
  assert.deepEqual(learned.learned, ['bamboo_thrust']);
});

test('rejects malformed, unknown-version, and extra-key envelopes', () => {
  assert.equal(decodeDemoSaveEnvelope('{'), null);
  const base = { format: 'jianghu-q-demo-save', version: 1, save: initialState(), techniqueProgression: progression() };
  assert.equal(decodeDemoSaveEnvelope(JSON.stringify({ ...base, version: 2 })), null);
  assert.equal(decodeDemoSaveEnvelope(JSON.stringify({ ...base, unexpected: true })), null);
});

test('rejects invalid engine saves and forged or sparse technique progress', () => {
  assert.equal(encodeDemoSaveEnvelope({ ...initialState(), unexpected: true }, progression()), null);
  assert.equal(encodeDemoSaveEnvelope(initialState(), { learned: ['constructor'] }), null);
  assert.equal(encodeDemoSaveEnvelope(initialState(), { learned: [, 'bamboo_thrust'] }), null);
});

test('rejects oversized envelope input', () => {
  assert.equal(decodeDemoSaveEnvelope(' '.repeat(65537)), null);
});

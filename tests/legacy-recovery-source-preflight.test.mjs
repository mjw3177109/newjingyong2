import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLegacyRecoverySources } from '../src/legacy-recovery-source-preflight.js';

const flags = (bambooSessionPresent, bambooEntryPresent, multiEnemySessionPresent) => ({
  bambooSessionPresent, bambooEntryPresent, multiEnemySessionPresent
});

test('clean browser has no legacy recovery source', () => {
  const plan = classifyLegacyRecoverySources(flags(false, false, false));
  assert.equal(plan.status, 'empty');
  assert.equal(plan.reason, 'no-legacy-region-or-combat-session');
  assert.equal(plan.preserveStoredData, true);
});

test('complete bamboo pair is only a candidate pending payload validation', () => {
  const plan = classifyLegacyRecoverySources(flags(true, true, false));
  assert.equal(plan.status, 'candidate');
  assert.equal(plan.reason, 'bamboo-pair-requires-payload-validation');
  assert.deepEqual(plan.sources, { bambooSession: true, bambooEntry: true, multiEnemy: false });
});

test('orphaned bamboo session is blocked without deleting either source', () => {
  const plan = classifyLegacyRecoverySources(flags(true, false, false));
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'incomplete-bamboo-pair');
  assert.equal(plan.preserveStoredData, true);
});

test('orphaned bamboo entry is also blocked', () => {
  const plan = classifyLegacyRecoverySources(flags(false, true, false));
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'incomplete-bamboo-pair');
});

test('multi-enemy recovery remains a candidate until both payloads are validated', () => {
  const plan = classifyLegacyRecoverySources(flags(false, false, true));
  assert.equal(plan.status, 'candidate');
  assert.equal(plan.reason, 'multi-enemy-pair-requires-payload-validation');
});

test('simultaneous bamboo and multi-enemy sessions fail closed', () => {
  const plan = classifyLegacyRecoverySources(flags(true, true, true));
  assert.equal(plan.status, 'blocked');
  assert.equal(plan.reason, 'conflicting-region-and-combat-sessions');
  assert.equal(plan.preserveStoredData, true);
});

test('malformed or extra source flags are rejected', () => {
  assert.equal(classifyLegacyRecoverySources(null).reason, 'invalid-input');
  assert.equal(classifyLegacyRecoverySources({ ...flags(false, false, false), unknown: false }).reason, 'invalid-source-flags');
  assert.equal(classifyLegacyRecoverySources(flags(false, 0, false)).reason, 'invalid-source-flags');
});

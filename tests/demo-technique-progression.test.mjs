import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDemoTechniqueProgression,
  learnDemoTechnique,
  castLearnedDemoTechnique
} from '../src/demo-technique-progression.js';

const snapshot = () => ({playerMp:20, attack:12, weaponBonus:4, enemyHp:40});

test('new demo progression starts with no learned techniques', () => {
  assert.deepEqual(createDemoTechniqueProgression(), {learned:[]});
});

test('learning accepts a registered technique and returns a new immutable state', () => {
  const before = createDemoTechniqueProgression();
  const after = learnDemoTechnique(before, 'bamboo_thrust');
  assert.deepEqual(after.learned, ['bamboo_thrust']);
  assert.deepEqual(before.learned, []);
  assert.equal(Object.isFrozen(after), true);
  assert.equal(Object.isFrozen(after.learned), true);
});

test('learning rejects unknown, duplicate, malformed and prototype identifiers', () => {
  const state = createDemoTechniqueProgression();
  for (const id of ['missing','constructor','toString','__proto__','',null,4]) {
    assert.equal(learnDemoTechnique(state, id), null);
  }
  assert.equal(learnDemoTechnique(learnDemoTechnique(state,'bamboo_thrust'),'bamboo_thrust'), null);
  assert.equal(createDemoTechniqueProgression(['bamboo_thrust','bamboo_thrust']), null);
  assert.equal(createDemoTechniqueProgression(['constructor']), null);
});

test('an unlearned technique cannot be cast', () => {
  assert.equal(castLearnedDemoTechnique(createDemoTechniqueProgression(), snapshot(), 'bamboo_thrust'), null);
});

test('casting a learned technique commits MP and enemy HP to a new snapshot', () => {
  const progression = learnDemoTechnique(createDemoTechniqueProgression(), 'bamboo_thrust');
  const before = snapshot();
  const cast = castLearnedDemoTechnique(progression, before, 'bamboo_thrust');
  assert.equal(cast.result.damage, 20);
  assert.equal(cast.nextSnapshot.playerMp, 12);
  assert.equal(cast.nextSnapshot.enemyHp, 20);
  assert.deepEqual(before, snapshot());
  assert.deepEqual(progression.learned, ['bamboo_thrust']);
});

test('casting fails closed for insufficient MP or invalid progression', () => {
  const progression = learnDemoTechnique(createDemoTechniqueProgression(), 'returning_wind');
  assert.equal(castLearnedDemoTechnique(progression, {...snapshot(),playerMp:11}, 'returning_wind'), null);
  assert.equal(castLearnedDemoTechnique({learned:['constructor']}, snapshot(), 'bamboo_thrust'), null);
});

test('casting revalidates the complete progression and returns a frozen canonical copy', () => {
  const forged = {learned:['bamboo_thrust','constructor']};
  assert.equal(castLearnedDemoTechnique(forged, snapshot(), 'bamboo_thrust'), null);
  assert.equal(castLearnedDemoTechnique({learned:['bamboo_thrust','bamboo_thrust']}, snapshot(), 'bamboo_thrust'), null);
  const cast = castLearnedDemoTechnique({learned:['bamboo_thrust']}, snapshot(), 'bamboo_thrust');
  assert.equal(Object.isFrozen(cast.progression), true);
  assert.equal(Object.isFrozen(cast.progression.learned), true);
});

test('sparse learned arrays are rejected instead of skipping missing slots', () => {
  const sparse = new Array(1);
  assert.equal(createDemoTechniqueProgression(sparse), null);
  assert.equal(
    castLearnedDemoTechnique({learned:[, 'bamboo_thrust']}, snapshot(), 'bamboo_thrust'),
    null
  );
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [main, html] = await Promise.all([
  readFile(new URL('../src/main.js', import.meta.url), 'utf8'),
  readFile(new URL('../index.html', import.meta.url), 'utf8')
]);

test('player UI routes technique commands through the shared combat dispatcher', () => {
  assert.match(main, /import \{dispatchCombatCommand\} from '\.\/combat-command-dispatcher\.js'/);
  assert.match(main, /function techniqueAction\(\)/);
  assert.match(main, /dispatchCombatCommand\(state,\{type:'technique',techniqueId:'bamboo_thrust'\},techniqueProgression\)/);
});

test('learning control is gated by quest, location, dialogue and silver', () => {
  assert.match(main, /function learnTechnique\(\)/);
  assert.match(main, /state\.quest==='unstarted'/);
  assert.match(main, /state\.player\.silver<5/);
  assert.match(main, /learnDemoTechnique\(techniqueProgression,'bamboo_thrust'\)/);
  assert.match(html, /id="learn-technique"/);
});

test('combat technique control is disabled until learned and sufficiently powered', () => {
  assert.match(main, /techniqueButton\.disabled=!state\.combat\|\|!techniqueProgression\.learned\.includes\('bamboo_thrust'\)\|\|state\.player\.mp<8/);
  assert.match(html, /id="technique"/);
});

test('technique progress continues through the existing checkpoint envelope', () => {
  assert.match(main, /encodeDemoProgressCheckpoint\(state,eventHistory,techniqueProgression\)/);
  assert.match(main, /techniqueProgression=envelope\?envelope\.techniqueProgression:createDemoTechniqueProgression\(\)/);
});

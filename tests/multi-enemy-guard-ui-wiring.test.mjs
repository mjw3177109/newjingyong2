import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('multi-enemy guard has a dedicated visible control wired to the engine gateway', () => {
  assert.match(html, /id="multi-enemy-guard"/);
  assert.match(main, /dispatchCombatCommand\(state,\{type:'multi-enemy-guard',encounter:multiEnemyEncounter\}/);
  assert.match(main, /\$\('multi-enemy-guard'\)\.onclick=multiEnemyGuard/);
  assert.match(main, /multiEnemyGuard\(\)[\s\S]*?persistMultiEnemySession\(\)/);
  assert.match(main, /multi-enemy-guard'\)\.disabled=!multiEnemyEncounter/);
});

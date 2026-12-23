import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('first combat victory is persisted before publishing Canvas state', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('function combatAction(command)');
  assert.notEqual(start, -1, 'combatAction must exist');
  const end = source.indexOf('// Mouse and touch taps', start);
  assert.notEqual(end, -1, 'combatAction boundary must be identifiable');
  const body = source.slice(start, end);
  assert.match(body, /applySavedEvent\(DEMO_FIRST_VICTORY_MARKER,next,eventHistory\)/);
  assert.match(body, /if\(!result\.applied\)\{toast\('战斗胜利事件校验失败，状态未改变'\);return;\}/);
  assert.match(body, /commitNpcEventTransition\(result\.game,result\.eventHistory\);return;/);
  assert.doesNotMatch(body, /eventHistory=result\.eventHistory;update\(result\.game\)/);
});

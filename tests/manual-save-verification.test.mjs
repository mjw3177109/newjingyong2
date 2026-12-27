import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
test('manual save delegates to the verified world checkpoint transaction',()=>{
 const start=source.indexOf('function save(){'),end=source.indexOf('function load(){',start);
 assert.ok(start>=0&&end>start);
 const body=source.slice(start,end);
 assert.match(body,/commitWorld\(\)/);
 assert.ok(body.indexOf('commitWorld()')<body.indexOf('世界进度已保存'));
 const commitStart=source.indexOf('function commitWorld('),commitEnd=source.indexOf('function update(',commitStart);
 const commit=source.slice(commitStart,commitEnd);
 assert.match(commit,/persistRuntimeCheckpoint\(worldStorage,\{game:nextGame,eventHistory:nextHistory,bambooSession:nextSession,encounter:nextEncounter\},\{saveWorldCheckpoint,saveMultiEnemyWorldCheckpoint\}\)/);
});

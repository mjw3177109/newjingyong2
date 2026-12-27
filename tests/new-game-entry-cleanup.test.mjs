import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
test('new game replaces the aggregate world checkpoint before publishing reset state',()=>{
 const start=main.indexOf('function newGame(){'),end=main.indexOf('function doMove(',start);assert.ok(start>=0&&end>start);
 const body=main.slice(start,end);assert.match(body,/commitWorld\(fresh,\{\},null,null\)/);
 assert.ok(body.indexOf('commitWorld(fresh')<body.indexOf('state=fresh'));
 assert.doesNotMatch(body,/clearBambooEntry|clearBambooSession|removeItem\(/);
});
test('manual load restores game, event history and region from the world envelope',()=>{
 const start=main.indexOf('function load(){'),end=main.indexOf('function newGame(){',start);const body=main.slice(start,end);
 assert.match(body,/loadWorldCheckpoint\(worldStorage\)/);assert.match(body,/bambooSession=checkpoint\.bambooSession/);
});
test('portable import commits the complete world envelope before publishing it',()=>{
 const start=main.indexOf("$('import-save-file').onchange="),end=main.indexOf('function stepTowardKeeper()',start);const body=main.slice(start,end);
 assert.match(body,/decodeWorldCheckpoint/);assert.match(body,/commitWorld\(imported,checkpoint\.eventHistory,checkpoint\.bambooSession,checkpoint\.encounter\?\?null\)/);
 assert.ok(body.indexOf('commitWorld(imported')<body.indexOf('state=imported'));
});
test('region exit commits the village return and clears region in the same envelope',()=>{
 const start=main.indexOf('function action(){'),end=main.indexOf('const DEMO_FIRST_VICTORY_MARKER',start);const body=main.slice(start,end);
 assert.match(body,/commitWorld\(returned,eventHistory,null\)/);
 assert.ok(body.indexOf('commitWorld(returned')<body.indexOf('bambooSession=null;state=returned'));
});

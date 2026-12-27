import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function body(start,next){const a=source.indexOf(start),b=source.indexOf(next,a+start.length);assert.ok(a>=0&&b>a);return source.slice(a,b);}
test('manual save commits the aggregate world checkpoint in every region',()=>{
 const save=body('function save(){','function load(){');
 assert.match(save,/commitWorld\(\)/);
 assert.doesNotMatch(save,/if\(bambooSession\)/);
});
test('portable export serializes the aggregate world checkpoint including region session',()=>{
 const exp=body('function exportSave() {',"$('interact').onclick");
 assert.match(exp,/const checkpoint=\{game:state,eventHistory,bambooSession\}/);
 assert.match(exp,/encounter\?encodeMultiEnemyWorldCheckpoint\(\{\.\.\.checkpoint,encounter\}\):encodeWorldCheckpoint\(checkpoint\)/);
 assert.doesNotMatch(exp,/if\(bambooSession\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const start=source.indexOf('function exportSave() {'),end=source.indexOf("\n$('interact').onclick=",start);
assert.ok(start>=0&&end>start);
const exportSource=source.slice(start,end);
function exercise({raw='{"format":"jianghu-world-checkpoint-v1"}',encounter=null,fail=false,clickFail=false,removeFail=false,appendFail=false}={}){
 const messages=[],links=[],revoked=[],encoders=[];
 const context={state:{},eventHistory:{},bambooSession:{regionId:'bamboo-pass',position:{x:2,y:4}},encounter,MAX_SAVE_FILE_BYTES:65536,
  encodeWorldCheckpoint:()=>{encoders.push('world');return raw;},encodeMultiEnemyWorldCheckpoint:()=>{encoders.push('multi');return raw;},TextEncoder,Blob,
  URL:{createObjectURL:()=>{if(fail)throw Error('blocked');return 'blob:test';},revokeObjectURL:u=>revoked.push(u)},
  document:{createElement:()=>{const link={click(){link.clicked=true;if(clickFail)throw Error('click');},remove(){link.removed=true;if(removeFail)throw Error('remove');}};links.push(link);return link;},body:{appendChild(){if(appendFail)throw Error('append');}}},
  setTimeout:fn=>fn(),toast:m=>messages.push(m)};
 runInNewContext(exportSource+'\nexportSave();',context,{timeout:1000});
 return {messages,links,revoked,encoders};
}
test('world export includes active region rather than refusing it',()=>{
 const r=exercise();assert.deepEqual(r.messages,['已导出原创世界存档 JSON']);assert.equal(r.links[0].download,'jianghu-world-checkpoint-v1.json');assert.equal(r.links[0].clicked,true);assert.deepEqual(r.revoked,['blob:test']);
});
test('world export routes a restored encounter through the multi-enemy envelope encoder',()=>{\n const r=exercise({encounter:{id:'demo-encounter'}});\n assert.deepEqual(r.messages,['已导出原创世界存档 JSON']);assert.equal(r.links[0].clicked,true);assert.deepEqual(r.revoked,['blob:test']);assert.deepEqual(r.encoders,['multi']);
});
test('world export rejects invalid or oversized payloads',()=>{
 for(const raw of ['', '汉'.repeat(22000)]){const r=exercise({raw});assert.deepEqual(r.messages,['存档导出失败']);assert.equal(r.links.length,0);}
});
test('world export releases blob URL when click, remove or append fails',()=>{
 for(const options of [{clickFail:true},{removeFail:true},{appendFail:true}]){
  const r=exercise(options);assert.deepEqual(r.messages,['存档导出失败']);assert.deepEqual(r.revoked,['blob:test']);
 }
});
test('world export reports URL creation failure',()=>{const r=exercise({fail:true});assert.deepEqual(r.messages,['存档导出失败']);});

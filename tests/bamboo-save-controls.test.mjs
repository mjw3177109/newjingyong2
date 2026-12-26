import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
test('bamboo view keeps world save and export enabled',()=>{
 const start=source.indexOf('function paint(){'),branch=source.indexOf('if(bambooSession){',start),end=source.indexOf('return;',branch);
 const block=source.slice(branch,end);
 assert.match(block,/\$\('save'\)\.disabled=false/);
 assert.match(block,/\$\('export-save'\)\.disabled=false/);
});
test('village view keeps save and export enabled after returning',()=>{
 const start=source.indexOf('function paint(){'),branch=source.indexOf('if(bambooSession){',start),end=source.indexOf('return;',branch);
 const village=source.slice(end,source.indexOf('ctx.clearRect',end));
 assert.match(village,/\$\('save'\)\.disabled=false/);
 assert.match(village,/\$\('export-save'\)\.disabled=false/);
});

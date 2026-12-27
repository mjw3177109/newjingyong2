import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {persistRuntimeCheckpoint} from '../src/multi-enemy-runtime-checkpoint.js';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const commitStart=source.indexOf('function commitWorld('),commitEnd=source.indexOf('function update(',commitStart);
const saveStart=source.indexOf('function save(){'),saveEnd=source.indexOf('function load(){',saveStart);
assert.ok(commitStart>=0&&commitEnd>commitStart&&saveStart>=0&&saveEnd>saveStart);
const implementation=source.slice(commitStart,commitEnd)+source.slice(saveStart,saveEnd);
function exercise({silent=false,throws=false,region=null,encounter=null,blocked=false}={}){
 const messages=[],values=new Map(),calls=[];
 const storage={getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>{if(throws)throw Error('quota');if(!silent)values.set(k,v);},removeItem:k=>values.delete(k)};
 const writeCheckpoint=(target,checkpoint)=>{
  try{const previous=target.getItem('world');const encoded=JSON.stringify(checkpoint);target.setItem('world',encoded);if(target.getItem('world')===encoded)return true;if(previous===null)target.removeItem('world');else target.setItem('world',previous);return false;}catch{return false;}
 };
 const saveWorldCheckpoint=(target,checkpoint)=>{calls.push('world');return writeCheckpoint(target,checkpoint);};
 const saveMultiEnemyWorldCheckpoint=(target,checkpoint)=>{calls.push('multi');return writeCheckpoint(target,checkpoint);};
 const context={worldStorage:storage,saveWorldCheckpoint,saveMultiEnemyWorldCheckpoint,persistRuntimeCheckpoint,startupBlocked:blocked,state:{player:{x:1,y:1}},eventHistory:{},bambooSession:region,encounter,toast:m=>messages.push(m)};
 runInNewContext(implementation+'\nsave();',context,{timeout:1000});
 return {messages,values,calls};
}
test('manual save reports success only after world checkpoint readback',()=>{
 const r=exercise();assert.deepEqual(r.messages,['世界进度已保存（含当前区域位置）']);assert.ok(r.values.has('world'));
});
test('manual save rejects silently dropped writes and storage exceptions',()=>{
 assert.deepEqual(exercise({silent:true}).messages,['世界存档无效或浏览器存储不可用']);
 assert.deepEqual(exercise({throws:true}).messages,['世界存档无效或浏览器存储不可用']);
});
test('manual save accepts a live region session through the aggregate checkpoint',()=>{
 assert.deepEqual(exercise({region:{regionId:'bamboo-pass',position:{x:2,y:4}}}).messages,['世界进度已保存（含当前区域位置）']);
});
test('manual save preserves a restored encounter through the multi-enemy writer',()=>{
 const r=exercise({encounter:{id:'demo-encounter',status:'active'}});
 assert.deepEqual(r.messages,['世界进度已保存（含当前区域位置）']);
 assert.ok(r.values.has('world'));assert.deepEqual(r.calls,['multi']);
});
test('manual save fails closed when startup storage authority is blocked',()=>{
 assert.deepEqual(exercise({blocked:true}).messages,['世界存档无效或浏览器存储不可用']);
});

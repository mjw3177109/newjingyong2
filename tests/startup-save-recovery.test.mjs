import test from 'node:test';
import assert from 'node:assert/strict';
import {readStartupCheckpoint} from '../src/startup-save-recovery.js';

const checkpoint={game:{quest:'active'},eventHistory:{accepted:true}};
function storageWith(raw,{throws=false}={}) {
 let reads=0;
 return {storage:{getItem(key){reads++;assert.equal(key,'jianghu-q-save-v1');if(throws)throw new Error('blocked');return raw;}},reads:()=>reads};
}

test('startup restores a valid checkpoint from one storage read without writing',()=>{
 const fixture=storageWith('valid');
 const result=readStartupCheckpoint(fixture.storage,'jianghu-q-save-v1',raw=>raw==='valid'?checkpoint:null,64);
 assert.deepEqual(result,{status:'restored',checkpoint});
 assert.equal(fixture.reads(),1);
});
test('startup reports empty storage without invoking decoder',()=>{
 const fixture=storageWith(null);
 const result=readStartupCheckpoint(fixture.storage,'jianghu-q-save-v1',()=>{throw new Error('must not decode');},64);
 assert.deepEqual(result,{status:'empty'});
 assert.equal(fixture.reads(),1);
});
test('startup rejects invalid checkpoint and preserves the stored value',()=>{
 const fixture=storageWith('{bad');
 const result=readStartupCheckpoint(fixture.storage,'jianghu-q-save-v1',()=>null,64);
 assert.deepEqual(result,{status:'invalid'});
 assert.equal(fixture.reads(),1);
});
test('startup rejects oversized UTF-8 checkpoint before decoding',()=>{
 const fixture=storageWith('武侠');
 let decoded=false;
 const result=readStartupCheckpoint(fixture.storage,'jianghu-q-save-v1',()=>{decoded=true;return checkpoint;},5);
 assert.deepEqual(result,{status:'oversize'});
 assert.equal(decoded,false);
});
test('storage denial is reported without throwing',()=>{
 const fixture=storageWith(null,{throws:true});
 assert.deepEqual(readStartupCheckpoint(fixture.storage,'jianghu-q-save-v1',()=>null,64),{status:'storage-unavailable'});
 assert.equal(fixture.reads(),1);
});
test('invalid dependency arguments fail closed',()=>{
 assert.deepEqual(readStartupCheckpoint(null,'key',()=>null,64),{status:'storage-unavailable'});
 assert.deepEqual(readStartupCheckpoint({},'key',()=>null,64),{status:'storage-unavailable'});
});

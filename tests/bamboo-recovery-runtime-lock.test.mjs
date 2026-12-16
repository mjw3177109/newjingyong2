import test from 'node:test';
import assert from 'node:assert/strict';
import {installBambooRecoveryRuntimeLock} from '../src/bamboo-recovery-runtime-lock.js';

function fakeDocument({failOverlay=false}={}) {
  const listeners = new Map();
  const make = tag => ({tag, attributes:{}, style:{}, dataset:{}, children:[],
    setAttribute(k,v){this.attributes[k]=v;}, append(...nodes){this.children.push(...nodes);}, appendChild(node){if(failOverlay)throw new Error('overlay unavailable');this.children.push(node);}});
  const body=make('body');
  return {body, listeners,
    createElement:make,
    addEventListener(type,fn,capture){listeners.set(type,{fn,capture});}};
}

test('runtime recovery lock overlays the game and captures every input class',()=>{
  const doc=fakeDocument();
  assert.equal(installBambooRecoveryRuntimeLock(doc),true);
  assert.equal(doc.body.children.length,1);
  assert.equal(doc.body.children[0].dataset.recoveryLock,'bamboo');
  for(const type of ['click','keydown','pointerdown','submit']){
    const listener=doc.listeners.get(type);
    assert.equal(listener.capture,true);
    let prevented=false,stopped=false;
    listener.fn({preventDefault(){prevented=true;},stopImmediatePropagation(){stopped=true;}});
    assert.equal(prevented,true);assert.equal(stopped,true);
  }
});

test('runtime recovery lock is idempotent',()=>{
  const doc=fakeDocument();
  assert.equal(installBambooRecoveryRuntimeLock(doc),true);
  assert.equal(installBambooRecoveryRuntimeLock(doc),true);
  assert.equal(doc.body.children.length,1);
  assert.equal(doc.listeners.size,4);
});

test('input barrier survives failure to render the visual overlay',()=>{
  const doc=fakeDocument({failOverlay:true});
  assert.equal(installBambooRecoveryRuntimeLock(doc),true);
  assert.equal(doc.listeners.size,4);
  assert.equal(doc.body.children.length,0);
  const listener=doc.listeners.get('click');
  let prevented=false;
  listener.fn({preventDefault(){prevented=true;},stopImmediatePropagation(){}});
  assert.equal(prevented,true);
});

test('missing document fails closed without throwing',()=>{
  assert.equal(installBambooRecoveryRuntimeLock(null),false);
});

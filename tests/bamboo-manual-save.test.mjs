import test from 'node:test';
import assert from 'node:assert/strict';
import {saveBambooManualProgress} from '../src/bamboo-manual-save.js';

const session = Object.freeze({position:Object.freeze({x:3,y:4})});

test('manual bamboo save reports success only after the recovery pair is verified', () => {
  const messages=[]; let received=null; let locked=false;
  const saved=saveBambooManualProgress(session, value => {received=value;return {status:'saved'};}, () => {locked=true;}, message=>messages.push(message));
  assert.equal(saved,true); assert.equal(received,session); assert.equal(locked,false);
  assert.match(messages[0],/入口快照与当前位置均已校验/);
});

test('manual bamboo save keeps the old recovery pair when the transaction rolls back', () => {
  const messages=[]; let locked=false;
  const saved=saveBambooManualProgress(session,()=>({status:'rolled_back'}),()=>{locked=true;},message=>messages.push(message));
  assert.equal(saved,false); assert.equal(locked,false); assert.match(messages[0],/旧记录已恢复/);
});

test('manual bamboo save locks gameplay when transaction rollback cannot restore storage', () => {
  const messages=[]; let locked=false;
  const saved=saveBambooManualProgress(session,()=>({status:'rollback_failed'}),()=>{locked=true;return true;},message=>messages.push(message));
  assert.equal(saved,false); assert.equal(locked,true); assert.match(messages[0],/游戏操作已锁定/);
});

test('manual bamboo save never claims success for invalid or thrown transactions', () => {
  for (const persist of [()=>({status:'invalid_payload'}),()=>{throw new Error('storage blocked');}]) {
    const messages=[]; const saved=saveBambooManualProgress(session,persist,()=>{},message=>messages.push(message));
    assert.equal(saved,false); assert.match(messages[0],/未标记为已保存/);
  }
});

test('manual bamboo save contains a throwing lock callback and warns that lock application failed', () => {
  const messages=[];
  const saved=saveBambooManualProgress(
    session,
    () => ({status:'rollback_failed'}),
    () => {throw new Error('document unavailable');},
    message => messages.push(message)
  );
  assert.equal(saved,false);
  assert.equal(messages.length,1);
  assert.match(messages[0],/锁定操作未能安装/);
  assert.doesNotMatch(messages[0],/游戏操作已锁定/);
});

test('manual bamboo save warns when runtime lock explicitly rejects installation', () => {
  const messages=[];
  const saved=saveBambooManualProgress(
    session,
    () => ({status:'rollback_failed'}),
    () => false,
    message => messages.push(message)
  );
  assert.equal(saved,false);
  assert.equal(messages.length,1);
  assert.match(messages[0],/锁定操作未能安装/);
  assert.doesNotMatch(messages[0],/游戏操作已锁定/);
});

test('manual bamboo save preserves transaction outcome when the UI notifier throws', () => {
  const throwingNotifier = () => { throw new Error('detached UI'); };
  assert.equal(saveBambooManualProgress(session, () => ({status:'saved'}), () => true, throwingNotifier), true);
  assert.equal(saveBambooManualProgress(session, () => ({status:'rolled_back'}), () => true, throwingNotifier), false);
  assert.equal(saveBambooManualProgress(session, () => ({status:'rollback_failed'}), () => true, throwingNotifier), false);
  assert.equal(saveBambooManualProgress(session, () => ({status:'invalid_payload'}), () => true, throwingNotifier), false);
});

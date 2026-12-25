import {initialState,move,interact,questStatus,equipWeapon,attackDamage,attackName,DEMO_SWORD,discardPotion,sellPotion,usePotion,canRematch,startRematch,canDrinkPotion,canRestAtVillage,restAtVillage} from './engine.js';
import {ACTORS,WIDTH,HEIGHT,TILE,BLOCKS} from './demo-data.js';
import {dispatchCombatCommand} from './combat-command-dispatcher.js';
import {createMultiEnemyEncounterForState} from './multi-enemy-engine-gateway.js';
import {createMultiEnemyCombatSave,serializeMultiEnemyCombatSave,parseMultiEnemyCombatSave} from './multi-enemy-combat-save.js';
import {isApprovedMultiEnemyEncounter} from './multi-enemy-encounter-catalog.js';
import {saveMultiEnemySession,clearMultiEnemySession} from './multi-enemy-session-storage.js';
import {commandForKey} from './controls.js';
import {MAX_SAVE_FILE_BYTES} from './save-transfer.js';
import {encodeCheckpoint,decodeCheckpoint} from './browser-checkpoint.js';
import {encodeDemoProgressCheckpoint,decodeDemoProgressCheckpoint} from './demo-progress-checkpoint.js';
import {createDemoTechniqueProgression,learnDemoTechnique} from './demo-technique-progression.js';
import {applySavedEvent} from './event-save-adapter.js';
import {nextObjective,pathToObjective,stepTowardObjective} from './objectives.js';
import {pathToTile} from './tile-path.js';
import {enterBambooPass,moveBambooSession,talkBambooSession,leaveBambooPass,VILLAGE_GATE} from './region-travel.js';
import {drawBambooPass} from './bamboo-canvas.js';
import {bambooTileFromPointer} from './bamboo-pointer.js';
import {pathToBambooExit,pathToBambooTile} from './bamboo-exit-path.js';
import {BAMBOO_PASS} from './bamboo-pass.js';
import {routeToRegionNpc} from './region-npc-route.js';
import {saveBambooSession,clearBambooSession} from './bamboo-session-storage.js';
import {decodeBambooEntry} from './bamboo-entry-validation.js';
import {readStartupCheckpoint} from './startup-save-recovery.js';
import {decodeBambooSession,encodeBambooSession} from './bamboo-session-codec.js';
import {commitBambooRecoveryPair} from './bamboo-entry-session-transaction.js';
import {saveBambooManualProgress} from './bamboo-manual-save.js';
import {installBambooRecoveryRuntimeLock} from './bamboo-recovery-runtime-lock.js';
import {inspectLegacyRecoveryStorage, BAMBOO_ENTRY_STORAGE_KEY} from './legacy-recovery-storage-preflight.js';
import {resolveBrowserStorage} from './browser-storage.js';
import {collectLegacyVillagePickup} from './legacy-village-pickup-command.js';
import {commitVerifiedCheckpoint} from './legacy-village-pickup-persistence.js';
const browserStorage = resolveBrowserStorage();
// Inspect every legacy recovery key before invoking any loader or cleanup path.
const bambooEntryKey = BAMBOO_ENTRY_STORAGE_KEY;
const recoveryStorage=browserStorage;
const recoveryPlan=inspectLegacyRecoveryStorage(recoveryStorage);
// Optional original-demo region recovery; never changes the V2 save schema.
let bambooSession=recoveryPlan.status==='candidate' && recoveryPlan.candidates.bamboo
 ? recoveryPlan.candidates.bamboo.session : null;
let state=initialState();
// Volatile browser presentation state; enemy identities/stats are engine-approved.
let multiEnemyEncounter=null;
let multiEnemyTechniqueMode=false;
let eventHistory={};
// Original-demo technique progress is now part of the player's manual save flow.
let techniqueProgression=createDemoTechniqueProgression();
const multiEnemyStorage=()=>browserStorage;
function persistMultiEnemySession(){
 if(!multiEnemyEncounter)return clearMultiEnemySession(multiEnemyStorage());
 const checkpoint=encodeDemoProgressCheckpoint(state,eventHistory,techniqueProgression);
 const combatSave=createMultiEnemyCombatSave(state.player.hp,multiEnemyEncounter);
 const serialized=serializeMultiEnemyCombatSave(combatSave);
 return Boolean(checkpoint&&serialized&&saveMultiEnemySession(multiEnemyStorage(),checkpoint,serialized));
}
// Multi-enemy candidates reach the Canvas only after storage, checkpoint,
// combat roster, HP consistency, quest/dialog state and entry position all pass preflight.
if (recoveryPlan.status === 'candidate' && recoveryPlan.candidates.multiEnemy) {
 const validated = recoveryPlan.candidates.multiEnemy;
 state = validated.checkpoint.game;
 eventHistory = validated.checkpoint.eventHistory;
 techniqueProgression = validated.checkpoint.techniqueProgression;
 multiEnemyEncounter = validated.combatSave.encounter;
}
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d');
// A malformed or unreadable legacy recovery source must not fall through to a
// playable fresh game. Preserve the raw keys and lock all game input for this launch.
const recoveryStartupBlocked = recoveryPlan.status === 'blocked';
if (recoveryStartupBlocked) {
 const gate = document.createElement('section');
 gate.setAttribute('role', 'alert');
 gate.setAttribute('aria-live', 'assertive');
 gate.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-content:center;gap:12px;padding:24px;background:rgba(12,18,16,.96);color:#fff;text-align:center;font:16px/1.6 system-ui';
 const heading = document.createElement('h1');
 heading.textContent = '旧存档恢复已暂停';
 const detail = document.createElement('p');
 detail.textContent = `原因：${recoveryPlan.reason || '旧存档无法安全读取'}。原始存档未删除；为避免覆盖进度，本次启动不会进入新游戏。请先备份并修复浏览器存储中的旧存档，再重新载入页面。`;
 gate.append(heading, detail);
 document.body.appendChild(gate);
 const blockInput = event => {
  event.preventDefault();
  event.stopImmediatePropagation();
 };
 document.addEventListener('click', blockInput, true);
 document.addEventListener('keydown', blockInput, true);
}
const images={};
for(const id of ['hero','elder','merchant','herb','bandit']){
 const img=new Image();img.src=`./assets/${id}.svg`;img.onload=()=>paint();images[id]=img;
}
const keyName = 'jianghu-q-save-v1';
// Restore ordinary manual saves automatically on page startup. A malformed save
// is preserved and locks overwrite until the player imports a valid save or
// explicitly starts a new game.
const startupRecovery=readStartupCheckpoint(
 browserStorage,
 keyName,raw=>{
  const envelope=decodeDemoProgressCheckpoint(raw);
  if(envelope)return envelope;
  const legacy=decodeCheckpoint(raw);
  return legacy?{...legacy,techniqueProgression:createDemoTechniqueProgression()}:null;
 },MAX_SAVE_FILE_BYTES
);
let startupSaveBlocked=startupRecovery.status==='invalid'||startupRecovery.status==='oversize';
// A validated active multi-enemy session is a combat-specific checkpoint.
// Do not let the independent ordinary manual-save restore overwrite its matching
// player/event/technique checkpoint after the encounter has been restored above.
const hasRestoredMultiEnemySession = recoveryPlan.status === 'candidate' &&
 Boolean(recoveryPlan.candidates.multiEnemy);
if(startupRecovery.status==='restored' && !hasRestoredMultiEnemySession){
 state=startupRecovery.checkpoint.game;
 eventHistory=startupRecovery.checkpoint.eventHistory;
 techniqueProgression=startupRecovery.checkpoint.techniqueProgression;
}
// Private region entry snapshot: independent of the user's manually saved V2 checkpoint.
function clearBambooEntry(){try{browserStorage.removeItem(bambooEntryKey);return browserStorage.getItem(bambooEntryKey)===null;}catch{return false;}}
function persistBambooRecoveryPair(session){
 try{
  const entryRaw=encodeCheckpoint(state,eventHistory);
  const sessionRaw=encodeBambooSession(session);
  if(!entryRaw||new TextEncoder().encode(entryRaw).byteLength>MAX_SAVE_FILE_BYTES||
     !sessionRaw||new TextEncoder().encode(sessionRaw).byteLength>256){
   return Object.freeze({status:'invalid_payload'});
  }
  return commitBambooRecoveryPair(browserStorage,entryRaw,sessionRaw);
 }catch{return Object.freeze({status:'snapshot_unavailable'});}
}

// A restored bamboo session must retain its matching village gate checkpoint.
// Never trust arbitrary browserStorage state or bypass the normal save validator.
if(bambooSession){
 let validEntry=false;
 try{
  const checkpoint=recoveryPlan.candidates.bamboo?.entry || null;
  if(checkpoint){
   state=checkpoint.game;
   eventHistory=checkpoint.eventHistory;
   validEntry=true;
  }
 }catch{/* Invalid or unavailable storage must not activate an orphaned region. */}
 // A region session without its validated village entry would otherwise
 // render a playable scene with an unrelated default village checkpoint.
 if(!validEntry){
  // Invalid payloads are not permission to destroy the user's only recovery source.
  // Keep both raw keys untouched; block this region for the current launch.
  bambooSession=null;
 }
}
function toast(txt){const t=$('toast');t.textContent=txt;t.classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.add('hidden'),1800);}
if(recoveryPlan.status==='blocked' || recoveryPlan.status==='invalid') {
 toast(`旧存档恢复已安全暂停（${recoveryPlan.reason}）；原始数据未删除。`);
}
function update(next){state=next;paint();}
function save(){if(bambooSession){saveBambooManualProgress(bambooSession,persistBambooRecoveryPair,()=>installBambooRecoveryRuntimeLock(document),toast);return;}try{const raw=encodeDemoProgressCheckpoint(state,eventHistory,techniqueProgression);if(!raw || new TextEncoder().encode(raw).byteLength>MAX_SAVE_FILE_BYTES)throw new Error('invalid checkpoint');browserStorage.setItem(keyName,raw);if(browserStorage.getItem(keyName)!==raw)throw new Error('checkpoint write not verified');toast('进度已存入本机浏览器');}catch{toast('存档无效或浏览器存储不可用');}}
function load(){let raw;try{raw=browserStorage.getItem(keyName);}catch{toast('浏览器存储不可用');return;}
 // Apply the same UTF-8 byte cap as portable JSON imports before parsing local data.
 if(raw && new TextEncoder().encode(raw).byteLength>MAX_SAVE_FILE_BYTES){toast('本机存档超过 64 KB，已拒绝读取');return;}
 const envelope=raw&&decodeDemoProgressCheckpoint(raw);
 const legacy=raw&&!envelope&&decodeCheckpoint(raw);
 const checkpoint=envelope||legacy;
 if(!checkpoint){toast('没有有效的存档');return;}
 const parsed=checkpoint.game;
 // Loading a checkpoint must not silently destroy unsaved progress.
 const questLabel={unstarted:'未开始',active:'进行中',completed:'已完成'}[parsed.quest];
 const preview=`即将读取本机存档：任务${questLabel}，气血 ${parsed.player.hp}，银两 ${parsed.player.silver}。\n这会替换当前未保存的游戏进度，但不会删除或修改本机存档。确定继续？`;
 if(!window.confirm(preview)){toast('已取消读取，当前进度未变');return;}
 if(!clearBambooEntry()){toast('无法清除山径入口快照，未读取存档');return;}
 if(!clearBambooSession(browserStorage)){toast('无法清除山径记录，未读取存档');return;}
 if(!clearMultiEnemySession(multiEnemyStorage())){toast('无法清除群战记录，未读取存档');return;}multiEnemyEncounter=null;bambooSession=null;eventHistory=checkpoint.eventHistory;techniqueProgression=envelope?envelope.techniqueProgression:createDemoTechniqueProgression();startupSaveBlocked=false;update(parsed);toast('进度读取成功');}
// Reset both in-memory progress and this browser's saved checkpoint only after consent.
// If storage is blocked, keep the current run rather than leaving a stale save.
function newGame(){
 if(!window.confirm('确定重新开始原创试玩并清除本机存档？此操作无法撤销。'))return;
 // Do not reset the live game if the independent region checkpoint remains.
 if(!clearBambooSession(browserStorage)){toast('无法清除山径记录，未重新开始');return;}
 // Do not reset while a stale village entry can reactivate an inconsistent region recovery.
 if(!clearBambooEntry()){
  // Keep the live region recoverable if its checkpoint was removed first.
  const restored=!bambooSession || saveBambooSession(browserStorage,bambooSession);
  toast(restored?'无法清除山径入口快照，未重新开始':'山径入口清理失败且位置恢复失败；请勿刷新页面');
  return;
 }
 try{
  browserStorage.removeItem(keyName);
  if(browserStorage.getItem(keyName)!==null){toast('本机存档未能清除，未重新开始');return;}
 }catch{toast('无法清除本机存档，未重新开始');return;}
 if(!clearMultiEnemySession(multiEnemyStorage())){toast('无法清除群战记录，未重新开始');return;}multiEnemyEncounter=null;bambooSession=null;eventHistory={};startupSaveBlocked=false;update(initialState());toast('已重新开始原创试玩');
}
function doMove(dx,dy){
 if(startupSaveBlocked){toast('本机存档异常，已暂停移动与交互；请先导入有效存档或重新开始');return;}
 if(bambooSession){const next=moveBambooSession(bambooSession,dx,dy);if(next){if(!saveBambooSession(browserStorage,next)){toast('山径位置保存失败，移动已取消');return;}bambooSession=next;paint();}return;}
 update(move(state,dx,dy));
}
// Original-demo milestone only; this is not a recovered jin.swf story event.
// The replay marker is committed only after a real quest acceptance transition.
const DEMO_ACCEPT_MARKER={
 id:'demo_quest_accepted',
 condition:{path:['quest'],op:'eq',value:'active'},
 effects:[{path:['quest'],value:'active'}]
};
const DEMO_COMPLETION_MARKER={
 id:'demo_quest_completed',
 condition:{path:['quest'],op:'eq',value:'completed'},
 effects:[{path:['quest'],value:'completed'}]
};
function action(){
 if(startupSaveBlocked){toast('本机存档异常，已暂停任务与交互；请先导入有效存档或重新开始');return;}
 if(bambooSession){
  const returned=leaveBambooPass(bambooSession,state);
  if(returned){
   // Do not leave the region while its persisted checkpoint still exists.
   if(!clearBambooSession(browserStorage)){toast('无法清除山径记录，未离开山径');return;}
   // If the entry snapshot cannot be cleared, restore the region session
   // rather than silently returning to the village with stale recovery data.
   if(!clearBambooEntry()){
    const restored=saveBambooSession(browserStorage,bambooSession);
    if(!restored){
     installBambooRecoveryRuntimeLock(document);
     toast('入口快照清理与山径记录恢复均失败；游戏操作已锁定，请勿刷新或覆盖存档');
    }else{
     toast('入口快照清理失败，已恢复山径记录；仍留在山径');
    }
    return;
   }
   bambooSession=null;update(returned);
   toast('已返回青竹村');return;
  }
  const talk=talkBambooSession(bambooSession);
  toast(talk?.dialog||'山径中暂无可交互目标；到达东侧出口按 E 返回');return;
 }
 // Route nearby herb collection through the tested World Session bridge.
 // Commit the existing demo checkpoint before changing the authoritative Canvas state.
 if(!state.combat && !state.dialog && !state.flags.herbTaken &&
    Math.abs(state.player.x-ACTORS.herb.x)+Math.abs(state.player.y-ACTORS.herb.y)<=1){
  const pickup=collectLegacyVillagePickup({
   state,eventHistory,techniqueProgression,regionStates:{},
   bambooSession,multiEnemyEncounter
  });
  if(pickup.outcome==='collected'){
   // Preserve the existing E-to-dismiss dialogue rhythm after a successful pickup.
   pickup.state.dialog='采得清心草，药香清冽。';
   const raw=encodeDemoProgressCheckpoint(pickup.state,eventHistory,techniqueProgression);
   const committed=commitVerifiedCheckpoint(browserStorage,keyName,raw,MAX_SAVE_FILE_BYTES);
   if(committed.status==='saved'){
    update(pickup.state);
    toast('已采集清心草，背包与存档均已更新');
   }else if(committed.status==='rollback_failed'){
    installBambooRecoveryRuntimeLock(document);
    toast('采集存档回滚失败，游戏操作已锁定；请勿刷新或覆盖存档');
   }else{
    toast(committed.status==='rolled_back'?'采集存档失败，旧存档已恢复；未发放物品':'浏览器存储不可用，未发放物品');
   }
   return;
  }
  if(pickup.outcome==='already-collected'){
   toast('清心草已经采集过了');
   return;
  }
  // Never fall through to the legacy generic interact() path after the
  // dedicated pickup bridge rejects the command. This keeps every failure
  // mode fail-closed and prevents a second item-grant path.
  if(pickup.outcome!=='collected'){
   toast('当前状态不允许采集，未修改背包或存档');
   return;
  }
 }
 const entered=enterBambooPass(state);
 if(entered){
  const result=persistBambooRecoveryPair(entered);
  if(result.status!=='saved'){
   if(result.status==='rollback_failed'){
    installBambooRecoveryRuntimeLock(document);
    toast('竹径双键存档恢复失败；游戏操作已锁定，请勿刷新或覆盖存档');
   }else if(result.status==='rolled_back'){
    toast('竹径存档提交失败，旧存档已恢复；未进入山径');
   }else{
    toast('竹径存档预检或编码失败，未进入山径');
   }
   return;
  }
  bambooSession=entered;paint();toast('进入竹风山径（双键存档已验证）');return;
 }
 const previous=state;
 const next=interact(previous);
 if(previous.quest==='active' && next.quest==='completed'){
  const result=applySavedEvent(DEMO_COMPLETION_MARKER,next,eventHistory);
  if(result.applied){eventHistory=result.eventHistory;update(result.game);return;}
 }
 if(previous.quest==='unstarted' && next.quest==='active'){
  const result=applySavedEvent(DEMO_ACCEPT_MARKER,next,eventHistory);
  if(result.applied){eventHistory=result.eventHistory;update(result.game);return;}
 }
 update(next);
}
// Original-demo combat milestone only; never infer a jin.swf event from this marker.
const DEMO_FIRST_VICTORY_MARKER={
 id:'demo_first_bandit_victory',
 condition:{path:['flags','banditBeaten'],op:'eq',value:true},
 effects:[{path:['flags','banditBeaten'],value:true}]
};
function learnTechnique(){
 if(bambooSession||state.combat||state.dialog||state.quest==='unstarted'||
    Math.abs(state.player.x-ACTORS.elder.x)+Math.abs(state.player.y-ACTORS.elder.y)>1){
  toast('请先接取试炼，并在竹隐老人身边、非战斗状态下学习');return;
 }
 if(techniqueProgression.learned.includes('bamboo_thrust')){toast('已掌握竹影点穴');return;}
 if(state.player.silver<5){toast('学习需要 5 两银子');return;}
 const learned=learnDemoTechnique(techniqueProgression,'bamboo_thrust');
 if(!learned){toast('当前无法学习该招式');return;}
 techniqueProgression=learned;
 const next=structuredClone(state);next.player.silver-=5;next.journal.unshift('向竹隐老人学习原创演示招式「竹影点穴」，花费 5 两银子。');next.journal=next.journal.slice(0,6);
 update(next);toast('已学会竹影点穴；可在试炼战斗中施展');
}
function commitCombatResult(result){
 if(startupSaveBlocked){toast('本机存档异常，已暂停战斗结算；请先导入有效存档或重新开始');return;}
 if(!result){toast('当前战斗状态不允许此操作');return;}
 techniqueProgression=result.progression;
 const previous=state;const next=result.state;
 if(previous.combat&&!previous.flags.banditBeaten&&next.flags.banditBeaten&&!next.combat){
  const event=applySavedEvent(DEMO_FIRST_VICTORY_MARKER,next,eventHistory);
  if(event.applied){eventHistory=event.eventHistory;update(event.game);return;}
 }
 update(next);
}
function startMultiEnemyTrial(){
 if(bambooSession||multiEnemyEncounter||state.combat||state.dialog){toast('当前状态不能进入群战试炼');return;}
 const encounter=createMultiEnemyEncounterForState(state);
 if(!encounter){toast('请先接取竹影试炼，并靠近试炼入口');return;}
 multiEnemyTechniqueMode=false;multiEnemyEncounter=encounter;if(!persistMultiEnemySession()){multiEnemyEncounter=null;toast('群战存档写入失败，未进入试炼');return;}paint();toast('群战试炼开始：点击画面中的敌人选择目标');
}
function multiEnemyTechnique(targetId){
 if(!multiEnemyEncounter)return;
 const result=dispatchCombatCommand(state,{type:'multi-enemy-technique',encounter:multiEnemyEncounter,targetId,techniqueId:'bamboo_thrust'},techniqueProgression);
 if(!result){toast('请先学会竹影点穴，并选择存活目标且确保内力充足');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter,previousProgression=techniqueProgression;
 state=result.state;multiEnemyEncounter=result.outcome==='victory'||result.outcome==='defeat'?null:result.encounter;
 techniqueProgression=result.progression;
 if(!persistMultiEnemySession()){
  state=previousState;multiEnemyEncounter=previousEncounter;techniqueProgression=previousProgression;
  toast('武功状态未能安全保存，本次施展已取消');return;
 }
 multiEnemyTechniqueMode=false;paint();
if(startupRecovery.status==='restored')toast('已自动恢复上次本机进度');
else if(startupSaveBlocked)toast('发现损坏的本机存档；已保护原数据，请导入有效存档或明确重新开始');
 if(result.outcome==='victory')toast('竹影点穴制胜！试炼胜利');
 else if(result.outcome==='defeat')toast('招式已施展，但试炼失败并返回村口');
 else toast(`竹影点穴命中 ${targetId}，造成 ${result.damageDealt} 点伤害，消耗 ${result.mpCost} 内力`);
}
function multiEnemyAreaTechnique(policy){
 if(!multiEnemyEncounter)return;
 if(!techniqueProgression.learned.includes('bamboo_thrust')){toast('请先学会竹影点穴');return;}
 const result=dispatchCombatCommand(state,{type:'multi-enemy-area-technique',encounter:multiEnemyEncounter,policy,techniqueId:'bamboo_thrust'},techniqueProgression);
 if(!result){toast('范围招式无法施展：请检查内力、目标或当前战斗状态');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter,previousProgression=techniqueProgression;
 state=result.state;
 multiEnemyEncounter=result.outcome==='victory'||result.outcome==='defeat'?null:result.encounter;
 techniqueProgression=result.progression;
 if(!persistMultiEnemySession()){
  state=previousState;multiEnemyEncounter=previousEncounter;techniqueProgression=previousProgression;
  toast('范围武功状态未能安全保存，本次施展已取消');return;
 }
 multiEnemyTechniqueMode=false;paint();
 const hitSummary=(result.hits||[]).map(hit=>`${hit.targetId} -${hit.damage}`).join('、');
 if(result.outcome==='victory')toast(`范围武功命中 ${result.hits.length} 个目标，试炼胜利！`);
 else if(result.outcome==='defeat')toast(`范围武功命中：${hitSummary}；试炼失败并返回村口`);
 else toast(`范围武功命中：${hitSummary}；消耗 ${result.mpCost} 内力，受到反击 ${result.damageTaken} 点`);
}
function toggleMultiEnemyTechniqueMode(){
 if(!multiEnemyEncounter){toast('当前没有群战遭遇');return;}
 if(!techniqueProgression.learned.includes('bamboo_thrust')){toast('请先向竹隐老人学习竹影点穴');return;}
 multiEnemyTechniqueMode=!multiEnemyTechniqueMode;paint();
 toast(multiEnemyTechniqueMode?'武功模式已开启：点击一名存活敌人施展竹影点穴':'已退出武功模式');
}
function multiEnemyAttack(targetId){
 if(!multiEnemyEncounter)return;
 const result=dispatchCombatCommand(state,{type:'multi-enemy-attack',encounter:multiEnemyEncounter,targetId},techniqueProgression);
 if(!result){toast('目标无效或当前状态不允许攻击');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter;
 state=result.state;multiEnemyEncounter=result.outcome==='victory'||result.outcome==='defeat'?null:result.encounter;
 const saved=persistMultiEnemySession();
 if(!saved){state=previousState;multiEnemyEncounter=previousEncounter;toast('群战状态未能安全保存，本次攻击已取消');return;}
 paint();
 if(result.outcome==='victory')toast('试炼胜利！');else if(result.outcome==='defeat')toast('试炼失败，已返回村口');else toast(`攻击命中；受到反击 ${result.damageTaken} 点`);
}
function multiEnemyGuard(){
 if(!multiEnemyEncounter)return;
 const result=dispatchCombatCommand(state,{type:'multi-enemy-guard',encounter:multiEnemyEncounter},techniqueProgression);
 if(!result){toast('当前状态不能防御');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter;
 state=result.state;multiEnemyEncounter=result.outcome==='defeat'?null:result.encounter;
 if(!persistMultiEnemySession()){
  state=previousState;multiEnemyEncounter=previousEncounter;
  toast('防御状态未能安全保存，本次防御已取消');return;
 }
 paint();
 if(result.outcome==='defeat')toast('防御后仍被击败，已返回村口');
 else toast(`防御成功；本轮受到 ${result.damageTaken} 点伤害`);
}
function multiEnemyFlee(){
 if(!multiEnemyEncounter)return;
 const result=dispatchCombatCommand(state,{type:'multi-enemy-flee',encounter:multiEnemyEncounter},techniqueProgression);
 if(!result){toast('当前状态不能撤离群战');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter;
 state=result.state;multiEnemyEncounter=null;
 if(!persistMultiEnemySession()){
  state=previousState;multiEnemyEncounter=previousEncounter;
  toast('群战记录无法安全清除，撤离已取消');return;
 }
 paint();toast('已撤离群战，未受到敌方反击');
}
function multiEnemyDrink(){
 if(!multiEnemyEncounter)return;
 const result=dispatchCombatCommand(state,{type:'multi-enemy-drink',encounter:multiEnemyEncounter},techniqueProgression);
 if(!result){toast('没有可用回春散，或当前状态不能服药');return;}
 const previousState=state,previousEncounter=multiEnemyEncounter;
 state=result.state;multiEnemyEncounter=result.outcome==='defeat'?null:result.encounter;
 if(!persistMultiEnemySession()){
  state=previousState;multiEnemyEncounter=previousEncounter;
  toast('服药状态未能安全保存，本次服药已取消');return;
 }
 paint();
 if(result.outcome==='defeat')toast(`服药恢复 ${result.healed} 点，仍被击败并返回村口`);
 else toast(`服用回春散恢复 ${result.healed} 点；受到反击 ${result.damageTaken} 点`);
}
function techniqueAction(){
 if(bambooSession)return;
 if(startupSaveBlocked){toast('本机存档异常，已暂停战斗操作；请先导入有效存档或重新开始');return;}
 commitCombatResult(dispatchCombatCommand(state,{type:'technique',techniqueId:'bamboo_thrust'},techniqueProgression));
}
function combatAction(command){
 if(bambooSession)return;
 if(startupSaveBlocked){toast('本机存档异常，已暂停战斗操作；请先导入有效存档或重新开始');return;}
 commitCombatResult(dispatchCombatCommand(state,{type:'action',action:command},techniqueProgression));
}
// Mouse and touch taps move only one legal tile; they never auto-trigger dialogue or combat.
canvas.addEventListener('click', event => {
 if(state.dialog || state.combat)return;
 if(multiEnemyEncounter){
  const rect=canvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;
  const x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height;
  const targets=[{id:'raider_a',x:625,y:118},{id:'scout',x:835,y:118},{id:'archer',x:730,y:118}];
  const target=targets.find(t=>Math.hypot(x-t.x,y-t.y)<=43);
  if(target){if(multiEnemyTechniqueMode)multiEnemyTechnique(target.id);else multiEnemyAttack(target.id);}else toast('请点击右侧敌人进行目标选择');return;
 }
 if(bambooSession){
  const rect=canvas.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0)return;
  // Click-to-route takes exactly one legal step; never auto-interacts or bypasses persistence.
  const tile=bambooTileFromPointer(event.clientX,event.clientY,rect,canvas.width,canvas.height);
  if(!tile)return;
  // Tapping the keeper walks one legal step toward an adjacent tile.
  // Dialogue still requires E; no automatic interaction or save bypass.
  const npc=BAMBOO_PASS.npc;
  const isNpc=tile.x===npc.x&&tile.y===npc.y;
  const route=isNpc
    ?routeToRegionNpc(BAMBOO_PASS,bambooSession.position)
    :pathToBambooTile(bambooSession,tile.x,tile.y);
  if(!route?.length){if(isNpc&&route?.length===0)toast('已靠近守径人，按 E 交谈');return;}
  const first=route[0];
  const dx=first.x-bambooSession.position.x,dy=first.y-bambooSession.position.y;
  if(Math.abs(dx)+Math.abs(dy)===1){
   doMove(dx,dy);
   // Only show the dialogue hint after the persisted move actually succeeded.
   if(isNpc && bambooSession && routeToRegionNpc(BAMBOO_PASS,bambooSession.position)?.length===0)
    toast('已靠近守径人，按 E 交谈');
  }
  return;
 }
 const rect=canvas.getBoundingClientRect();
 if(rect.width<=0 || rect.height<=0)return;
 const tx=Math.floor((event.clientX-rect.left)*WIDTH/rect.width);
 const ty=Math.floor((event.clientY-rect.top)*HEIGHT/rect.height);
 const route=pathToTile(state,tx,ty);
 if(!route?.length)return;
 const first=route[0];
 update(move(state,first.x-state.player.x,first.y-state.player.y));
});
document.addEventListener('keydown',e=>{
 const command=commandForKey(e,!!state.combat,!!state.dialog);
 if(!command)return;
 // The independent region must not mutate the village state through shortcuts.
 if(bambooSession && !['move','interact','dismiss-dialog','route-step','npc-step'].includes(command.kind))return;
 e.preventDefault();
 if(command.kind==='move')doMove(command.dx,command.dy);
 else if(command.kind==='interact')action();
 else if(command.kind==='dismiss-dialog')action();
 else if(command.kind==='potion')update(usePotion(state));
 else if(command.kind==='rest')update(restAtVillage(state));
 else if(command.kind==='route-step')stepRoute();
 else if(command.kind==='npc-step' && bambooSession)stepTowardKeeper();
 else if(command.kind==='combat' && (command.action!=='drink' || canDrinkPotion(state))) combatAction(command.action);
 else if(command.kind==='inventory')toast(`背包：${state.inventory.join('、')||'空空如也'}`);
 else if(command.kind==='quest')toast(questStatus(state).progress);
});
function exportSave() {
 if(bambooSession){toast('请先返回青竹村再导出；山径探索暂不支持存档');return;}
 try {
  const raw=encodeDemoProgressCheckpoint(state,eventHistory,techniqueProgression);
  if(!raw || new TextEncoder().encode(raw).byteLength>MAX_SAVE_FILE_BYTES)throw new Error('invalid checkpoint');
  const blob = new Blob([raw], {type:'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  let link;
  try {
   link = document.createElement('a');
   link.href = url; link.download = 'zhuying-jianghu-save-v3.json';
   document.body.appendChild(link); link.click();
  } finally {
   try { link?.remove(); }
   finally {
    // A failed DOM cleanup must not prevent releasing the Blob URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
   }
  }
  toast('已导出原创试玩存档 JSON');
 } catch { toast('存档导出失败'); }
}
$('interact').onclick=action;$('save').onclick=save;$('load').onclick=load;
$('new-game').onclick=newGame;
$('export-save').onclick=exportSave;
$('import-save').onclick=()=>$('import-save-file').click();
$('import-save-file').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';
 if(!file)return;
 if(file.size>MAX_SAVE_FILE_BYTES){toast('存档文件超过 64 KB');return;}
 try {
  const text=await file.text();
  const envelope=decodeDemoProgressCheckpoint(text);
  const legacy=!envelope&&decodeCheckpoint(text);
  const checkpoint=envelope||legacy;
  if(!checkpoint){toast('存档文件无效或版本不兼容');return;}
  const imported=checkpoint.game;
  const questLabel={unstarted:'未开始',active:'进行中',completed:'已完成'}[imported.quest];
  const preview=`即将导入存档：任务${questLabel}，气血 ${imported.player.hp}，银两 ${imported.player.silver}。\n这会替换当前未保存的游戏进度，但不会自动覆盖本机存档。确定继续？`;
  if(!window.confirm(preview)){toast('已取消导入，当前进度未变');return;}
  if(!clearBambooEntry()){toast('无法清除山径入口快照，未导入存档');return;}
  if(!clearBambooSession(browserStorage)){toast('无法清除山径记录，未导入存档');return;}
  bambooSession=null;eventHistory=checkpoint.eventHistory;techniqueProgression=envelope?envelope.techniqueProgression:createDemoTechniqueProgression();update(imported);
  toast('已导入当前游戏，请点击保存进度以持久化');
 } catch { toast('读取存档文件失败'); }
};
function stepTowardKeeper(){
 if(!bambooSession)return;
 const route=routeToRegionNpc(BAMBOO_PASS,bambooSession.position);
 if(route===null){toast('守径人当前不可达');return;}
 if(route.length===0){toast('已靠近守径人，按 E 交谈');return;}
 const next=route[0];
 doMove(next.x-bambooSession.position.x,next.y-bambooSession.position.y);
}
function stepRoute(){
 if(!bambooSession){update(stepTowardObjective(state));return;}
 const route=pathToBambooExit(bambooSession);
 if(!route?.length){toast(route?'已到达山径出口，按 E 返回':'当前无法找到出口路线');return;}
 const first=route[0];
 doMove(first.x-bambooSession.position.x,first.y-bambooSession.position.y);
}
$('step-route').onclick=stepRoute;
$('step-npc').onclick=stepTowardKeeper;
$('rematch').onclick=()=>{if(!bambooSession)update(startRematch(state));};
$('learn-technique').onclick=learnTechnique;
$('technique').onclick=techniqueAction;
$('rest-village').onclick=()=>{if(!bambooSession)update(restAtVillage(state));};
$('equip-weapon').onclick=()=>{if(!bambooSession)update(equipWeapon(state));};
$('discard-potion').onclick=()=>{if(!bambooSession)update(discardPotion(state));};
$('sell-potion').onclick=()=>{if(!bambooSession)update(sellPotion(state));};
$('use-potion').onclick=()=>{if(!bambooSession)update(usePotion(state));};
for(const a of ['attack','guard','drink','flee'])$(a).onclick=()=>combatAction(a);
$('multi-enemy-guard').onclick=multiEnemyGuard;
$('multi-enemy-drink').onclick=multiEnemyDrink;
$('multi-enemy-flee').onclick=multiEnemyFlee;
$('multi-enemy-technique').onclick=toggleMultiEnemyTechniqueMode;
$('multi-enemy-area-all').onclick=()=>multiEnemyAreaTechnique('all-living');
$('multi-enemy-area-frontline').onclick=()=>multiEnemyAreaTechnique('frontline');
$('start-multi-enemy').onclick=startMultiEnemyTrial;
for(const b of document.querySelectorAll('[data-direction]')) b.onclick=()=>{const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[b.dataset.direction];doMove(...d);};
function poly(points,fill){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function tile(x,y){
 const X=x*TILE,Y=y*TILE,v=(x*17+y*31)%7;
 ctx.fillStyle=v<3?'#88ab84':v<5?'#8eae86':'#94b28b';ctx.fillRect(X,Y,TILE,TILE);
 if((x+y*3)%6===0){ctx.fillStyle='#6b9771';ctx.beginPath();ctx.ellipse(X+8,Y+19,2,7,.5,0,Math.PI*2);ctx.fill();}
 if((x*7+y*11)%9===0){ctx.fillStyle='#d7d09d';ctx.fillRect(X+26,Y+29,3,2);}
}
function roof(x,y,w,h){const X=x*TILE,Y=y*TILE,W=w*TILE,H=h*TILE;
 ctx.fillStyle='#ccbb91';ctx.fillRect(X+4,Y+H-4,W-8,10);
 ctx.fillStyle='#e8d3a4';ctx.fillRect(X+12,Y+30,W-24,H-31);
 poly([[X-9,Y+34],[X+W/2,Y-11],[X+W+9,Y+34]],'#425e58');
 poly([[X+2,Y+30],[X+W/2,Y],[X+W-2,Y+30]],'#587269');
 ctx.strokeStyle='#f0db9b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(X+2,Y+34);ctx.lineTo(X+W-2,Y+34);ctx.stroke();
 ctx.fillStyle='#5d7160';ctx.fillRect(X+W/2-11,Y+H-25,22,25);
}
function drawTree(x,y,scale=1){const X=x*TILE,Y=y*TILE;
 ctx.fillStyle='#536147';ctx.fillRect(X+13*scale,Y+15*scale,8*scale,19*scale);
 for(const [ox,oy,r] of [[16,12,15],[4,17,11],[27,18,11]]){ctx.beginPath();ctx.fillStyle=(ox===4?'#497c61':'#47795c');ctx.arc(X+ox*scale,Y+oy*scale,r*scale,0,Math.PI*2);ctx.fill();}
 ctx.beginPath();ctx.fillStyle='#7fae78';ctx.arc(X+11*scale,Y+9*scale,9*scale,0,Math.PI*2);ctx.fill();
}
function actor(id,x,y,size=55){const im=images[id],X=x*TILE+TILE/2,Y=y*TILE+TILE/2;
 ctx.fillStyle='#274b4160';ctx.beginPath();ctx.ellipse(X,Y+16,18,5,0,0,Math.PI*2);ctx.fill();
 if(im?.complete&&im.naturalWidth)ctx.drawImage(im,X-size/2,Y-size*.8,size,size);
 else {ctx.fillStyle='#ffedc1';ctx.beginPath();ctx.arc(X,Y-9,13,0,Math.PI*2);ctx.fill();}
}
function paint(){
 // Keep the entry control in sync with the authoritative in-memory encounter.
 // A restored active session must not offer a second entry action.
 $('start-multi-enemy').disabled=Boolean(bambooSession||multiEnemyEncounter||state.combat||state.dialog);
 $('multi-enemy-guard').disabled=!multiEnemyEncounter||Boolean(bambooSession);
 $('multi-enemy-drink').disabled=!multiEnemyEncounter||Boolean(bambooSession)||!state.inventory.includes('回春散')||state.player.hp>=state.player.maxHp;
 $('multi-enemy-flee').disabled=!multiEnemyEncounter||Boolean(bambooSession);
 $('multi-enemy-technique').disabled=!multiEnemyEncounter||Boolean(bambooSession)||!techniqueProgression.learned.includes('bamboo_thrust')||state.player.mp<8;
 $('multi-enemy-technique').textContent=multiEnemyTechniqueMode?'取消武功模式（点敌人施展）':'群战武功：竹影点穴';
 $('multi-enemy-area-all').disabled=!multiEnemyEncounter||Boolean(bambooSession)||!techniqueProgression.learned.includes('bamboo_thrust')||state.player.mp<8;
 $('multi-enemy-area-frontline').disabled=$('multi-enemy-area-all').disabled;
 if(bambooSession){
  drawBambooPass(ctx,bambooSession,canvas.width,canvas.height);
  $('dialog').classList.add('hidden');$('combat').classList.add('hidden');
  // Village controls otherwise retain stale enabled state while this scene is shown.
  for(const id of ['rematch','rest-village','equip-weapon','discard-potion','sell-potion','use-potion','attack','guard','drink','flee'])$(id).disabled=true;
  const exitRoute=pathToBambooExit(bambooSession);
  $('step-route').disabled=!exitRoute?.length;
  $('step-route').textContent=exitRoute===null ? '出口路线不可达' : exitRoute.length ? `向山径出口走一步（剩余 ${exitRoute.length} 步）` : '已到山径出口（按 E 返回）';
  // Manual save is supported in the bamboo region through the verified two-key transaction.
  // Portable export remains disabled because the region recovery pair is a separate checkpoint.
  $('save').disabled=false;$('export-save').disabled=true;
  const npcRoute=routeToRegionNpc(BAMBOO_PASS,bambooSession.position);
  $('step-npc').disabled=!npcRoute?.length;
  $('step-npc').textContent=npcRoute===null?'守径人不可达':npcRoute.length===0?'已靠近守径人（按 E 交谈）':`靠近守径人一步（剩余 ${npcRoute.length} 步 · N）`;
  const npcHint=npcRoute===null?'守径人当前不可达':npcRoute.length===0?'已靠近守径人，按 E 交谈':`距守径人交谈位置 ${npcRoute.length} 步（按 N 或点击守径人逐步靠近）`;
  const exitHint=exitRoute===null?'出口路线暂不可达':exitRoute.length===0?'已到达出口，按 E 返回青竹村':`距离东侧出口 ${exitRoute.length} 步`;
  $('quest-title').textContent='竹风山径 · 探索';
  document.querySelector('.scene-heading').setAttribute('aria-label','当前地图：竹风山径');
  document.querySelector('.scene-heading').firstElementChild.querySelector('.scene-name').textContent='竹风山径';
  $('quest-progress').textContent=npcRoute===null?'守径人路线不可达':npcRoute.length===0?'守径人：可交谈（按 E）':`守径人：还需 ${npcRoute.length} 步`;
  const exitAction=exitRoute===null?'请改用方向键探索可通行道路':exitRoute.length===0?'按 E 返回青竹村':'可点击出口寻路按钮逐步前进';
  $('quest-desc').textContent=`竹风山径：${npcHint}；${exitHint}。${exitAction}。区域位置独立保存于本机；不写入 V2 存档。`;
  return;
 }
 document.querySelector('.scene-heading').setAttribute('aria-label','当前地图：青竹村');
 document.querySelector('.scene-heading').firstElementChild.querySelector('.scene-name').textContent='青竹村';
 $('save').disabled=false;$('export-save').disabled=false;
 // The keeper only exists in the bamboo region; disable its touch shortcut in the village.
 $('step-npc').disabled=true;
 $('step-npc').textContent='靠近守径人（仅竹风山径可用）';
 $('step-route').textContent='沿任务路标走一步';
 for(const id of ['attack','guard','flee'])$(id).disabled=false;
 ctx.clearRect(0,0,900,540);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)tile(x,y);
 // Hand-authored scene geography; original visual geometry, not Flash-exported tiles.
 for(let x=0;x<WIDTH;x++)for(let y=0;y<HEIGHT;y++) if((x+y*2)%5===0){ctx.fillStyle='#a1b991';ctx.fillRect(x*TILE+3,y*TILE+3,2,3);}
 // stone path crossing the village
 for(let x=0;x<WIDTH;x++)for(let y=0;y<HEIGHT;y++)if((y>=6&&y<=8)||(x>=9&&x<=11)){ctx.fillStyle=(x*13+y*3)%3===0?'#d6c3a2':'#d9c6aa';ctx.fillRect(x*TILE,y*TILE,TILE,TILE);ctx.strokeStyle='#c4b18e';ctx.strokeRect(x*TILE,y*TILE,TILE,TILE);}
 roof(2,2,3,2);roof(13,2,3,2);roof(21,10,3,2);
 for(const [x,y] of [[0,1],[1,5],[4,0],[8,2],[19,1],[22,3],[24,6],[18,12],[6,13],[0,10]])drawTree(x,y);
 ctx.fillStyle='#486b5c';ctx.fillRect(11*TILE,0,3,12);ctx.fillStyle='#bfd3a0';ctx.fillRect(11*TILE+3,0,3,12);
 for(const [id,obj] of Object.entries(ACTORS)){
  if(id==='herb'&&state.flags.herbTaken||id==='bandit'&&state.flags.banditBeaten)continue;
  actor(id,obj.x,obj.y,id==='herb'?37:56);
  if(id==='elder'||id==='merchant'){ctx.font='bold 13px system-ui';ctx.fillStyle='#19392e';ctx.textAlign='center';ctx.fillText(obj.name,obj.x*TILE+18,obj.y*TILE-22);}
  if(id==='herb') {ctx.font='20px serif';ctx.fillStyle='#f3e1a8';ctx.fillText('✧',obj.x*TILE+12,obj.y*TILE-18);}
 }
 // Original demo-only objective indicator; not a reconstructed SWF quest marker.
 const objective=nextObjective(state);
 const route=pathToObjective(state);
 if(objective){
  const cx=(objective.x+.5)*TILE,cy=(objective.y+.5)*TILE;
  ctx.beginPath();ctx.strokeStyle='#ffe2a0';ctx.lineWidth=3;
  ctx.arc(cx,cy,25,0,Math.PI*2);ctx.stroke();
 }
 // Walkable shortest-path markers stop next to the target, never on the actor.
 if(route?.length){
  for(const [i,step] of route.entries()){
   const x=(step.x+.5)*TILE,y=(step.y+.5)*TILE;
   ctx.beginPath();ctx.fillStyle=i===route.length-1?'#f6d88a':'#f4e8b7';
   ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
  }
 }
 actor('hero',state.player.x,state.player.y,59);
 if(multiEnemyEncounter){
  ctx.fillStyle='#fff8e8';ctx.fillRect(590,35,285,170);ctx.strokeStyle='#9c7443';ctx.lineWidth=3;ctx.strokeRect(590,35,285,170);
  ctx.fillStyle='#4b3928';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('竹林群战 · 点击敌人',732,58);
  const targets=[{id:'raider_a',x:625,y:118,name:'竹甲试炼者'},{id:'scout',x:835,y:118,name:'山道斥候'},{id:'archer',x:730,y:118,name:'林间弓手'}];
  for(const t of targets){const enemy=multiEnemyEncounter.enemies.find(e=>e.id===t.id);if(!enemy)continue;
   ctx.fillStyle='#d9a66b';ctx.beginPath();ctx.arc(t.x,t.y,25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2f493d';ctx.beginPath();ctx.arc(t.x,t.y-9,14,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.fillRect(t.x-30,t.y+29,60,7);ctx.fillStyle='#b84d3d';ctx.fillRect(t.x-30,t.y+29,60*enemy.hp/enemy.maxHp,7);
   ctx.fillStyle='#3a3025';ctx.font='12px system-ui';ctx.fillText(t.name,t.x,t.y+52);ctx.fillText(`${enemy.hp}/${enemy.maxHp}`,t.x,t.y+66);
  }
 }
 ctx.textAlign='left';ctx.fillStyle='#17362b';ctx.font='bold 14px system-ui';ctx.fillText('青 竹 村',18,27);
 const d=$('dialog');d.textContent=state.dialog?state.dialog+'　[按 E 或 Esc 关闭]':'';d.classList.toggle('hidden',!state.dialog);
 const c=$('combat');c.classList.toggle('hidden',!state.combat);
 if(state.combat)$('combat-info').textContent=`试炼者气血 ${state.combat.enemyHp}/${state.combat.enemyMaxHp}　｜　少侠气血 ${state.player.hp}/100`;
 $('attack-num').textContent=attackDamage(state);
 // The attack control must show the actual demo action and damage for current equipment.
 $('attack').textContent=`${attackName(state)}（1） · ${attackDamage(state)} 伤害`;
 // Combat consumable availability and the 3 shortcut share one rule.
 const combatPotion=$('drink');
 const learnButton=$('learn-technique');
 const canLearn=!bambooSession&&!state.combat&&!state.dialog&&state.quest!=='unstarted'&&Math.abs(state.player.x-ACTORS.elder.x)+Math.abs(state.player.y-ACTORS.elder.y)<=1&&!techniqueProgression.learned.includes('bamboo_thrust')&&state.player.silver>=5;
 learnButton.disabled=!canLearn;
 learnButton.textContent=techniqueProgression.learned.includes('bamboo_thrust')?'已学会：竹影点穴':'向竹隐老人学习竹影点穴（5 两）';
 const techniqueButton=$('technique');
 techniqueButton.disabled=!state.combat||!techniqueProgression.learned.includes('bamboo_thrust')||state.player.mp<8;
 techniqueButton.textContent=techniqueProgression.learned.includes('bamboo_thrust')?'竹影点穴（8 内力）':'竹影点穴（未学习）';
 const combatPotionCount=state.inventory.filter(item=>item==='回春散').length;
 combatPotion.disabled=!canDrinkPotion(state);
 combatPotion.textContent=`服药（3） · ${combatPotionCount} 包`;
 $('sell-potion').disabled=!!state.combat||!!state.dialog||!state.inventory.includes('回春散')||state.player.silver>999999998||Math.abs(state.player.x-ACTORS.merchant.x)+Math.abs(state.player.y-ACTORS.merchant.y)>1;
 $('discard-potion').disabled=!state.inventory.includes('回春散')||!!state.combat||!!state.dialog;
 $('use-potion').disabled=!state.inventory.includes('回春散')||state.player.hp>=state.player.maxHp||!!state.combat||!!state.dialog;
 const equip=$('equip-weapon');equip.disabled=!state.inventory.includes(DEMO_SWORD)||!!state.combat||!!state.dialog;
 equip.textContent=state.equipment.weapon===DEMO_SWORD?'卸下竹纹短剑':'装备竹纹短剑（攻击 +4）';
 $('hp-num').textContent=`${state.player.hp} / ${state.player.maxHp}`;$('hp-bar').style.width=(state.player.hp/state.player.maxHp*100)+'%';$('mp-num').textContent=`${state.player.mp} / ${state.player.maxMp}`;$('mp-bar').style.width=(state.player.mp/state.player.maxMp*100)+'%';$('silver').textContent=state.player.silver;
 const q=questStatus(state);
 $('step-route').disabled=!!state.dialog||!!state.combat||!route?.length;
 $('rematch').disabled=!canRematch(state);
 const restButton=$('rest-village');
 const restAllowed=canRestAtVillage(state);
 restButton.disabled=!restAllowed;
 restButton.textContent=restAllowed
  ? `竹下调息（R · 恢复 ${Math.min(20,state.player.maxHp-state.player.hp)} 气血）`
  : '竹下调息（R · 至多恢复 20 气血）';
 const routeHint=!objective?'':route===null?'（路径暂不可达）':route.length===0
  ?(state.quest==='completed'?(state.dialog?'（先关闭对话，再点击「竹影再试」）':'（已靠近，点击「竹影再试」）'):'（已靠近，按 E 交互）')
  :`（沿金色路标 ${route.length} 步）`;
 $('quest-title').textContent=q.title;$('quest-desc').textContent=q.description+(objective?`　下一步：${objective.label}${routeHint}`:'');$('quest-progress').textContent=q.progress;
 const inv=$('inventory');inv.replaceChildren();for(const item of state.inventory){const b=document.createElement('span');b.className='item';b.textContent=item;inv.appendChild(b);}if(!state.inventory.length){const n=document.createElement('span');n.className='empty';n.textContent='暂无物品';inv.appendChild(n);}
 const j=$('journal');j.replaceChildren();for(const note of state.journal){const p=document.createElement('p');p.textContent=note;j.appendChild(p);}
}
paint();

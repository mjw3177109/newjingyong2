// Safe command bridge from legacy Canvas state to a shadow World Session.
// It never writes Storage, mutates input state, or changes Canvas authority.
import {parseSave,SAVE_VERSION} from './engine.js';
import {createDemoVillageRegion} from './demo-village-region.js';
import {createRegionWorld} from './region-world.js';
import {projectLegacyVillageState} from './legacy-village-shadow-projection.js';
import {collectWorldPickup} from './region-world-interactions.js';

const world=createRegionWorld([createDemoVillageRegion()],[]);

function hasValidLegacyCheckpoint(state){
 // Validate the canonical game-save fields with the engine's single source of
 // truth. Non-save extension properties remain outside this projection and
 // continue to be preserved by the bridge's clone step.
 if(!state||typeof state!=='object'||state.version!==SAVE_VERSION)return false;
 const checkpoint={
  version:state.version,player:state.player,quest:state.quest,
  inventory:state.inventory,flags:state.flags,equipment:state.equipment,
  combat:state.combat,dialog:state.dialog,journal:state.journal
 };
 try{return parseSave(JSON.stringify(checkpoint))!==null;}catch{return false;}
}

// Rebuild a read-only shadow session from the persisted legacy checkpoint.
// The legacy save remains authoritative; a present sidecar must agree with it.
export function restoreLegacyVillageSession(input){
 const {
  state,eventHistory={},techniqueProgression,regionStates={},
  bambooSession=null,multiEnemyEncounter=null
 }=input??{};

 if(!world||!state||bambooSession!==null||multiEnemyEncounter!==null)
  return {outcome:'unsupported-state',state,session:null};

 if(!regionStates||typeof regionStates!=='object'||Array.isArray(regionStates))
  return {outcome:'unsupported-state',state,session:null};

 let known;
 try{known=structuredClone(regionStates);}catch{
  return {outcome:'unsupported-state',state,session:null};
 }

 if(!hasValidLegacyCheckpoint(state))
  return {outcome:'unsupported-state',state,session:null};

 const village=known['demo-village'];
 const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
  (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
 // Reject malformed persisted village containers before migration writes into the clone.
 if(village!==undefined&&(!isRecord(village)||
    (village.pickups!==undefined&&!isRecord(village.pickups))))
  return {outcome:'unsupported-state',state,session:null};

 const projectedPickup=village?.pickups?.herb;
 const legacyTaken=state.flags.herbTaken;
 if(projectedPickup!==undefined){
  if(!projectedPickup||typeof projectedPickup!=='object'||
     typeof projectedPickup.taken!=='boolean'||
     projectedPickup.taken!==legacyTaken)
   return {outcome:'unsupported-state',state,session:null};
 }

 // A missing sidecar is a supported legacy checkpoint migration. Never
 // overwrite a contradictory sidecar or infer a pickup from inventory alone.
 if(legacyTaken){
  known['demo-village']??={npcs:{},pickups:{}};
  known['demo-village'].pickups??={};
  known['demo-village'].pickups.herb={taken:true};
 }

 const session=projectLegacyVillageState({
  world,regionId:'demo-village',state,eventHistory,
  techniqueProgression,regionStates:known,bambooSession,multiEnemyEncounter
 });
 if(!session)return {outcome:'unsupported-state',state,session:null};
 return {outcome:'restored',state,session};
}

export function collectLegacyVillagePickup(input,actorId='herb'){
 const restored=restoreLegacyVillageSession(input);
 if(restored.outcome!=='restored')
  return {outcome:'unsupported-state',state:restored.state,session:null};

 const result=collectWorldPickup(world,restored.session,actorId);
 if(result.outcome!=='collected')
  return {outcome:result.outcome,state:restored.state,session:result.session};

 // Legacy state may carry unrelated extension properties. Never let an
 // uncloneable extension throw after the shadow command has succeeded.
 let next;
 try{next=structuredClone(restored.state);}catch{
  return {outcome:'unsupported-state',state:restored.state,session:null};
 }
 next.inventory=[...result.session.inventory];
 next.flags.herbTaken=true;
 next.journal=['采集：清心草。',...next.journal].slice(0,6);
 return {outcome:'collected',state:next,session:result.session};
}

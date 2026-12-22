// Safe command bridge from legacy Canvas state to a shadow World Session.
// It never writes Storage, mutates input state, or changes Canvas authority.
import {createDemoVillageRegion} from './demo-village-region.js';
import {createRegionWorld} from './region-world.js';
import {projectLegacyVillageState} from './legacy-village-shadow-projection.js';
import {collectWorldPickup} from './region-world-interactions.js';

const world=createRegionWorld([createDemoVillageRegion()],[]);

export function collectLegacyVillagePickup(input,actorId='herb'){
 const {
  state,eventHistory={},techniqueProgression,regionStates={},
  bambooSession=null,multiEnemyEncounter=null
 }=input??{};

 if(!world||!state||bambooSession!==null||multiEnemyEncounter!==null)
  return {outcome:'unsupported-state',state,session:null};

 // A malformed or non-cloneable sidecar must fail closed rather than throw
 // before the projection validator can reject it.
 if(!regionStates||typeof regionStates!=='object'||Array.isArray(regionStates))
  return {outcome:'unsupported-state',state,session:null};

 let known;
 try{
  known=structuredClone(regionStates);
 }catch{
  return {outcome:'unsupported-state',state,session:null};
 }

 if(state.flags?.herbTaken===true){
  known['demo-village']??={npcs:{},pickups:{}};
  known['demo-village'].pickups??={};
  known['demo-village'].pickups.herb={taken:true};
 }

 const session=projectLegacyVillageState({
  world,regionId:'demo-village',state,eventHistory,
  techniqueProgression,regionStates:known,bambooSession,multiEnemyEncounter
 });
 if(!session)return {outcome:'unsupported-state',state,session:null};

 const result=collectWorldPickup(world,session,actorId);
 if(result.outcome!=='collected')
  return {outcome:result.outcome,state,session:result.session};

 // Legacy state may carry unrelated extension properties. Never let an
 // uncloneable extension throw after the shadow command has succeeded.
 let next;
 try{
  next=structuredClone(state);
 }catch{
  return {outcome:'unsupported-state',state,session:null};
 }
 next.inventory=[...result.session.inventory];
 next.flags.herbTaken=true;
 next.journal=['采集：清心草。',...next.journal].slice(0,6);
 return {outcome:'collected',state:next,session:result.session};
}

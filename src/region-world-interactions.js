// Pure, version-1 World Session pickup transition for original demo regions only.
// This module never reads browser storage and never mutates its input session.
import {getWorldRegion, validateWorldPosition} from './region-world.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const clone = value => structuredClone(value);
const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);

/**
 * Collect one registered pickup within one cardinal interaction step.
 * Inventory stores the source-backed demo display label; regionStates records
 * the stable actor id so the same pickup cannot be collected twice.
 * Returns {outcome, session}; rejected transitions return the original session.
 */
export function collectWorldPickup(world, session, actorId) {
  if (!isRecord(session) || session.schemaVersion !== 1 ||
      typeof session.activeRegionId !== 'string' || !isRecord(session.position) ||
      !Array.isArray(session.inventory) || !isRecord(session.regionStates) ||
      !isRecord(session.player) || !isRecord(session.flags) ||
      Object.hasOwn(session,'combat') || Object.hasOwn(session,'dialog') ||
      typeof actorId !== 'string' || actorId.length === 0 ||
      !validateWorldPosition(world,{regionId:session.activeRegionId,position:session.position})) {
    return {outcome:'invalid-session',session};
  }
  const region = getWorldRegion(world,session.activeRegionId);
  if (!region) return {outcome:'invalid-session',session};
  const actor = region.actors?.find(item => item.id === actorId);
  if (!actor || actor.kind !== 'pickup') return {outcome:'not-pickup',session};
  if (distance(session.position,actor) > 1) return {outcome:'out-of-range',session};

  const regionState = session.regionStates[region.id] ?? {};
  if (!isRecord(regionState) || !isRecord(regionState.pickups ?? {})) {
    return {outcome:'invalid-session',session};
  }
  if (regionState.pickups?.[actorId]?.taken === true) {
    return {outcome:'already-collected',session};
  }
  try {
    const next = clone(session);
    const nextRegionState = next.regionStates[region.id] ?? {npcs:{},pickups:{}};
    nextRegionState.pickups = {...(nextRegionState.pickups ?? {}),[actorId]:{taken:true}};
    next.regionStates[region.id] = nextRegionState;
    next.inventory = [...next.inventory,actor.label];
    return {outcome:'collected',session:next};
  } catch {
    return {outcome:'invalid-session',session};
  }
}

// Versioned authoritative world-session envelope for original demo regions only.
// Callers migrate legacy bamboo state explicitly; this module never reads storage.
import {getWorldRegion} from './region-world.js';
import {validateRegion} from './bamboo-pass.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const isRecordSafe = value => {
  // isRecord performs reflective operations too; revoked or hostile proxies may throw.
  try { return isRecord(value); } catch { return false; }
};
const clone = value => structuredClone(value);
const inside = (region, p) => p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
  p.x >= 0 && p.y >= 0 && p.x < region.width && p.y < region.height;
const walkable = (region, p) => inside(region,p) &&
  !region.blocks.includes(p.x+','+p.y) && !(region.npc.x===p.x && region.npc.y===p.y);

// Session input is persisted as JSON; reject values whose JSON representation is lossy.
const isJsonSafeFiniteValue = (value, active = new WeakSet()) => {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || active.has(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  const isArray = Array.isArray(value);
  if (isArray ? prototype !== Array.prototype :
      prototype !== Object.prototype && prototype !== null) return false;
  active.add(value);
  let valid = true;
  if (isArray) {
    // JSON serialization ignores non-index array properties. Require exactly the
    // standard length slot plus every dense enumerable data index.
    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1 || !keys.includes('length')) valid = false;
    for (let index = 0; index < value.length && valid; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      valid = Boolean(descriptor && descriptor.enumerable && 'value' in descriptor &&
        isJsonSafeFiniteValue(descriptor.value, active));
    }
  } else {
    // Non-enumerable own properties are also state: structuredClone/JSON can
    // omit them, so accepting them would make the persisted snapshot lossy.
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== 'string') { valid = false; break; }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !('value' in descriptor) ||
          !isJsonSafeFiniteValue(descriptor.value, active)) {
        valid = false;
        break;
      }
    }
  }
  active.delete(value);
  return valid;
};

const isJsonSafeFiniteInput = value => {
  // Proxies can throw from getPrototypeOf/ownKeys/getOwnPropertyDescriptor traps.
  // Untrusted state must fail closed rather than escaping the Session factory.
  try { return isJsonSafeFiniteValue(value); } catch { return false; }
};

export function createWorldSession(world, input) {
  if (!world || !Array.isArray(world.regions) || !Array.isArray(world.links) ||
      !isJsonSafeFiniteInput(input) || !isRecordSafe(input) || input.combat || input.dialog ||
      typeof input.regionId !== 'string' || !isRecordSafe(input.player) ||
      !Array.isArray(input.inventory) || !isRecordSafe(input.flags) ||
      (input.regionStates !== undefined && !isRecordSafe(input.regionStates))) return null;
  const region = getWorldRegion(world,input.regionId);
  if (!region || !validateRegion(region) || !walkable(region,input.position)) return null;
  const regionIds = new Set(world.regions.map(item=>item.id));
  const supplied = input.regionStates ?? {};
  if (Object.keys(supplied).some(id=>!regionIds.has(id))) return null;
  try {
    const regionStates = {};
    for (const item of world.regions) {
      const state = supplied[item.id] ?? {};
      if (!isRecordSafe(state) || (state.npcs !== undefined && !isRecordSafe(state.npcs)) ||
          (state.pickups !== undefined && !isRecordSafe(state.pickups))) return null;
      regionStates[item.id] = {npcs:clone(state.npcs ?? {}),pickups:clone(state.pickups ?? {})};
    }
    return {
      schemaVersion:1,
      activeRegionId:input.regionId,
      position:clone(input.position),
      player:clone(input.player),
      inventory:clone(input.inventory),
      flags:clone(input.flags),
      regionStates
    };
  } catch {
    return null;
  }
}

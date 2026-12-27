// Single-key persistence for canonical world checkpoints and validated battle sessions.
import {encodeWorldCheckpoint, decodeWorldCheckpoint} from './world-checkpoint.js';
import {encodeMultiEnemyWorldCheckpoint, decodeMultiEnemyWorldCheckpoint} from './multi-enemy-world-checkpoint.js';

export const WORLD_CHECKPOINT_STORAGE_KEY = 'newjingyong2:world-checkpoint:v1';

function methods(storage) {
  if (!storage) return null;
  try {
    const get = storage.getItem;
    const set = storage.setItem;
    const remove = storage.removeItem;
    if (typeof get !== 'function' || typeof set !== 'function' || typeof remove !== 'function') return null;
    return {get: key => get.call(storage,key), set: (key,value) => set.call(storage,key,value), remove: key => remove.call(storage,key)};
  } catch { return null; }
}

function restore(api, previous) {
  try {
    if (previous === null) api.remove(WORLD_CHECKPOINT_STORAGE_KEY);
    else api.set(WORLD_CHECKPOINT_STORAGE_KEY,previous);
    return api.get(WORLD_CHECKPOINT_STORAGE_KEY) === previous;
  } catch { return false; }
}

function writeEncoded(storage, encoded) {
  const api = methods(storage);
  if (!api || typeof encoded !== 'string') return false;
  let previous;
  try { previous = api.get(WORLD_CHECKPOINT_STORAGE_KEY); } catch { return false; }
  try {
    api.set(WORLD_CHECKPOINT_STORAGE_KEY,encoded);
    if (api.get(WORLD_CHECKPOINT_STORAGE_KEY) === encoded) return true;
  } catch { /* Roll back below when storage permits it. */ }
  restore(api,previous);
  return false;
}

export function saveWorldCheckpoint(storage, checkpoint) {
  const encoded = encodeWorldCheckpoint(checkpoint);
  return encoded !== null && writeEncoded(storage,encoded);
}

// Battle sessions share the canonical key; no parallel localStorage authority is created.
export function saveMultiEnemyWorldCheckpoint(storage, checkpoint) {
  const encoded = encodeMultiEnemyWorldCheckpoint(checkpoint);
  return encoded !== null && writeEncoded(storage,encoded);
}

// Read either supported envelope from the one authoritative key. The returned
// encounter is preserved when present; callers that only understand world state
// must not silently re-encode it as a world-only checkpoint.
export function loadWorldCheckpoint(storage) {
  const api = methods(storage);
  if (!api) return null;
  try {
    const raw = api.get(WORLD_CHECKPOINT_STORAGE_KEY);
    return decodeWorldCheckpoint(raw) ?? decodeMultiEnemyWorldCheckpoint(raw);
  } catch { return null; }
}

export function loadMultiEnemyWorldCheckpoint(storage) {
  const api = methods(storage);
  if (!api) return null;
  try { return decodeMultiEnemyWorldCheckpoint(api.get(WORLD_CHECKPOINT_STORAGE_KEY)); }
  catch { return null; }
}

export function clearWorldCheckpoint(storage) {
  const api = methods(storage);
  if (!api) return false;
  let previous;
  try { previous = api.get(WORLD_CHECKPOINT_STORAGE_KEY); } catch { return false; }
  try {
    api.remove(WORLD_CHECKPOINT_STORAGE_KEY);
    if (api.get(WORLD_CHECKPOINT_STORAGE_KEY) === null) return true;
  } catch { /* Restore the previous checkpoint when deletion cannot be verified. */ }
  restore(api,previous);
  return false;
}

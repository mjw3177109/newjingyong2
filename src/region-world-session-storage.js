// Runtime-facing persistence boundary for the original demo World Session V1.
// This adapter validates on both read and write; it never migrates or interprets source-SWF data.
import {createWorldSession} from './region-world-session.js';

const validKey = key => typeof key === 'string' && key.length > 0;
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// The constructor accepts the command-side name "regionId"; persisted V1
// envelopes deliberately use "activeRegionId". Translate only at this boundary.
function validateEnvelope(world, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      typeof value.activeRegionId !== 'string' || Object.hasOwn(value, 'regionId')) return null;
  const {activeRegionId, ...rest} = value;
  return createWorldSession(world, {...rest, regionId: activeRegionId});
}

export function loadWorldSessionStorage(storage, world, key) {
  if (!storage || !validKey(key) || typeof storage.getItem !== 'function') return null;
  let raw;
  try { raw = storage.getItem(key); } catch { return null; }
  if (typeof raw !== 'string') return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }
  const validated = validateEnvelope(world, parsed);
  return validated && same(validated, parsed) ? validated : null;
}

export function saveWorldSessionStorage(storage, world, key, input) {
  if (!storage || !validKey(key) || typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function' || typeof storage.removeItem !== 'function') return false;
  const validated = createWorldSession(world, input);
  if (!validated) return false;
  let previous;
  try { previous = storage.getItem(key); } catch { return false; }
  let serialized;
  try { serialized = JSON.stringify(validated); } catch { return false; }
  try {
    storage.setItem(key, serialized);
    if (storage.getItem(key) !== serialized) throw new Error('world session write mismatch');
    const readback = JSON.parse(storage.getItem(key));
    const verified = validateEnvelope(world, readback);
    if (!verified || !same(verified, readback) || !same(readback, validated)) {
      throw new Error('world session readback invalid');
    }
    return true;
  } catch {
    // Storage can mutate and then throw. Restore the previous raw value best-effort.
    try {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    } catch { /* caller must treat false as unresolved and retain in-memory state */ }
    return false;
  }
}

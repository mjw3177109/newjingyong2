// Small authoritative in-memory controller for the original demo World Session V1.
// A candidate becomes current only after the storage adapter verifies its write/readback.
import {createWorldSession} from './region-world-session.js';
import {loadWorldSessionStorage,saveWorldSessionStorage} from './region-world-session-storage.js';

const clone = value => structuredClone(value);

export function createWorldSessionRuntime({storage, world, key, initial}) {
  if (!storage || typeof storage.getItem !== 'function' || !world ||
      typeof key !== 'string' || !key || !initial) return null;

  let raw;
  try { raw = storage.getItem(key); } catch { return null; }

  let current;
  let origin;
  if (raw === null) {
    const bootstrap = createWorldSession(world, initial);
    if (!bootstrap || !saveWorldSessionStorage(storage, world, key, initial)) return null;
    current = loadWorldSessionStorage(storage, world, key);
    if (!current) return null;
    origin = 'initialized';
  } else {
    current = loadWorldSessionStorage(storage, world, key);
    if (!current) return null; // Never overwrite a present but invalid save.
    origin = 'restored';
  }

  return Object.freeze({
    origin,
    snapshot() {
      return clone(current);
    },
    commit(candidate) {
      const validated = createWorldSession(world, candidate);
      // The storage adapter accepts command-side `regionId`, while the
      // validated snapshot exposes persisted `activeRegionId`. Translate
      // explicitly at this boundary instead of feeding the envelope back
      // into the command constructor.
      const persistable = validated && {...validated, regionId: validated.activeRegionId};
      if (!validated || !saveWorldSessionStorage(storage, world, key, persistable)) return false;
      const persisted = loadWorldSessionStorage(storage, world, key);
      if (!persisted) return false;
      current = persisted;
      return true;
    }
  });
}

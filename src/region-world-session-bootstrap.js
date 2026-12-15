// Boot boundary for the original demo World Session V1 only.
// Existing world saves win; legacy bamboo keys are migrated only as a complete pair.
// Partial legacy state fails closed and is never replaced by a fresh game.
import {createWorldSessionRuntime} from './region-world-session-runtime.js';
import {migrateWorldSessionStorage} from './region-world-session-storage-migration.js';

export function bootstrapWorldSessionRuntime({storage,world,keys,initial}) {
  if (!storage || typeof storage.getItem !== 'function' || !keys ||
      typeof keys.regionKey !== 'string' || typeof keys.checkpointKey !== 'string' ||
      typeof keys.worldKey !== 'string' || !initial) return null;

  let worldRaw, regionRaw, checkpointRaw;
  try {
    worldRaw = storage.getItem(keys.worldKey);
    regionRaw = storage.getItem(keys.regionKey);
    checkpointRaw = storage.getItem(keys.checkpointKey);
  } catch {
    return null;
  }

  if (worldRaw === null && (regionRaw !== null || checkpointRaw !== null)) {
    // A lone legacy key is ambiguous: do not initialize over or discard it.
    if (regionRaw === null || checkpointRaw === null) return null;
    if (!migrateWorldSessionStorage(storage, world, keys)) return null;
  }

  return createWorldSessionRuntime({
    storage,
    world,
    key: keys.worldKey,
    initial
  });
}

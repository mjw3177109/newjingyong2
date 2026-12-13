// Verified browser-storage migration for the original demo checkpoints only.
// New data is written and read back before legacy keys are removed.
import {decodeBambooSession} from './bamboo-session-codec.js';
import {decodeBambooEntry} from './bamboo-entry-validation.js';
import {migrateBambooCheckpointsToWorldSession} from './region-world-legacy-migration.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sameRaw = (storage, key, expected) => storage.getItem(key) === expected;

export function migrateWorldSessionStorage(storage, world, keys) {
  if (!storage || !isRecord(keys) ||
      typeof keys.regionKey !== 'string' || typeof keys.checkpointKey !== 'string' ||
      typeof keys.worldKey !== 'string' ||
      new Set([keys.regionKey, keys.checkpointKey, keys.worldKey]).size !== 3) return false;
  let regionRaw, checkpointRaw, existingWorld;
  try {
    if (typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function' ||
        typeof storage.removeItem !== 'function') return false;
    regionRaw = storage.getItem(keys.regionKey);
    checkpointRaw = storage.getItem(keys.checkpointKey);
    existingWorld = storage.getItem(keys.worldKey);
  } catch { return false; }
  if (typeof regionRaw !== 'string' || typeof checkpointRaw !== 'string' || existingWorld !== null) return false;
  const region = decodeBambooSession(regionRaw);
  const checkpoint = decodeBambooEntry(checkpointRaw);
  if (!region || !checkpoint) return false;
  const migrated = migrateBambooCheckpointsToWorldSession(world, region, checkpoint);
  if (!migrated) return false;
  let serialized;
  try { serialized = JSON.stringify(migrated); } catch { return false; }
  let worldWritten = false;
  try {
    storage.setItem(keys.worldKey, serialized);
    worldWritten = true;
    if (!sameRaw(storage, keys.worldKey, serialized)) throw new Error('world write mismatch');
    const readback = JSON.parse(storage.getItem(keys.worldKey));
    if (!readback || readback.schemaVersion !== 1 ||
        readback.activeRegionId !== migrated.activeRegionId ||
        JSON.stringify(readback) !== serialized) throw new Error('world readback mismatch');
  } catch {
    if (worldWritten) { try { storage.removeItem(keys.worldKey); } catch { /* fail closed */ } }
    return false;
  }

  let regionRemoved = false;
  try {
    storage.removeItem(keys.regionKey);
    if (storage.getItem(keys.regionKey) !== null) throw new Error('region key retained');
    regionRemoved = true;
    storage.removeItem(keys.checkpointKey);
    if (storage.getItem(keys.checkpointKey) !== null) throw new Error('checkpoint key retained');
    return true;
  } catch {
    // Best-effort rollback: preserve both legacy values and remove the new copy.
    try {
      if (regionRemoved) storage.setItem(keys.regionKey, regionRaw);
      storage.setItem(keys.checkpointKey, checkpointRaw);
      storage.removeItem(keys.worldKey);
    } catch { /* caller must treat false as unresolved and keep the browser open */ }
    return false;
  }
}

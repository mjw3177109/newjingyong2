// Verified browser-storage migration for the original demo checkpoints only.
// New data is written and read back before legacy keys are removed.
import {decodeBambooSession} from './bamboo-session-codec.js';
import {decodeDemoProgressCheckpoint} from './demo-progress-checkpoint.js';
import {VILLAGE_GATE} from './region-travel.js';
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
  const checkpoint = decodeDemoProgressCheckpoint(checkpointRaw);
  if (!region || !checkpoint || checkpoint.game.combat || checkpoint.game.dialog ||
      checkpoint.game.player.x !== VILLAGE_GATE.x ||
      checkpoint.game.player.y !== VILLAGE_GATE.y) return false;
  const migrated = migrateBambooCheckpointsToWorldSession(world, region, checkpoint);
  if (!migrated) return false;
  let serialized;
  try { serialized = JSON.stringify(migrated); } catch { return false; }
  try {
    // Storage implementations can mutate and then throw. Treat setItem as
    // potentially committed even when it does not return normally.
    storage.setItem(keys.worldKey, serialized);
    if (!sameRaw(storage, keys.worldKey, serialized)) throw new Error('world write mismatch');
    const readback = JSON.parse(storage.getItem(keys.worldKey));
    if (!readback || readback.schemaVersion !== 1 ||
        readback.activeRegionId !== migrated.activeRegionId ||
        JSON.stringify(readback) !== serialized) throw new Error('world readback mismatch');
  } catch {
    // Always attempt cleanup: setItem may have written the destination before throwing.
    try { storage.removeItem(keys.worldKey); } catch { /* fail closed; caller must treat false as unresolved */ }
    return false;
  }

  try {
    storage.removeItem(keys.regionKey);
    if (storage.getItem(keys.regionKey) !== null) throw new Error('region key retained');
    storage.removeItem(keys.checkpointKey);
    if (storage.getItem(keys.checkpointKey) !== null) throw new Error('checkpoint key retained');
    return true;
  } catch {
    // A storage operation may mutate and then throw. Restore both original values,
    // regardless of which removeItem call reported failure.
    try { storage.setItem(keys.regionKey, regionRaw); } catch { /* caller must treat false as unresolved */ }
    try { storage.setItem(keys.checkpointKey, checkpointRaw); } catch { /* caller must treat false as unresolved */ }
    try { storage.removeItem(keys.worldKey); } catch { /* caller must treat false as unresolved */ }
    return false;
  }
}

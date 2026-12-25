// One-way, non-destructive migration from the original demo's legacy keys.
// Legacy keys remain untouched until a later, separately tested runtime cutover.
import {decodeCheckpoint} from './browser-checkpoint.js';
import {decodeBambooEntry} from './bamboo-entry-validation.js';
import {decodeBambooSession} from './bamboo-session-codec.js';
import {
  saveWorldCheckpoint, loadWorldCheckpoint, WORLD_CHECKPOINT_STORAGE_KEY
} from './world-checkpoint-storage.js';

export const LEGACY_GAME_SAVE_KEY = 'jianghu-q-save-v1';
export const LEGACY_BAMBOO_ENTRY_KEY = 'newjingyong2:bamboo-entry:v1';
export const LEGACY_BAMBOO_SESSION_KEY = 'newjingyong2:bamboo-session:v1';

function storageMethods(storage) {
  if (!storage) return null;
  try {
    const get = storage.getItem;
    if (typeof get !== 'function') return null;
    return {get: key => get.call(storage,key)};
  } catch {
    return null;
  }
}

// Creates a verified world checkpoint without deleting or rewriting any legacy key.
// An existing world key (valid or corrupt) is never overwritten by migration.
export function migrateLegacyWorldCheckpoint(storage) {
  const api = storageMethods(storage);
  if (!api) return {status:'storage-unavailable',checkpoint:null};

  let worldRaw,gameRaw,entryRaw,sessionRaw;
  try {
    worldRaw = api.get(WORLD_CHECKPOINT_STORAGE_KEY);
    if (worldRaw !== null) {
      const existing = loadWorldCheckpoint(storage);
      return existing
        ? {status:'already-present',checkpoint:existing}
        : {status:'invalid-world-checkpoint',checkpoint:null};
    }
    gameRaw = api.get(LEGACY_GAME_SAVE_KEY);
    entryRaw = api.get(LEGACY_BAMBOO_ENTRY_KEY);
    sessionRaw = api.get(LEGACY_BAMBOO_SESSION_KEY);
  } catch {
    return {status:'storage-unavailable',checkpoint:null};
  }

  let candidate;
  if (sessionRaw !== null) {
    const session = decodeBambooSession(sessionRaw);
    const entry = decodeBambooEntry(entryRaw);
    if (!session || !entry) return {status:'invalid-region-pair',checkpoint:null};
    candidate = {game:entry.game,eventHistory:entry.eventHistory,bambooSession:session};
  } else {
    if (entryRaw !== null) return {status:'orphaned-region-entry',checkpoint:null};
    const game = decodeCheckpoint(gameRaw);
    if (!game) return {status:'no-valid-legacy-save',checkpoint:null};
    candidate = {game:game.game,eventHistory:game.eventHistory,bambooSession:null};
  }

  if (!saveWorldCheckpoint(storage,candidate)) {
    return {status:'world-write-failed',checkpoint:null};
  }
  const verified = loadWorldCheckpoint(storage);
  if (!verified) return {status:'world-readback-failed',checkpoint:null};
  return {status:'migrated',checkpoint:verified};
}

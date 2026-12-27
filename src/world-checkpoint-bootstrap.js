// Select the one authoritative world checkpoint before Canvas state is created.
import {decodeWorldCheckpoint} from './world-checkpoint.js';
import {decodeMultiEnemyWorldCheckpoint} from './multi-enemy-world-checkpoint.js';
import {WORLD_CHECKPOINT_STORAGE_KEY} from './world-checkpoint-storage.js';
import {migrateLegacyWorldCheckpoint} from './world-checkpoint-legacy-migration.js';

export function bootstrapWorldCheckpoint(storage) {
  if (!storage) return {status:'storage-unavailable',checkpoint:null};
  let raw;
  try {
    const get = storage.getItem;
    if (typeof get !== 'function') return {status:'storage-unavailable',checkpoint:null};
    raw = get.call(storage,WORLD_CHECKPOINT_STORAGE_KEY);
  } catch {
    return {status:'storage-unavailable',checkpoint:null};
  }

  // Presence is authoritative, even when corrupt: never resurrect stale legacy data.
  if (raw !== null) {
    const checkpoint = decodeWorldCheckpoint(raw) ?? decodeMultiEnemyWorldCheckpoint(raw);
    return checkpoint
      ? {status:'restored',checkpoint,source:'world'}
      : {status:'invalid-world-checkpoint',checkpoint:null};
  }

  const migrated = migrateLegacyWorldCheckpoint(storage);
  if (migrated.status === 'migrated' || migrated.status === 'already-present') {
    return {status:'restored',checkpoint:migrated.checkpoint,source:'legacy-migration'};
  }
  return {status:migrated.status,checkpoint:null};
}

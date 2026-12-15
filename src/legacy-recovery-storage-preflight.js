import { classifyLegacyRecoverySources } from './legacy-recovery-source-preflight.js';
import { BAMBOO_SESSION_STORAGE_KEY } from './bamboo-session-storage.js';
import { MULTI_ENEMY_SESSION_KEY } from './multi-enemy-session-storage.js';

export const BAMBOO_ENTRY_STORAGE_KEY = 'newjingyong2:bamboo-entry:v1';

// Read all three keys before any recovery loader can mutate memory or Storage.
// A read exception is a hard stop; it is never interpreted as an empty save.
export function inspectLegacyRecoveryStorage(storage) {
  if (storage === null || storage === undefined) {
    return classifyLegacyRecoverySources({
      bambooSessionPresent: false,
      bambooEntryPresent: false,
      multiEnemySessionPresent: false
    });
  }
  try {
    return classifyLegacyRecoverySources({
      bambooSessionPresent: storage.getItem(BAMBOO_SESSION_STORAGE_KEY) !== null,
      bambooEntryPresent: storage.getItem(BAMBOO_ENTRY_STORAGE_KEY) !== null,
      multiEnemySessionPresent: storage.getItem(MULTI_ENEMY_SESSION_KEY) !== null
    });
  } catch {
    return Object.freeze({
      status: 'blocked',
      reason: 'storage-read-failed',
      preserveStoredData: true,
      sources: Object.freeze({})
    });
  }
}

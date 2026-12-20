// Read-only inventory of the original HTML5 demo's legacy recovery records.
 // This adapter reports validity/pairing only; it never repairs, deletes, or writes storage.
import { decodeCheckpoint } from './browser-checkpoint.js';
import { decodeDemoProgressCheckpoint } from './demo-progress-checkpoint.js';
import { decodeBambooSession } from './bamboo-session-codec.js';
import { BAMBOO_SESSION_STORAGE_KEY } from './bamboo-session-storage.js';
import { decodeBambooEntry } from './bamboo-entry-validation.js';
import { MULTI_ENEMY_SESSION_KEY, loadMultiEnemySession } from './multi-enemy-session-storage.js';
import { parseMultiEnemyCombatSave } from './multi-enemy-combat-save.js';

export const BAMBOO_ENTRY_STORAGE_KEY = 'newjingyong2:bamboo-entry:v1';
export const LEGACY_VILLAGE_STORAGE_KEY = 'jianghu-q-save-v1';

function readRaw(storage, key) {
  try {
    const raw = storage.getItem(key);
    return { readable: true, raw: typeof raw === 'string' ? raw : null };
  } catch {
    return { readable: false, raw: null };
  }
}

function record(storage, key, validate) {
  const read = readRaw(storage, key);
  const raw = read.raw;
  let valid = false;
  if (read.readable && raw !== null) {
    try { valid = Boolean(validate(raw)); } catch { valid = false; }
  }
  return Object.freeze({
    key,
    readable: read.readable,
    present: raw !== null,
    bytes: raw === null ? 0 : new TextEncoder().encode(raw).byteLength,
    valid
  });
}

function unavailableInventory() {
  return Object.freeze({
    schemaVersion: 1,
    available: false,
    records: Object.freeze([]),
    pairing: Object.freeze({ bamboo: false, multiEnemy: false }),
    coverageComplete: false,
    validRecordCount: 0,
    migrationReady: false,
    safeToMigrate: false
  });
}

export function inspectLegacyRuntimeStorage(storage) {
  if (!storage) return unavailableInventory();

  // Storage property access can itself throw in restricted browser contexts.
  // Resolve getItem once under a guard and retain the original receiver.
  let getItem;
  try { getItem = storage.getItem; }
  catch { return unavailableInventory(); }
  if (typeof getItem !== 'function') return unavailableInventory();

  const reader = Object.freeze({
    getItem(key) { return Reflect.apply(getItem, storage, [key]); }
  });

  const village = record(reader, LEGACY_VILLAGE_STORAGE_KEY, raw =>
    Boolean(decodeDemoProgressCheckpoint(raw) || decodeCheckpoint(raw)));
  const bambooEntry = record(reader, BAMBOO_ENTRY_STORAGE_KEY, raw => Boolean(decodeBambooEntry(raw)));
  const bambooSession = record(reader, BAMBOO_SESSION_STORAGE_KEY, raw => Boolean(decodeBambooSession(raw)));
  const multiRaw = readRaw(reader, MULTI_ENEMY_SESSION_KEY);
  let multiLoaded = null;
  if (multiRaw.readable && multiRaw.raw !== null) {
    try { multiLoaded = loadMultiEnemySession({ getItem: key => key === MULTI_ENEMY_SESSION_KEY ? multiRaw.raw : null }); }
    catch { multiLoaded = null; }
  }
  const multiCheckpoint = multiLoaded ? decodeDemoProgressCheckpoint(multiLoaded.checkpoint) : null;
  const multiCombat = multiLoaded ? parseMultiEnemyCombatSave(multiLoaded.combatSave) : null;
  const multiValid = Boolean(multiLoaded && multiCheckpoint && multiCombat);
  const multiEnemy = Object.freeze({
    key: MULTI_ENEMY_SESSION_KEY,
    readable: multiRaw.readable,
    present: multiRaw.raw !== null,
    bytes: multiRaw.raw === null ? 0 : new TextEncoder().encode(multiRaw.raw).byteLength,
    valid: multiValid
  });

  const records = [village, bambooEntry, bambooSession, multiEnemy];
  const bambooPaired = bambooSession.present === bambooEntry.present &&
    (!bambooSession.present || (bambooSession.valid && bambooEntry.valid));
  const multiPaired = !multiEnemy.present || (multiValid &&
    multiCheckpoint.game.player.hp === multiCombat.playerHp &&
    multiCheckpoint.game.combat === null && multiCheckpoint.game.dialog === '' &&
    ['active', 'completed'].includes(multiCheckpoint.game.quest));
  const pairing = Object.freeze({ bamboo: bambooPaired, multiEnemy: multiPaired });
  const coverageComplete = records.every(item => item.readable);
  const validRecordCount = records.filter(item => item.present && item.valid).length;
  const allPresentRecordsValid = records.every(item => !item.present || item.valid);
  // A valid village checkpoint is the required recovery anchor. Optional region
  // or combat records alone cannot establish a complete player save.
  const migrationReady = coverageComplete && village.present && village.valid &&
    validRecordCount > 0 && allPresentRecordsValid && bambooPaired && multiPaired;

  return Object.freeze({
    schemaVersion: 1,
    available: true,
    records: Object.freeze(records),
    pairing,
    coverageComplete,
    validRecordCount,
    migrationReady,
    // Backward-compatible alias; readiness requires a valid village save anchor.
    safeToMigrate: migrationReady
  });
}

import { parseMultiEnemyCombatSave } from './multi-enemy-combat-save.js';

export const MULTI_ENEMY_SESSION_KEY = 'newjingyong2:multi-enemy-session:v1';
const MAX_SESSION_BYTES = 131072;

function restorePreviousValue(storage, previous) {
  try {
    if (previous === null) storage.removeItem(MULTI_ENEMY_SESSION_KEY);
    else storage.setItem(MULTI_ENEMY_SESSION_KEY, previous);
    return storage.getItem(MULTI_ENEMY_SESSION_KEY) === previous;
  } catch { return false; }
}

export function saveMultiEnemySession(storage, checkpoint, combatSave) {
  if (!storage || typeof checkpoint !== 'string' || !parseMultiEnemyCombatSave(combatSave)) return false;
  const raw = JSON.stringify({ version: 1, checkpoint, combatSave });
  if (new TextEncoder().encode(raw).byteLength > MAX_SESSION_BYTES) return false;
  let previous;
  let captured = false;
  try {
    previous = storage.getItem(MULTI_ENEMY_SESSION_KEY);
    captured = true;
    storage.setItem(MULTI_ENEMY_SESSION_KEY, raw);
    if (storage.getItem(MULTI_ENEMY_SESSION_KEY) === raw) return true;
  } catch {
    // Fall through to rollback: a quota/security error may occur after a partial write.
  }
  if (captured) restorePreviousValue(storage, previous);
  return false;
}

export function decodeMultiEnemySession(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).byteLength > MAX_SESSION_BYTES) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).length !== 3 || !Object.hasOwn(value, 'version') ||
        !Object.hasOwn(value, 'checkpoint') || !Object.hasOwn(value, 'combatSave') ||
        value.version !== 1 || typeof value.checkpoint !== 'string' ||
        !parseMultiEnemyCombatSave(value.combatSave)) return null;
    return { checkpoint: value.checkpoint, combatSave: value.combatSave };
  } catch { return null; }
}

export function loadMultiEnemySession(storage) {
  if (!storage) return null;
  try { return decodeMultiEnemySession(storage.getItem(MULTI_ENEMY_SESSION_KEY)); }
  catch { return null; }
}

export function clearMultiEnemySession(storage) {
  if (!storage) return false;
  let previous;
  try {
    previous = storage.getItem(MULTI_ENEMY_SESSION_KEY);
  } catch {
    // Without a trustworthy snapshot, do not mutate storage.
    return false;
  }
  try {
    storage.removeItem(MULTI_ENEMY_SESSION_KEY);
    if (storage.getItem(MULTI_ENEMY_SESSION_KEY) === null) return true;
  } catch {
    // Removal can succeed before a read-back/security error is raised.
  }
  // A failed clear must not silently discard the last recoverable encounter.
  restorePreviousValue(storage, previous);
  return false;
}

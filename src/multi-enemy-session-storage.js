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
  const validCombat = combatSave === null || Boolean(parseMultiEnemyCombatSave(combatSave));
  if (!storage || typeof checkpoint !== 'string' || !validCombat) return false;
  const raw = JSON.stringify({ version: 2, checkpoint, combatSave });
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

export function loadMultiEnemySession(storage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(MULTI_ENEMY_SESSION_KEY);
    if (typeof raw !== 'string' || new TextEncoder().encode(raw).byteLength > MAX_SESSION_BYTES) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).length !== 3 || !Object.hasOwn(value, 'version') ||
        !Object.hasOwn(value, 'checkpoint') || !Object.hasOwn(value, 'combatSave') ||
        ![1, 2].includes(value.version) || typeof value.checkpoint !== 'string') return null;
    if (value.version === 1 && !parseMultiEnemyCombatSave(value.combatSave)) return null;
    if (value.version === 2 && value.combatSave !== null && !parseMultiEnemyCombatSave(value.combatSave)) return null;
    return { checkpoint: value.checkpoint, combatSave: value.combatSave };
  } catch { return null; }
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

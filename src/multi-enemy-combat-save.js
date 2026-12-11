import { isApprovedMultiEnemyEncounter } from './multi-enemy-encounter-catalog.js';

const SAVE_VERSION = 1;
const MAX_SAVE_BYTES = 65536;
const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

function validPayload(value) {
  return exactKeys(value, ['version', 'playerHp', 'encounter']) &&
    value.version === SAVE_VERSION &&
    Number.isSafeInteger(value.playerHp) &&
    value.playerHp >= 1 && value.playerHp <= 9999 &&
    isApprovedMultiEnemyEncounter(value.encounter);
}

// Separate versioned envelope: never widen the legacy single-enemy combat schema.
export function createMultiEnemyCombatSave(playerHp, encounter) {
  const candidate = { version: SAVE_VERSION, playerHp, encounter };
  if (!validPayload(candidate)) return null;
  return structuredClone(candidate);
}

export function serializeMultiEnemyCombatSave(save) {
  if (!validPayload(save)) return null;
  const text = JSON.stringify(save);
  if (new TextEncoder().encode(text).byteLength > MAX_SAVE_BYTES) return null;
  return text;
}

export function parseMultiEnemyCombatSave(raw) {
  if (typeof raw !== 'string' ||
      new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES) return null;
  let value;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!validPayload(value)) return null;
  return structuredClone(value);
}

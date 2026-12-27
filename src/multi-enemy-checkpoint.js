import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

export const MULTI_ENEMY_CHECKPOINT_FORMAT = 'jianghu-multi-enemy-checkpoint-v1';
const MAX_BYTES = 64 * 1024;

function withinLimit(value) {
  return typeof value === 'string' &&
    new TextEncoder().encode(value).byteLength <= MAX_BYTES;
}

function snapshotEncounter(encounter) {
  try {
    const snapshot = structuredClone(encounter);
    return isValidMultiEnemyEncounter(snapshot) ? snapshot : null;
  } catch {
    return null;
  }
}

// Wraps the canonical world-checkpoint string without changing its schema.
// The caller must validate/decode worldCheckpoint with the existing checkpoint codec.
export function encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter } = {}) {
  if (!withinLimit(worldCheckpoint) || worldCheckpoint.length === 0) return null;
  const safeEncounter = snapshotEncounter(encounter);
  if (!safeEncounter) return null;
  try {
    const raw = JSON.stringify({
      format: MULTI_ENEMY_CHECKPOINT_FORMAT,
      version: 1,
      worldCheckpoint,
      encounter: safeEncounter
    });
    return withinLimit(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function decodeMultiEnemyCheckpoint(raw) {
  if (!withinLimit(raw)) return null;
  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
      Object.keys(envelope).sort().join(',') !== 'encounter,format,version,worldCheckpoint' ||
      envelope.format !== MULTI_ENEMY_CHECKPOINT_FORMAT || envelope.version !== 1 ||
      !withinLimit(envelope.worldCheckpoint) || envelope.worldCheckpoint.length === 0) return null;
  const encounter = snapshotEncounter(envelope.encounter);
  if (!encounter) return null;
  return { worldCheckpoint: envelope.worldCheckpoint, encounter };
}

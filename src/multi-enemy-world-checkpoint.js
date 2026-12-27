import { encodeWorldCheckpoint, decodeWorldCheckpoint } from './world-checkpoint.js';
import {
  encodeMultiEnemyCheckpoint,
  decodeMultiEnemyCheckpoint
} from './multi-enemy-checkpoint.js';

// Bridge only: storage ownership remains with the canonical World Checkpoint adapter.
// The inner world checkpoint is always validated by its existing codec on both paths.
export function encodeMultiEnemyWorldCheckpoint({ game, eventHistory = {}, bambooSession = null, encounter } = {}) {
  const worldCheckpoint = encodeWorldCheckpoint({ game, eventHistory, bambooSession });
  if (worldCheckpoint === null) return null;
  return encodeMultiEnemyCheckpoint({ worldCheckpoint, encounter });
}

export function decodeMultiEnemyWorldCheckpoint(raw) {
  const envelope = decodeMultiEnemyCheckpoint(raw);
  if (!envelope) return null;
  const world = decodeWorldCheckpoint(envelope.worldCheckpoint);
  if (!world) return null;
  return { ...world, encounter: envelope.encounter };
}

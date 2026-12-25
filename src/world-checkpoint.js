// Versioned aggregate envelope for the original HTML5 demo only.
// This is a serialization seam, not yet the runtime's authoritative state owner.
import {encodeCheckpoint,decodeCheckpoint} from './browser-checkpoint.js';
import {encodeBambooSession,decodeBambooSession} from './bamboo-session-codec.js';
import {MAX_SAVE_FILE_BYTES} from './save-transfer.js';
import {VILLAGE_GATE} from './region-travel.js';

export const WORLD_CHECKPOINT_FORMAT = 'jianghu-world-checkpoint-v1';

const withinLimit = value => typeof value === 'string' &&
  value.length <= MAX_SAVE_FILE_BYTES &&
  new TextEncoder().encode(value).byteLength <= MAX_SAVE_FILE_BYTES;
const validRegionPair = (game, session) => !session ||
  (!game.combat && !game.dialog && game.player.x === VILLAGE_GATE.x && game.player.y === VILLAGE_GATE.y);

export function encodeWorldCheckpoint({game,eventHistory={},bambooSession=null}={}) {
  try {
    const gameCheckpoint = encodeCheckpoint(game,eventHistory);
    if (!withinLimit(gameCheckpoint) || !decodeCheckpoint(gameCheckpoint)) return null;
    let regionSession = null;
    if (bambooSession !== null) {
      regionSession = encodeBambooSession(bambooSession);
      if (!regionSession || !decodeBambooSession(regionSession) || !validRegionPair(game,bambooSession)) return null;
    }
    const raw = JSON.stringify({
      format: WORLD_CHECKPOINT_FORMAT,
      version: 1,
      gameCheckpoint,
      regionSession
    });
    return withinLimit(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function decodeWorldCheckpoint(raw) {
  if (!withinLimit(raw)) return null;
  let envelope;
  try { envelope = JSON.parse(raw); } catch { return null; }
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
      Object.keys(envelope).sort().join(',') !== 'format,gameCheckpoint,regionSession,version' ||
      envelope.format !== WORLD_CHECKPOINT_FORMAT || envelope.version !== 1 ||
      !withinLimit(envelope.gameCheckpoint) ||
      !(envelope.regionSession === null || withinLimit(envelope.regionSession))) return null;
  const checkpoint = decodeCheckpoint(envelope.gameCheckpoint);
  if (!checkpoint) return null;
  let bambooSession = null;
  if (envelope.regionSession !== null) {
    bambooSession = decodeBambooSession(envelope.regionSession);
    if (!bambooSession || !validRegionPair(checkpoint.game,bambooSession)) return null;
  }
  return {game:checkpoint.game,eventHistory:checkpoint.eventHistory,bambooSession};
}

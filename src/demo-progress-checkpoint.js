// Versioned bridge for the ORIGINAL demo event checkpoint plus optional technique progress.
// Keep the established demo-event-envelope shape so existing browser tooling and
// older readers can still inspect game/eventHistory; progression is an additive field.
import { encodeCheckpoint, decodeCheckpoint } from './browser-checkpoint.js';
import { createDemoTechniqueProgression } from './demo-technique-progression.js';

export const DEMO_PROGRESS_CHECKPOINT_VERSION = 1;
export const MAX_DEMO_PROGRESS_CHECKPOINT_BYTES = 64 * 1024;

export function encodeDemoProgressCheckpoint(game, eventHistory, progression) {
  const checkpoint = encodeCheckpoint(game, eventHistory);
  const canonical = createDemoTechniqueProgression(progression?.learned);
  if (!checkpoint || !canonical) return null;
  let base;
  try { base = JSON.parse(checkpoint); } catch { return null; }
  const text = JSON.stringify({ ...base, techniqueProgression: canonical });
  if (new TextEncoder().encode(text).byteLength > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
  return text;
}

export function decodeDemoProgressCheckpoint(text) {
  if (typeof text !== 'string' || text.length > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
  try {
    if (new TextEncoder().encode(text).byteLength > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).sort().join(',') !== 'eventHistory,format,game,techniqueProgression,version' ||
        value.format !== 'demo-event-envelope' || value.version !== DEMO_PROGRESS_CHECKPOINT_VERSION) return null;
    const legacyShape = JSON.stringify({
      format: value.format, version: value.version,
      game: value.game, eventHistory: value.eventHistory
    });
    const checkpoint = decodeCheckpoint(legacyShape);
    const progression = createDemoTechniqueProgression(value.techniqueProgression?.learned);
    if (!checkpoint || !progression) return null;
    return Object.freeze({
      game: checkpoint.game,
      eventHistory: checkpoint.eventHistory,
      techniqueProgression: progression
    });
  } catch {
    return null;
  }
}

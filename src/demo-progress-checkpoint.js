// Versioned bridge for the ORIGINAL demo checkpoint plus optional technique progress.
// Preserves eventHistory by embedding the already-validated browser checkpoint verbatim.
import { encodeCheckpoint, decodeCheckpoint } from './browser-checkpoint.js';
import { createDemoTechniqueProgression } from './demo-technique-progression.js';

export const DEMO_PROGRESS_CHECKPOINT_VERSION = 1;
export const MAX_DEMO_PROGRESS_CHECKPOINT_BYTES = 64 * 1024;

export function encodeDemoProgressCheckpoint(game, eventHistory, progression) {
  const checkpoint = encodeCheckpoint(game, eventHistory);
  const canonical = createDemoTechniqueProgression(progression?.learned);
  if (!checkpoint || !canonical) return null;
  const text = JSON.stringify({
    format: 'jianghu-q-demo-progress-checkpoint',
    version: DEMO_PROGRESS_CHECKPOINT_VERSION,
    checkpoint,
    techniqueProgression: canonical
  });
  if (new TextEncoder().encode(text).byteLength > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
  return text;
}

export function decodeDemoProgressCheckpoint(text) {
  if (typeof text !== 'string' || text.length > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
  try {
    if (new TextEncoder().encode(text).byteLength > MAX_DEMO_PROGRESS_CHECKPOINT_BYTES) return null;
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).sort().join(',') !== 'checkpoint,format,techniqueProgression,version' ||
        value.format !== 'jianghu-q-demo-progress-checkpoint' ||
        value.version !== DEMO_PROGRESS_CHECKPOINT_VERSION ||
        typeof value.checkpoint !== 'string') return null;
    const checkpoint = decodeCheckpoint(value.checkpoint);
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

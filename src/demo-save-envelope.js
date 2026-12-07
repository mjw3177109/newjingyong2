// Portable envelope for the ORIGINAL HTML5 demo only.
// Keeps technique progress separate from legacy engine saves until an explicit
// engine-schema migration is reviewed. No jin.swf data is represented here.
import { parseSave } from './engine.js';
import { createDemoTechniqueProgression } from './demo-technique-progression.js';

export const DEMO_SAVE_ENVELOPE_VERSION = 1;
export const MAX_DEMO_SAVE_ENVELOPE_BYTES = 64 * 1024;

function validSave(save) {
  if (!save || typeof save !== 'object' || Array.isArray(save)) return null;
  try {
    const text = JSON.stringify(save);
    if (typeof text !== 'string' || text.length > MAX_DEMO_SAVE_ENVELOPE_BYTES ||
        new TextEncoder().encode(text).byteLength > MAX_DEMO_SAVE_ENVELOPE_BYTES) return null;
    return parseSave(text);
  } catch {
    return null;
  }
}

export function encodeDemoSaveEnvelope(save, progression) {
  const checkedSave = validSave(save);
  const checkedProgression = createDemoTechniqueProgression(progression?.learned);
  if (!checkedSave || !checkedProgression) return null;
  const envelope = {
    format: 'jianghu-q-demo-save',
    version: DEMO_SAVE_ENVELOPE_VERSION,
    save: checkedSave,
    techniqueProgression: checkedProgression
  };
  const text = JSON.stringify(envelope);
  if (new TextEncoder().encode(text).byteLength > MAX_DEMO_SAVE_ENVELOPE_BYTES) return null;
  return text;
}

export function decodeDemoSaveEnvelope(text) {
  if (typeof text !== 'string' || text.length > MAX_DEMO_SAVE_ENVELOPE_BYTES) return null;
  try {
    if (new TextEncoder().encode(text).byteLength > MAX_DEMO_SAVE_ENVELOPE_BYTES) return null;
    const envelope = JSON.parse(text);
    if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
        Object.keys(envelope).length !== 4 ||
        envelope.format !== 'jianghu-q-demo-save' ||
        envelope.version !== DEMO_SAVE_ENVELOPE_VERSION ||
        !Object.hasOwn(envelope, 'save') || !Object.hasOwn(envelope, 'techniqueProgression')) return null;
    const save = validSave(envelope.save);
    const progression = createDemoTechniqueProgression(envelope.techniqueProgression?.learned);
    if (!save || !progression) return null;
    return Object.freeze({ save, techniqueProgression: progression });
  } catch {
    return null;
  }
}

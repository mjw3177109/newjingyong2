// Versioned sidecar for Canvas V2 fields not represented by World Session V1.
// This preserves original-demo state; it does not decode or infer source-SWF data.
const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const cloneJson = value => {
  const text = JSON.stringify(value);
  if (typeof text !== 'string') return null;
  return JSON.parse(text);
};
export const LEGACY_WORLD_EXTENSION_VERSION = 1;
export const LEGACY_WORLD_EXTENSION_MAX_BYTES = 64 * 1024;

export function createLegacyWorldExtension(input) {
  if (!isRecord(input) || !Object.hasOwn(input,'equipment') ||
      !Object.hasOwn(input,'journal') || !Object.hasOwn(input,'eventHistory') ||
      !Object.hasOwn(input,'techniqueProgression') ||
      !isRecord(input.eventHistory) || !isRecord(input.techniqueProgression)) return null;
  try {
    const payload = {
      format:'legacy-world-extension',
      version:LEGACY_WORLD_EXTENSION_VERSION,
      equipment:input.equipment,
      journal:input.journal,
      eventHistory:input.eventHistory,
      techniqueProgression:input.techniqueProgression
    };
    const canonical = cloneJson(payload);
    if (!canonical || !isRecord(canonical) ||
        new TextEncoder().encode(JSON.stringify(canonical)).byteLength > LEGACY_WORLD_EXTENSION_MAX_BYTES) return null;
    return canonical;
  } catch {
    return null;
  }
}

export function parseLegacyWorldExtension(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).byteLength > LEGACY_WORLD_EXTENSION_MAX_BYTES) return null;
  try {
    const value = JSON.parse(raw);
    if (!isRecord(value) ||
        Object.keys(value).sort().join(',') !== 'equipment,eventHistory,format,journal,techniqueProgression,version' ||
        value.format !== 'legacy-world-extension' ||
        value.version !== LEGACY_WORLD_EXTENSION_VERSION) return null;
    const canonical = createLegacyWorldExtension(value);
    return canonical && JSON.stringify(canonical) === JSON.stringify(value) ? canonical : null;
  } catch {
    return null;
  }
}

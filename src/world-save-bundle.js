import {
  createLegacyWorldExtension,
  parseLegacyWorldExtension
} from './legacy-world-extension-sidecar.js';

export const WORLD_SAVE_BUNDLE_VERSION = 1;

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

const checksum = text => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

const stablePayload = (worldSession, extension) => JSON.stringify({worldSession, extension});

export function serializeWorldSaveBundle(worldSession, legacyExtension) {
  if (!isRecord(worldSession)) return null;
  let world;
  try {
    world = JSON.parse(JSON.stringify(worldSession));
  } catch {
    return null;
  }
  if (!isRecord(world)) return null;
  const extension = createLegacyWorldExtension(legacyExtension);
  if (!extension) return null;
  const payload = stablePayload(world, extension);
  return JSON.stringify({
    format: 'jianghu-world-save-bundle',
    version: WORLD_SAVE_BUNDLE_VERSION,
    payload,
    checksum: checksum(payload)
  });
}

export function parseWorldSaveBundle(raw, validateWorldSession) {
  if (typeof raw !== 'string' || typeof validateWorldSession !== 'function') return null;
  try {
    const envelope = JSON.parse(raw);
    if (!isRecord(envelope) ||
        Object.keys(envelope).sort().join(',') !== 'checksum,format,payload,version' ||
        envelope.format !== 'jianghu-world-save-bundle' ||
        envelope.version !== WORLD_SAVE_BUNDLE_VERSION ||
        typeof envelope.payload !== 'string' ||
        typeof envelope.checksum !== 'string' ||
        checksum(envelope.payload) !== envelope.checksum) return null;
    const payload = JSON.parse(envelope.payload);
    if (!isRecord(payload) ||
        Object.keys(payload).sort().join(',') !== 'extension,worldSession' ||
        !isRecord(payload.worldSession) ||
        validateWorldSession(payload.worldSession) !== true) return null;
    const extension = parseLegacyWorldExtension(JSON.stringify(payload.extension));
    if (!extension) return null;
    return {worldSession: payload.worldSession, extension};
  } catch {
    return null;
  }
}

// One-key persistence. The checksum detects accidental corruption; it is not
// a cryptographic authenticity mechanism. Rollback is best-effort per Storage API.
export function saveWorldSaveBundle(storage, key, worldSession, legacyExtension, validateWorldSession) {
  if (!storage || typeof key !== 'string' || !key.trim() ||
      typeof validateWorldSession !== 'function' ||
      validateWorldSession(worldSession) !== true) return false;
  const raw = serializeWorldSaveBundle(worldSession, legacyExtension);
  if (!raw || !parseWorldSaveBundle(raw, validateWorldSession)) return false;
  let previous;
  let previousRead = false;
  try {
    previous = storage.getItem(key);
    previousRead = true;
    storage.setItem(key, raw);
    const readBack = storage.getItem(key);
    if (readBack === raw && parseWorldSaveBundle(readBack, validateWorldSession)) return true;
  } catch {
    // Continue into best-effort restoration below.
  }
  // Never infer that no prior save exists when the initial read itself failed.
  // In that case rollback would otherwise delete an unreadable-but-valid save.
  if (previousRead) try {
    if (previous === null || previous === undefined) storage.removeItem(key);
    else storage.setItem(key, previous);
  } catch {
    // Caller must surface persistence failure; never report success.
  }
  return false;
}

export function loadWorldSaveBundle(storage, key, validateWorldSession) {
  if (!storage || typeof key !== 'string' || !key.trim()) return null;
  try {
    return parseWorldSaveBundle(storage.getItem(key), validateWorldSession);
  } catch {
    return null;
  }
}

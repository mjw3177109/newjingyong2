// Optional original-demo checkpoint storage, separate from V2 game saves.
// Callers explicitly provide a Storage-like object; no implicit browser writes.
import {encodeBambooSession, decodeBambooSession} from './bamboo-session-codec.js';

export const BAMBOO_SESSION_STORAGE_KEY = 'newjingyong2:bamboo-session:v1';

function restorePreviousValue(storage, previous) {
  try {
    if (previous === null) storage.removeItem(BAMBOO_SESSION_STORAGE_KEY);
    else storage.setItem(BAMBOO_SESSION_STORAGE_KEY, previous);
    return storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === previous;
  } catch {
    return false;
  }
}

// Detailed contract for startup/UI callers that must distinguish a safe rollback
// from a storage state that may now require recovery. Never claims rollback success
// without an exact readback of the captured value.
export function saveBambooSessionWithResult(storage, session) {
  const encoded = encodeBambooSession(session);
  if (encoded === null) return Object.freeze({status:'invalid_session'});
  if (!storage) return Object.freeze({status:'snapshot_unavailable'});
  let previous;
  try {
    if (typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
      return Object.freeze({status:'snapshot_unavailable'});
    }
    previous = storage.getItem(BAMBOO_SESSION_STORAGE_KEY);
  } catch {
    return Object.freeze({status:'snapshot_unavailable'});
  }

  try {
    storage.setItem(BAMBOO_SESSION_STORAGE_KEY, encoded);
    if (storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === encoded) {
      return Object.freeze({status:'saved'});
    }
  } catch {
    // A Storage adapter can throw after applying a write. Always compensate.
  }

  return Object.freeze({
    status: restorePreviousValue(storage, previous) ? 'rolled_back' : 'rollback_failed'
  });
}

// Backward-compatible boolean facade; callers can migrate to the detailed API
// independently without changing the existing Canvas controls in this PR.
export function saveBambooSession(storage, session) {
  return saveBambooSessionWithResult(storage, session).status === 'saved';
}

export function loadBambooSession(storage) {
  if (!storage) return null;
  try {
    if (typeof storage.getItem !== 'function') return null;
    return decodeBambooSession(storage.getItem(BAMBOO_SESSION_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearBambooSession(storage) {
  if (!storage) return false;
  try {
    if (typeof storage.removeItem !== 'function') return false;
    storage.removeItem(BAMBOO_SESSION_STORAGE_KEY);
    // Some Storage-like adapters silently ignore deletes. Verify removal before
    // allowing callers to reset game state and assume the checkpoint is gone.
    return typeof storage.getItem === 'function' && storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === null;
  } catch {
    return false;
  }
}

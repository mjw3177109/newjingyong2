// Compensating transaction for the two original-demo bamboo recovery keys.
// Web Storage has no multi-key transaction: snapshot, write, verify, compensate.
function restore(storage, key, previous) {
  try {
    if (previous === null) storage.removeItem(key);
    else storage.setItem(key, previous);
  } catch {
    // A storage adapter may apply the mutation and then throw. Verify the
    // resulting state before deciding that compensation failed.
  }
  try {
    return storage.getItem(key) === previous;
  } catch {
    return false;
  }
}

export function commitBambooRecoveryPair(storage, entryRaw, sessionRaw) {
  if (typeof entryRaw !== 'string' || typeof sessionRaw !== 'string' ||
      !entryRaw.length || !sessionRaw.length) {
    return Object.freeze({ status: 'invalid_payload' });
  }
  if (!storage || typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function' ||
      typeof storage.removeItem !== 'function') {
    return Object.freeze({ status: 'snapshot_unavailable' });
  }
  const entryKey = 'newjingyong2:bamboo-entry:v1';
  const sessionKey = 'newjingyong2:bamboo-session:v1';
  if (entryKey === sessionKey) return Object.freeze({ status: 'invalid_keys' });

  let previousEntry, previousSession;
  try {
    previousEntry = storage.getItem(entryKey);
    previousSession = storage.getItem(sessionKey);
  } catch {
    return Object.freeze({ status: 'snapshot_unavailable' });
  }

  let failed = false;
  try {
    storage.setItem(entryKey, entryRaw);
    if (storage.getItem(entryKey) !== entryRaw) failed = true;
    if (!failed) {
      storage.setItem(sessionKey, sessionRaw);
      if (storage.getItem(sessionKey) !== sessionRaw) failed = true;
    }
  } catch { failed = true; }

  if (!failed) return Object.freeze({ status: 'saved' });
  const sessionRestored = restore(storage, sessionKey, previousSession);
  const entryRestored = restore(storage, entryKey, previousEntry);
  return Object.freeze({
    status: sessionRestored && entryRestored ? 'rolled_back' : 'rollback_failed',
    sessionRestored, entryRestored
  });
}

// Original HTML5 demo only. Persist a prepared NPC/quest checkpoint before
// publishing its corresponding in-memory state or event history.
export function commitVerifiedNpcCheckpoint({
  storage, key, expectedRaw, nextRaw, verify
}) {
  if (!storage || (typeof storage !== 'object' && typeof storage !== 'function') ||
      typeof key !== 'string' || key.length === 0 ||
      !(expectedRaw === null || typeof expectedRaw === 'string') ||
      typeof nextRaw !== 'string' || nextRaw.length === 0 ||
      typeof verify !== 'function') return {status:'invalid'};

  try {
    if (verify(nextRaw) !== true) return {status:'invalid'};
  } catch {
    return {status:'invalid'};
  }

  let previous;
  try {
    previous = storage.getItem(key);
  } catch {
    return {status:'unavailable'};
  }
  if (!(previous === null || typeof previous === 'string'))
    return {status:'unavailable'};
  if (previous !== expectedRaw) return {status:'conflict'};

  try {
    storage.setItem(key, nextRaw);
    if (storage.getItem(key) === nextRaw && verify(nextRaw) === true)
      return {status:'saved'};
  } catch {
    // A failed write may still have changed storage; always attempt compensation.
  }

  try {
    if (previous === null) storage.removeItem(key);
    else storage.setItem(key, previous);
    if (storage.getItem(key) === previous) return {status:'rolled_back'};
  } catch {
    // The caller must quarantine input when compensation cannot be verified.
  }
  return {status:'rollback_failed'};
}

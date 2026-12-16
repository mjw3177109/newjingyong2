// Persistent, fail-closed marker for an unrecoverable Bamboo storage transaction.
// This module deliberately provides no automatic clear operation.
export const BAMBOO_QUARANTINE_KEY = 'jianghu-q:bamboo-recovery-quarantine:v1';
const REASONS = new Set(['rollback-failed', 'snapshot-unavailable', 'verification-failed', 'unknown']);

const blocked = reason => Object.freeze({ status: 'blocked', reason, preserveStoredData: true });

export function readBambooRecoveryQuarantine(storage) {
  if (!storage || typeof storage.getItem !== 'function') return blocked('storage-unavailable');
  try {
    const raw = storage.getItem(BAMBOO_QUARANTINE_KEY);
    if (raw === null) return Object.freeze({ status: 'clear', preserveStoredData: true });
    const record = JSON.parse(raw);
    if (!record || record.schema !== 1 || record.quarantined !== true ||
        !REASONS.has(record.reason) || !Number.isSafeInteger(record.createdAt) || record.createdAt < 0) {
      return blocked('invalid-marker');
    }
    return Object.freeze({ status: 'blocked', reason: record.reason, createdAt: record.createdAt, preserveStoredData: true });
  } catch {
    return blocked('storage-read-failed');
  }
}

export function persistBambooRecoveryQuarantine(storage, reason = 'unknown', now = Date.now()) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    return blocked('storage-unavailable');
  }
  if (!REASONS.has(reason) || !Number.isSafeInteger(now) || now < 0) return blocked('invalid-marker-input');
  const record = JSON.stringify({ schema: 1, quarantined: true, reason, createdAt: now });
  try {
    storage.setItem(BAMBOO_QUARANTINE_KEY, record);
    if (storage.getItem(BAMBOO_QUARANTINE_KEY) !== record) return blocked('write-verification-failed');
    return readBambooRecoveryQuarantine(storage);
  } catch {
    return blocked('storage-write-failed');
  }
}

import { encodeSave, safeLoad } from "./game-state.js";

export const INVENTORY_SESSION_KEY = "jianghu-demo-inventory-session-v1";
const LEGACY_SAVE_KEY = "jianghu-demo-v1";

function validateState(state) {
  if (!state || typeof state !== "object") return null;
  try {
    return safeLoad(encodeSave(state));
  } catch {
    return null;
  }
}

export function encodeInventorySession(state) {
  const valid = validateState(state);
  if (!valid) throw new TypeError("invalid inventory session state");
  return JSON.stringify({
    version: 1,
    kind: "inventory-world-session",
    state: JSON.parse(encodeSave(valid))
  });
}

export function decodeInventorySession(raw) {
  try {
    const envelope = JSON.parse(raw);
    if (envelope?.version !== 1 || envelope?.kind !== "inventory-world-session" ||
        envelope?.state?.version !== 2) return null;
    return safeLoad(JSON.stringify(envelope.state));
  } catch {
    return null;
  }
}

export function persistInventorySession(storage, state) {
  if (!storage) throw new TypeError("inventory session storage unavailable");
  storage.setItem(INVENTORY_SESSION_KEY, encodeInventorySession(state));
  return true;
}

export function restoreInventorySession(storage, fallbackState) {
  if (!storage) return validateState(fallbackState);
  try {
    const unified = storage.getItem(INVENTORY_SESSION_KEY);
    if (unified !== null) return decodeInventorySession(unified);
    const legacy = storage.getItem(LEGACY_SAVE_KEY);
    if (legacy === null) return validateState(fallbackState);
    const restored = safeLoad(legacy);
    if (!restored) return validateState(fallbackState);
    try {
      persistInventorySession(storage, restored);
      try { storage.removeItem?.(LEGACY_SAVE_KEY); } catch { /* The unified snapshot remains authoritative. */ }
    } catch {
      // Keep the legacy save readable if migration cannot be committed.
    }
    return restored;
  } catch {
    return validateState(fallbackState);
  }
}

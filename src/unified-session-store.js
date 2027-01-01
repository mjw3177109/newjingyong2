import { safeLoad } from "./game-state.js";
import { isValidDemoCombatSnapshot } from "./combat-system.js";

export const UNIFIED_SESSION_KEY = "jianghu-unified-session-v1";
const QUEST_STAGES = new Set(["not-started", "accepted", "item-found", "completed"]);

function validEnvelope(value) {
  if (!value || value.schemaVersion !== 1 ||
      value.kind !== "jianghu-session-candidate" ||
      !value.inventoryState || typeof value.inventoryState !== "object" ||
      Array.isArray(value.inventoryState) ||
      !value.worldProgress || typeof value.worldProgress !== "object" ||
      !Number.isSafeInteger(value.worldProgress.steps) || value.worldProgress.steps < 0 ||
      typeof value.worldProgress.message !== "string" ||
      !QUEST_STAGES.has(value.worldProgress.questStage)) return false;

  try {
    const canonical = safeLoad(JSON.stringify({ version: 2, state: value.inventoryState }));
    if (!canonical || canonical.herbs !== value.inventoryState.herbs) return false;
    // Combat is an optional state extension, but if present it must be a valid
    // snapshot for the same player/inventory state; never restore it unchecked.
    return canonical.combat == null ||
      isValidDemoCombatSnapshot(canonical, canonical.combat);
  } catch {
    return false;
  }
}

export function encodeUnifiedSession(envelope) {
  let raw;
  try { raw = JSON.stringify(envelope); }
  catch { throw new TypeError("unified session is not serializable"); }
  if (typeof raw !== "string" || !validEnvelope(JSON.parse(raw))) {
    throw new TypeError("invalid unified session envelope");
  }
  return raw;
}

export function decodeUnifiedSession(raw) {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw);
    return validEnvelope(value) ? value : null;
  } catch {
    return null;
  }
}

export function persistUnifiedSession(storage, envelope) {
  if (!storage || typeof storage.setItem !== "function" ||
      typeof storage.getItem !== "function") {
    throw new TypeError("unified session storage unavailable");
  }
  const raw = encodeUnifiedSession(envelope);
  storage.setItem(UNIFIED_SESSION_KEY, raw);
  if (storage.getItem(UNIFIED_SESSION_KEY) !== raw) {
    throw new Error("unified session write could not be verified");
  }
  return true;
}

export function restoreUnifiedSession(storage) {
  if (!storage || typeof storage.getItem !== "function") return null;
  try {
    const raw = storage.getItem(UNIFIED_SESSION_KEY);
    return raw === null ? null : decodeUnifiedSession(raw);
  } catch {
    return null;
  }
}

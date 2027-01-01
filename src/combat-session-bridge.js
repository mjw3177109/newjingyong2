import { persistInventorySession, restoreInventorySession } from "./inventory-session-codec.js";
import { createDemoCombatState, isValidDemoCombatSnapshot, resolveDemoCombatAction } from "./combat-system.js";

function persist(storage, nextState, persistState = persistInventorySession) {
  try {
    persistState(storage, nextState);
    return true;
  } catch {
    return false;
  }
}

export function startCombatSession(storage, state, persistState = persistInventorySession) {
  if (!state || state.combat?.status === "active") return { ok: false, reason: "invalid-state", state };
  const nextState = { ...state, combat: createDemoCombatState() };
  if (!persist(storage, nextState, persistState)) return { ok: false, reason: "storage", state };
  return { ok: true, state: nextState };
}

export function applyCombatSessionAction(storage, state, action, persistState = persistInventorySession) {
  if (!state?.combat) return { ok: false, reason: "no-combat", state };
  const result = resolveDemoCombatAction(state, state.combat, action);
  if (!result) return { ok: false, reason: "invalid-action", state };
  const nextState = { ...result.game, combat: result.combat };
  if (!persist(storage, nextState, persistState)) return { ok: false, reason: "storage", state };
  return { ok: true, state: nextState, damageDealt: result.damageDealt,
    damageTaken: result.damageTaken, outcome: result.outcome };
}

export function restoreCombatSession(storage, fallbackState) {
  const restored = restoreInventorySession(storage, fallbackState);
  if (!restored?.combat) return restored;
  return isValidDemoCombatSnapshot(restored, restored.combat) ? restored : fallbackState;
}

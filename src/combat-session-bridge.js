import { persistInventorySession, restoreInventorySession } from "./inventory-session-codec.js";
import { createDemoCombatState, isValidDemoCombatSnapshot, resolveDemoCombatAction } from "./combat-system.js";

export const DEMO_COMBAT_VICTORY_SILVER = 8;

function persist(storage, nextState, persistState = persistInventorySession) {
  try {
    persistState(storage, nextState);
    return true;
  } catch {
    return false;
  }
}

export function startCombatSession(storage, state, persistState = persistInventorySession) {
  // A terminal encounter remains in the save; restarting would allow reward farming.
  if (!state || state.combat != null) return { ok: false, reason: "invalid-state", state };
  const nextState = { ...state, combat: createDemoCombatState() };
  if (!persist(storage, nextState, persistState)) return { ok: false, reason: "storage", state };
  return { ok: true, state: nextState };
}

export function applyCombatSessionAction(storage, state, action, persistState = persistInventorySession) {
  if (!state?.combat) return { ok: false, reason: "no-combat", state };
  const result = resolveDemoCombatAction(state, state.combat, action);
  if (!result) return { ok: false, reason: "invalid-action", state };
  // Commit the reward marker and silver in the same unified-session write as the final turn.
  const combat = result.outcome === "victory"
    ? { ...result.combat, rewardClaimed: true }
    : result.combat;
  const nextState = {
    ...result.game,
    combat,
    silver: result.outcome === "victory"
      ? result.game.silver + DEMO_COMBAT_VICTORY_SILVER
      : result.game.silver
  };
  if (!persist(storage, nextState, persistState)) return { ok: false, reason: "storage", state };
  return { ok: true, state: nextState, damageDealt: result.damageDealt,
    damageTaken: result.damageTaken, outcome: result.outcome,
    rewardSilver: result.outcome === "victory" ? DEMO_COMBAT_VICTORY_SILVER : 0 };
}

export function restoreCombatSession(storage, fallbackState) {
  const restored = restoreInventorySession(storage, fallbackState);
  if (!restored?.combat) return restored;
  return isValidDemoCombatSnapshot(restored, restored.combat) ? restored : fallbackState;
}

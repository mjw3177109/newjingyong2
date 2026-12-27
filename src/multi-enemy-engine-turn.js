import { resolveEngineMultiEnemyTurn } from './multi-enemy-engine-adapter.js';

// Commit the already-validated combat result to a detached demo-world snapshot.
// This is an in-memory atomic transition only; persistence and rewards remain separate.
export function commitMultiEnemyEngineTurn(engineState, encounter, command) {
  try {
    const result = resolveEngineMultiEnemyTurn(engineState, encounter, command);
    if (!result) return null;
    const nextState = structuredClone(engineState);
    if (!nextState || !nextState.player ||
        !Number.isInteger(nextState.player.hp)) return null;
    nextState.player.hp = result.playerHp;
    return {
      state: nextState,
      encounter: structuredClone(result.encounter),
      outcome: result.outcome,
      damageTaken: result.damageTaken
    };
  } catch {
    return null;
  }
}

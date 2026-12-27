// Transaction boundary between the multi-enemy engine gateway and the single-key world checkpoint.
// The caller publishes returned state only after persistence reports success.
import {
  resolveMultiEnemyEngineAttack,
  resolveMultiEnemyEngineDrink,
  resolveMultiEnemyEngineGuard,
  resolveMultiEnemyEngineFlee
} from './multi-enemy-engine-gateway.js';
import { persistRuntimeCheckpoint } from './multi-enemy-runtime-checkpoint.js';

const TERMINAL = new Set(['victory', 'defeat', 'fled']);

function resolveAction(game, encounter, action) {
  if (!action || typeof action !== 'object') return null;
  switch (action.type) {
    case 'attack':
      return resolveMultiEnemyEngineAttack(game, encounter, action.targetId);
    case 'guard':
      return resolveMultiEnemyEngineGuard(game, encounter);
    case 'drink':
      return resolveMultiEnemyEngineDrink(game, encounter);
    case 'flee':
      return resolveMultiEnemyEngineFlee(game, encounter);
    default:
      return null;
  }
}

/**
 * Resolve one engine-owned combat action and persist its complete world/battle checkpoint.
 * Returns null on validation or storage failure; callers must leave their in-memory state unchanged.
 */
export function commitMultiEnemyRuntimeAction(storage, checkpoint, action, writers) {
  if (!checkpoint || !checkpoint.game || !checkpoint.encounter) return null;
  const result = resolveAction(checkpoint.game, checkpoint.encounter, action);
  if (!result) return null;

  // Victory, defeat and retreat end the encounter. A continuing turn retains it.
  const encounter = TERMINAL.has(result.outcome) ? null : result.encounter;
  const nextCheckpoint = {
    game: result.state,
    eventHistory: checkpoint.eventHistory ?? {},
    bambooSession: checkpoint.bambooSession ?? null,
    encounter
  };
  if (!persistRuntimeCheckpoint(storage, nextCheckpoint, writers)) return null;

  return Object.freeze({
    outcome: result.outcome,
    checkpoint: nextCheckpoint,
    damageTaken: result.damageTaken,
    healed: result.healed ?? 0
  });
}

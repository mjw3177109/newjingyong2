import { battleTurn, battleTechnique } from './engine.js';
import { resolveMultiEnemyEngineAttack, resolveMultiEnemyEngineGuard, resolveMultiEnemyEngineDrink, resolveMultiEnemyEngineFlee } from './multi-enemy-engine-gateway.js';
import { resolveMultiEnemyEngineTechnique } from './multi-enemy-technique-gateway.js';
import { resolveMultiEnemyEngineAreaTechnique } from './multi-enemy-area-technique-gateway.js';

// One UI-facing command boundary for the original HTML5 demo combat loop.
// The underlying transitions remain engine-owned; this module normalizes their result.
const ACTIONS = new Set(['attack', 'guard', 'drink', 'flee']);

export function dispatchCombatCommand(state, command, progression) {
  if (!state || typeof state !== 'object' || !command ||
      typeof command !== 'object' || Array.isArray(command)) return null;

  // Multi-enemy attack uses an engine-approved encounter and an ID-only target.
  // It is deliberately separate from legacy state.combat, which remains unchanged.
  if (command.type === 'multi-enemy-guard') {
    if (Object.keys(command).length !== 2 ||
        !Object.hasOwn(command, 'encounter')) return null;
    const result = resolveMultiEnemyEngineGuard(state, command.encounter);
    return result ? Object.freeze({ ...result, progression, mode: 'multi-enemy' }) : null;
  }

  if (command.type === 'multi-enemy-drink') {
    if (Object.keys(command).length !== 2 ||
        !Object.hasOwn(command, 'encounter')) return null;
    const result = resolveMultiEnemyEngineDrink(state, command.encounter);
    return result ? Object.freeze({ ...result, progression, mode: 'multi-enemy' }) : null;
  }

  if (command.type === 'multi-enemy-flee') {
    if (Object.keys(command).length !== 2 || !Object.hasOwn(command, 'encounter')) return null;
    const result = resolveMultiEnemyEngineFlee(state, command.encounter);
    return result ? Object.freeze({ ...result, progression, mode: 'multi-enemy' }) : null;
  }

  if (command.type === 'multi-enemy-attack') {
    if (Object.keys(command).length !== 3 ||
        !Object.hasOwn(command, 'encounter') ||
        !Object.hasOwn(command, 'targetId') ||
        typeof command.targetId !== 'string') return null;
    const result = resolveMultiEnemyEngineAttack(state, command.encounter, command.targetId);
    return result ? Object.freeze({ ...result, progression, mode: 'multi-enemy' }) : null;
  }

  if (command.type === 'multi-enemy-area-technique') {
    if (Object.keys(command).length !== 4 ||
        !Object.hasOwn(command, 'encounter') ||
        !Object.hasOwn(command, 'policy') ||
        !Object.hasOwn(command, 'techniqueId') ||
        typeof command.policy !== 'string' ||
        typeof command.techniqueId !== 'string') return null;
    const result = resolveMultiEnemyEngineAreaTechnique(
      state, command.encounter, command.policy, command.techniqueId, progression
    );
    return result ? Object.freeze({ ...result, mode: 'multi-enemy' }) : null;
  }

  if (command.type === 'multi-enemy-technique') {
    if (Object.keys(command).length !== 4 ||
        !Object.hasOwn(command, 'encounter') ||
        !Object.hasOwn(command, 'targetId') ||
        !Object.hasOwn(command, 'techniqueId') ||
        typeof command.targetId !== 'string' ||
        typeof command.techniqueId !== 'string') return null;
    const result = resolveMultiEnemyEngineTechnique(
      state, command.encounter, command.targetId, command.techniqueId, progression
    );
    return result ? Object.freeze({ ...result, mode: 'multi-enemy' }) : null;
  }

  if (!state.combat) return null;

  if (command.type === 'action') {
    if (Object.keys(command).length !== 2 ||
        !Object.hasOwn(command, 'action') ||
        !ACTIONS.has(command.action)) return null;

    const transition = battleTurn(state, command.action);
    if (transition.outcome === 'rejected') return null;
    const next = transition.state;
    if (next === state || next.combat && next.player.hp === state.player.hp &&
        next.combat.enemyHp === state.combat.enemyHp &&
        next.combat.guard === state.combat.guard &&
        next.inventory.length === state.inventory.length) return null;

    return Object.freeze({ state: next, progression, outcome: transition.outcome });
  }

  if (command.type === 'technique') {
    if (Object.keys(command).length !== 2 ||
        !Object.hasOwn(command, 'techniqueId') ||
        typeof command.techniqueId !== 'string') return null;
    const result = battleTechnique(state, progression, command.techniqueId);
    return result ? Object.freeze(result) : null;
  }

  return null;
}

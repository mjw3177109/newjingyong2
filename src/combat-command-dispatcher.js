import { battle, battleTechnique } from './engine.js';

// One UI-facing command boundary for the original HTML5 demo combat loop.
// The underlying transitions remain engine-owned; this module normalizes their result.
const ACTIONS = new Set(['attack', 'guard', 'drink', 'flee']);

export function dispatchCombatCommand(state, command, progression) {
  if (!state?.combat || !command || typeof command !== 'object' || Array.isArray(command)) return null;

  if (command.type === 'action') {
    if (Object.keys(command).length !== 2 ||
        !Object.hasOwn(command, 'action') ||
        !ACTIONS.has(command.action)) return null;

    const next = battle(state, command.action);
    if (next === state || next.combat && next.player.hp === state.player.hp &&
        next.combat.enemyHp === state.combat.enemyHp &&
        next.combat.guard === state.combat.guard &&
        next.inventory.length === state.inventory.length) return null;

    let outcome = 'continue';
    if (!next.combat) {
      if (command.action === 'flee') outcome = 'fled';
      // A completed quest keeps banditBeaten=true during optional rematches.
      // Detect the defeat checkpoint before consulting that persistent quest flag.
      else if (next.player?.hp === 50 && state.player?.hp > 0 &&
               next.player?.x === 5 && next.player?.y === 8) outcome = 'defeat';
      else if (next.flags?.banditBeaten && next.combat === null) outcome = 'victory';
      else outcome = 'ended';
    }
    return Object.freeze({ state: next, progression, outcome });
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

import { attackDamage } from './engine.js';
import { resolveMultiEnemyPlayerTurn } from './multi-enemy-combat-controller.js';

const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

// Adapt the existing demo engine's authoritative player/equipment state to
// the isolated multi-enemy reducer. Damage is derived here, never supplied by UI.
export function resolveEngineMultiEnemyTurn(engineState, encounter, command) {
  if (!engineState || typeof engineState !== 'object' ||
      !engineState.player || !Number.isInteger(engineState.player.hp) ||
      engineState.player.hp < 1 || engineState.player.hp > 9999 ||
      !engineState.equipment || typeof engineState.equipment !== 'object' ||
      !exactKeys(command, command?.type === 'guard' ? ['type'] : ['type', 'targetId']) ||
      (command.type !== 'guard' && command.type !== 'attack') ||
      (command.type === 'attack' &&
       (typeof command.targetId !== 'string' || command.targetId.length === 0))) return null;

  const reducerCommand = command.type === 'guard'
    ? { type: 'guard' }
    : { targetId: command.targetId, damage: attackDamage(engineState) };
  return resolveMultiEnemyPlayerTurn(
    { encounter, playerHp: engineState.player.hp },
    reducerCommand
  );
}

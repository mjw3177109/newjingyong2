import { DEMO_SWORD, attackDamage } from './engine.js';
import { resolveMultiEnemyPlayerTurn } from './multi-enemy-combat-controller.js';

// Read only ordinary data records. Accessors and proxies are rejected so a
// getter cannot change a validated value between the check and the reducer.
function readDataRecord(value, expectedKeys = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) return null;
  const keys = Reflect.ownKeys(value);
  if (keys.some(key => typeof key !== 'string') ||
      (expectedKeys && (keys.length !== expectedKeys.length ||
        expectedKeys.some(key => !keys.includes(key))))) return null;
  const snapshot = {};
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable ||
        !Object.hasOwn(descriptor, 'value') ||
        descriptor.get !== undefined || descriptor.set !== undefined) return null;
    snapshot[key] = descriptor.value;
  }
  return snapshot;
}

function readDenseInventory(value) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return null;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1 || !keys.includes('length')) return null;
  const items = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable ||
        !Object.hasOwn(descriptor, 'value') ||
        descriptor.get !== undefined || descriptor.set !== undefined ||
        typeof descriptor.value !== 'string') return null;
    items.push(descriptor.value);
  }
  return items;
}

// Adapt the existing demo engine's authoritative player/equipment state to
// the isolated multi-enemy reducer. Damage is derived here, never supplied by UI.
export function resolveEngineMultiEnemyTurn(engineState, encounter, command) {
  try {
    const state = readDataRecord(engineState);
    if (!state) return null;
    const player = readDataRecord(state.player, ['x', 'y', 'hp', 'maxHp', 'silver']);
    const equipment = readDataRecord(state.equipment, ['weapon']);
    const inventory = readDenseInventory(state.inventory);
    const commandRecord = readDataRecord(command);
    if (!player || !equipment || !inventory || !commandRecord ||
        !Number.isInteger(player.hp) || player.hp < 1 || player.hp > 9999 ||
        !['attack', 'guard'].includes(commandRecord.type) ||
        (commandRecord.type === 'guard'
          ? Object.keys(commandRecord).length !== 1
          : Object.keys(commandRecord).length !== 2 ||
            typeof commandRecord.targetId !== 'string' ||
            commandRecord.targetId.length === 0)) return null;

    const weapon = equipment.weapon;
    if (weapon !== null &&
        (weapon !== DEMO_SWORD || !inventory.includes(weapon))) return null;

    const damage = attackDamage({ equipment });
    // The pure controller's established attack contract is exactly {targetId, damage}.
    const reducerCommand = commandRecord.type === 'guard'
      ? { type: 'guard' }
      : { targetId: commandRecord.targetId, damage };
    return resolveMultiEnemyPlayerTurn(
      { encounter, playerHp: player.hp },
      reducerCommand
    );
  } catch {
    return null;
  }
}

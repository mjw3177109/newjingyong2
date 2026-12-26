import { DEMO_SWORD, attackDamage } from './engine.js';
import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';
import { resolveMultiEnemyPlayerTurn } from './multi-enemy-combat-controller.js';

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

function readDenseArray(value, readItem) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return null;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1 || !keys.includes('length')) return null;
  const items = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable ||
        !Object.hasOwn(descriptor, 'value') ||
        descriptor.get !== undefined || descriptor.set !== undefined) return null;
    const item = readItem(descriptor.value);
    if (item === null) return null;
    items.push(item);
  }
  return items;
}

function readDenseInventory(value) {
  return readDenseArray(value, item => typeof item === 'string' ? item : null);
}

function readEncounter(value) {
  const record = readDataRecord(value, [
    'version', 'enemies', 'activeEnemyId', 'turnQueue', 'round', 'status'
  ]);
  if (!record) return null;
  const enemies = readDenseArray(record.enemies, enemy => {
    const snapshot = readDataRecord(enemy, ['id', 'name', 'hp', 'maxHp', 'attack']);
    return snapshot;
  });
  const turnQueue = readDenseArray(record.turnQueue, id =>
    typeof id === 'string' ? id : null);
  if (!enemies || !turnQueue) return null;
  const snapshot = { ...record, enemies, turnQueue };
  return isValidMultiEnemyEncounter(snapshot) ? snapshot : null;
}

// Adapt the existing demo engine's authoritative player/equipment state to
// the isolated multi-enemy reducer. All reducer inputs are detached snapshots.
export function resolveEngineMultiEnemyTurn(engineState, encounter, command) {
  try {
    const state = readDataRecord(engineState);
    if (!state) return null;
    const player = readDataRecord(state.player, ['x', 'y', 'hp', 'maxHp', 'silver']);
    const equipment = readDataRecord(state.equipment, ['weapon']);
    const inventory = readDenseInventory(state.inventory);
    const encounterSnapshot = readEncounter(encounter);
    const commandRecord = readDataRecord(command);
    if (!player || !equipment || !inventory || !encounterSnapshot || !commandRecord ||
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
    const reducerCommand = commandRecord.type === 'guard'
      ? { type: 'guard' }
      : { targetId: commandRecord.targetId, damage };
    return resolveMultiEnemyPlayerTurn(
      { encounter: encounterSnapshot, playerHp: player.hp },
      reducerCommand
    );
  } catch {
    return null;
  }
}

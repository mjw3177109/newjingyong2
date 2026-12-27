// Original HTML5 demo encounter model. This is not recovered jin.swf data.
const MAX_ENEMIES = 8;
const ENCOUNTER_VERSION = 1;

const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

function validEnemy(enemy, allowDefeated = false) {
  return exactKeys(enemy, ['id', 'name', 'hp', 'maxHp', 'attack']) &&
    typeof enemy.id === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(enemy.id) &&
    typeof enemy.name === 'string' && enemy.name.length > 0 && enemy.name.length <= 40 &&
    Number.isInteger(enemy.hp) && Number.isInteger(enemy.maxHp) &&
    enemy.maxHp > 0 && enemy.maxHp <= 9999 &&
    enemy.hp >= (allowDefeated ? 0 : 1) && enemy.hp <= enemy.maxHp &&
    Number.isInteger(enemy.attack) && enemy.attack >= 0 && enemy.attack <= 999;
}

function validEncounter(encounter) {
  if (!exactKeys(encounter, ['version', 'enemies', 'activeEnemyId', 'turnQueue', 'round', 'status']) ||
      encounter.version !== ENCOUNTER_VERSION ||
      !Array.isArray(encounter.enemies) || encounter.enemies.length < 1 ||
      encounter.enemies.length > MAX_ENEMIES ||
      !Array.isArray(encounter.turnQueue) ||
      !Number.isInteger(encounter.round) || encounter.round < 1 ||
      !['active', 'victory'].includes(encounter.status)) return false;
  if (!encounter.enemies.every(enemy => validEnemy(enemy, true))) return false;
  const ids = encounter.enemies.map(enemy => enemy.id);
  if (new Set(ids).size !== ids.length) return false;
  const living = encounter.enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.id);
  if (encounter.status === 'victory') {
    return living.length === 0 && encounter.activeEnemyId === null &&
      encounter.turnQueue.length === 0;
  }
  return living.length > 0 && living.includes(encounter.activeEnemyId) &&
    encounter.turnQueue.length === living.length &&
    encounter.turnQueue.every((id, index) => living.includes(id) &&
      encounter.turnQueue.indexOf(id) === index);
}

export function createMultiEnemyEncounter(enemies) {
  if (!Array.isArray(enemies) || enemies.length < 1 || enemies.length > MAX_ENEMIES ||
      !enemies.every(validEnemy)) return null;
  const ids = enemies.map(enemy => enemy.id);
  if (new Set(ids).size !== ids.length) return null;
  return {
    version: ENCOUNTER_VERSION,
    enemies: enemies.map(enemy => ({ ...enemy })),
    activeEnemyId: ids[0],
    turnQueue: [...ids],
    round: 1,
    status: 'active'
  };
}

export function selectMultiEnemyTarget(encounter, targetId) {
  if (!validEncounter(encounter) || encounter.status !== 'active' ||
      typeof targetId !== 'string' ||
      !encounter.enemies.some(enemy => enemy.id === targetId && enemy.hp > 0)) return null;
  return {
    ...encounter,
    enemies: encounter.enemies.map(enemy => ({ ...enemy })),
    turnQueue: [...encounter.turnQueue],
    activeEnemyId: targetId
  };
}

export function resolveMultiEnemyHit(encounter, targetId, damage) {
  if (!validEncounter(encounter) || encounter.status !== 'active' ||
      targetId !== encounter.activeEnemyId ||
      !Number.isInteger(damage) || damage < 1 || damage > 9999) return null;
  const enemies = encounter.enemies.map(enemy => enemy.id === targetId
    ? { ...enemy, hp: Math.max(0, enemy.hp - damage) }
    : { ...enemy });
  const living = enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.id);
  if (living.length === 0) {
    return { ...encounter, enemies, activeEnemyId: null, turnQueue: [], status: 'victory' };
  }
  const remainingQueue = encounter.turnQueue.filter(id => living.includes(id));
  const nextTarget = living.includes(targetId) ? targetId : remainingQueue[0];
  return { ...encounter, enemies, activeEnemyId: nextTarget, turnQueue: remainingQueue };
}

export function isValidMultiEnemyEncounter(encounter) {
  return validEncounter(encounter);
}

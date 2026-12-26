import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Start the next round only after every living enemy has completed its phase.
// Return a detached snapshot so callers can persist it transactionally.
export function beginNextMultiEnemyRound(encounter) {
  if (!isValidMultiEnemyEncounter(encounter) ||
      encounter.status !== 'active' ||
      !Number.isSafeInteger(encounter.round) ||
      encounter.round >= Number.MAX_SAFE_INTEGER) return null;

  const livingIds = encounter.enemies
    .filter(enemy => enemy.hp > 0)
    .map(enemy => enemy.id);
  if (livingIds.length === 0) return null;

  return {
    ...encounter,
    enemies: encounter.enemies.map(enemy => ({ ...enemy })),
    activeEnemyId: livingIds.includes(encounter.activeEnemyId)
      ? encounter.activeEnemyId
      : livingIds[0],
    turnQueue: livingIds,
    round: encounter.round + 1
  };
}

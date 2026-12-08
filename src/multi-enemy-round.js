import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Begin the next round after the caller has completed the enemy phase.
// This resets the living-enemy action queue without mutating the prior snapshot.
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

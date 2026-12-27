import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Deterministic enemy intents; this layer never mutates the encounter.
export function planMultiEnemyEnemyPhase(encounter) {
  if (!isValidMultiEnemyEncounter(encounter) || encounter.status !== 'active') return null;
  const byId = new Map(encounter.enemies.map(enemy => [enemy.id, enemy]));
  return encounter.turnQueue.map(enemyId => {
    const enemy = byId.get(enemyId);
    return Object.freeze({ enemyId, damage: enemy.attack });
  });
}

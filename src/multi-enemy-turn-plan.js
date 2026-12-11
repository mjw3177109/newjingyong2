import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Produce deterministic enemy action intents without mutating combat state.
// The engine/UI integration layer remains responsible for applying player damage.
export function planMultiEnemyEnemyPhase(encounter) {
  if (!isValidMultiEnemyEncounter(encounter) || encounter.status !== 'active') return null;
  const byId = new Map(encounter.enemies.map(enemy => [enemy.id, enemy]));
  return encounter.turnQueue.map(enemyId => {
    const enemy = byId.get(enemyId);
    return Object.freeze({ enemyId, damage: enemy.attack });
  });
}

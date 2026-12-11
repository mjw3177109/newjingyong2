import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Engine-owned target policies for original-demo area techniques.
// UI never supplies an arbitrary target ID list; it selects a bounded policy.
export function resolveMultiEnemyAreaTargets(encounter, policy) {
  if (!isValidMultiEnemyEncounter(encounter) || encounter.status !== 'active') return null;
  const living = encounter.enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.id);
  if (policy === 'all-living') return Object.freeze([...living]);
  if (policy === 'frontline') return Object.freeze(living.slice(0, 2));
  return null;
}

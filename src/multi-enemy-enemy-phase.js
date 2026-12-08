import { planMultiEnemyEnemyPhase } from './multi-enemy-turn-plan.js';

// Resolve a planned enemy phase against the player's current HP.
// Actions are applied in queue order; remaining actions stop once HP reaches zero.
export function resolveMultiEnemyEnemyPhase(encounter, playerHp) {
  if (!Number.isInteger(playerHp) || playerHp < 1 || playerHp > 9999) return null;
  const plan = planMultiEnemyEnemyPhase(encounter);
  if (!plan) return null;
  let hp = playerHp;
  let damageTaken = 0;
  const appliedEnemyIds = [];
  for (const intent of plan) {
    if (hp === 0) break;
    const applied = Math.min(hp, intent.damage);
    hp -= applied;
    damageTaken += applied;
    appliedEnemyIds.push(intent.enemyId);
  }
  return {
    playerHp: hp,
    damageTaken,
    appliedEnemyIds,
    defeated: hp === 0
  };
}

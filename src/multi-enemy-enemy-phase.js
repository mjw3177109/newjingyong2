import { planMultiEnemyEnemyPhase } from './multi-enemy-turn-plan.js';

// Resolve a planned enemy phase against the player's current HP.
// Actions are applied in queue order; remaining actions stop once HP reaches zero.
export function resolveMultiEnemyEnemyPhase(encounter, playerHp, guarding = false) {
  if (!Number.isInteger(playerHp) || playerHp < 1 || playerHp > 9999 || typeof guarding !== 'boolean') return null;
  const plan = planMultiEnemyEnemyPhase(encounter);
  if (!plan) return null;
  let hp = playerHp;
  let damageTaken = 0;
  const appliedEnemyIds = [];
  for (const intent of plan) {
    if (hp === 0) break;
    const incoming = guarding ? Math.ceil(intent.damage / 2) : intent.damage;
    const applied = Math.min(hp, incoming);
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

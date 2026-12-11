import { selectMultiEnemyTarget, resolveMultiEnemyHit } from './multi-enemy-battle.js';
import { resolveMultiEnemyEnemyPhase } from './multi-enemy-enemy-phase.js';
import { beginNextMultiEnemyRound } from './multi-enemy-round.js';

const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

// Resolve one complete player turn in the isolated multi-enemy rules layer.
// The caller supplies already-authorized demo damage; this module owns ordering,
// enemy retaliation, defeat detection, and round advancement.
export function resolveMultiEnemyPlayerTurn(snapshot, command) {
  const guarding = exactKeys(command, ['type']) && command.type === 'guard';
  const drinking = exactKeys(command, ['type']) && command.type === 'drink';
  const attacking = exactKeys(command, ['targetId', 'damage']);
  if (!exactKeys(snapshot, ['encounter', 'playerHp']) ||
      !Number.isInteger(snapshot.playerHp) || snapshot.playerHp < 1 ||
      snapshot.playerHp > 9999 ||
      (!guarding && !drinking && !attacking) ||
      (attacking && (typeof command.targetId !== 'string' ||
       !Number.isInteger(command.damage) || command.damage < 1 || command.damage > 9999))) return null;

  let afterHit = snapshot.encounter;
  if (attacking) {
    const targeted = selectMultiEnemyTarget(snapshot.encounter, command.targetId);
    if (!targeted) return null;
    afterHit = resolveMultiEnemyHit(targeted, command.targetId, command.damage);
    if (!afterHit) return null;
  }

  if (afterHit.status === 'victory') {
    return Object.freeze({
      encounter: afterHit, playerHp: snapshot.playerHp,
      damageTaken: 0, outcome: 'victory'
    });
  }

  const enemyPhase = resolveMultiEnemyEnemyPhase(afterHit, snapshot.playerHp, guarding);
  if (!enemyPhase) return null;
  if (enemyPhase.defeated) {
    return Object.freeze({
      encounter: afterHit, playerHp: 0,
      damageTaken: enemyPhase.damageTaken, outcome: 'defeat'
    });
  }

  const nextEncounter = beginNextMultiEnemyRound(afterHit);
  if (!nextEncounter) return null;
  return Object.freeze({
    encounter: nextEncounter, playerHp: enemyPhase.playerHp,
    damageTaken: enemyPhase.damageTaken, outcome: 'continue'
  });
}

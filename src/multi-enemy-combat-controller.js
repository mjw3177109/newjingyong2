import { selectMultiEnemyTarget, resolveMultiEnemyHit, isValidMultiEnemyEncounter } from './multi-enemy-battle.js';
import { resolveMultiEnemyEnemyPhase } from './multi-enemy-enemy-phase.js';
import { beginNextMultiEnemyRound } from './multi-enemy-round.js';

const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

function finishEngineTurn(encounter, playerHp, guarding = false) {
  // Validate the complete nested encounter before reading status or planning enemy actions.
  if (!isValidMultiEnemyEncounter(encounter) ||
      !Number.isInteger(playerHp) || playerHp < 1 || playerHp > 9999) return null;
  if (encounter.status === 'victory') {
    return Object.freeze({ encounter, playerHp, damageTaken: 0, outcome: 'victory' });
  }
  const enemyPhase = resolveMultiEnemyEnemyPhase(encounter, playerHp, guarding);
  if (!enemyPhase) return null;
  if (enemyPhase.defeated) {
    return Object.freeze({ encounter, playerHp: 0, damageTaken: enemyPhase.damageTaken, outcome: 'defeat' });
  }
  const nextEncounter = beginNextMultiEnemyRound(encounter);
  if (!nextEncounter) return null;
  return Object.freeze({
    encounter: nextEncounter, playerHp: enemyPhase.playerHp,
    damageTaken: enemyPhase.damageTaken, outcome: 'continue'
  });
}

// Pure turn sequencing only. Engine gateway must derive damage from validated game state.
// Potion commands remain rejected until inventory and healing are part of the atomic snapshot.
export function resolveMultiEnemyPlayerTurn(snapshot, command) {
  const guarding = exactKeys(command, ['type']) && command.type === 'guard';
  const attacking = exactKeys(command, ['targetId', 'damage']);
  if (!exactKeys(snapshot, ['encounter', 'playerHp']) ||
      !isValidMultiEnemyEncounter(snapshot.encounter) ||
      !Number.isInteger(snapshot.playerHp) || snapshot.playerHp < 1 || snapshot.playerHp > 9999 ||
      (!guarding && !attacking) ||
      (attacking && (typeof command.targetId !== 'string' ||
       !Number.isInteger(command.damage) || command.damage < 1 || command.damage > 9999))) return null;

  let afterHit = snapshot.encounter;
  if (attacking) {
    const targeted = selectMultiEnemyTarget(snapshot.encounter, command.targetId);
    if (!targeted) return null;
    afterHit = resolveMultiEnemyHit(targeted, command.targetId, command.damage);
    if (!afterHit) return null;
  }
  return finishEngineTurn(afterHit, snapshot.playerHp, guarding);
}

// Internal engine-only continuation for an already validated effect (for example,
// potion healing). The gateway must validate inventory/maxHp and stage consumption
// in the same checkpoint transaction. UI code must never call this API directly.
export function resolveMultiEnemyPlayerTurnAfterEngineEffect(snapshot, enginePlayerHp, maxHp) {
  if (!exactKeys(snapshot, ['encounter', 'playerHp']) ||
      !isValidMultiEnemyEncounter(snapshot.encounter) ||
      !Number.isInteger(snapshot.playerHp) || snapshot.playerHp < 1 || snapshot.playerHp > 9999 ||
      !Number.isInteger(maxHp) || maxHp < 1 || maxHp > 9999 ||
      !Number.isInteger(enginePlayerHp) || enginePlayerHp < snapshot.playerHp || enginePlayerHp > maxHp) return null;
  return finishEngineTurn(snapshot.encounter, enginePlayerHp, false);
}

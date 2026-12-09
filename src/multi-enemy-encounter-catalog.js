import { isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Server/engine-owned roster for the original HTML5 demo.
// UI and save payloads may carry current HP, but cannot invent enemy identity,
// base HP, attack power, or display name.
const APPROVED_ENEMIES = Object.freeze({
  raider_a: Object.freeze({ name: '竹林试炼甲', maxHp: 100, attack: 2 }),
  scout: Object.freeze({ name: '山道斥候', maxHp: 20, attack: 3 })
});

export function isApprovedMultiEnemyEncounter(encounter) {
  if (!isValidMultiEnemyEncounter(encounter)) return false;
  return encounter.enemies.every(enemy => {
    const approved = APPROVED_ENEMIES[enemy.id];
    return Boolean(approved &&
      enemy.name === approved.name &&
      enemy.maxHp === approved.maxHp &&
      enemy.attack === approved.attack);
  });
}

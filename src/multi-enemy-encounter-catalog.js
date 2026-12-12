import { createMultiEnemyEncounter, isValidMultiEnemyEncounter } from './multi-enemy-battle.js';

// Engine-owned roster for the original HTML5 demo. These are not SWF-derived values.
// Roster order is the formation contract: first two are frontline; remaining are rearline.
const APPROVED_ENEMIES = Object.freeze({
  raider_a: Object.freeze({ name: '竹林试炼甲', maxHp: 100, attack: 2 }),
  scout: Object.freeze({ name: '山道斥候', maxHp: 20, attack: 3 }),
  archer: Object.freeze({ name: '林间弓手', maxHp: 36, attack: 4 })
});

export function createApprovedDemoEncounter() {
  return createMultiEnemyEncounter(Object.entries(APPROVED_ENEMIES).map(([id, enemy]) => ({
    id, name: enemy.name, hp: enemy.maxHp, maxHp: enemy.maxHp, attack: enemy.attack
  })));
}

export function isApprovedMultiEnemyEncounter(encounter) {
  if (!isValidMultiEnemyEncounter(encounter)) return false;
  return encounter.enemies.length === Object.keys(APPROVED_ENEMIES).length &&
    encounter.enemies.every((enemy, index) => {
      const approved = Object.entries(APPROVED_ENEMIES)[index];
      return Boolean(approved && enemy.id === approved[0] &&
        enemy.name === approved[1].name && enemy.maxHp === approved[1].maxHp &&
        enemy.attack === approved[1].attack);
    });
}

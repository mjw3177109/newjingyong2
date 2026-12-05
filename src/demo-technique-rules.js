// Original-demo martial technique rules. These values are invented for this HTML5 prototype;
// they are not recovered from jin.swf and are not evidence of source-game balance.
export const DEMO_TECHNIQUES = Object.freeze({
  bamboo_thrust: Object.freeze({
    id: 'bamboo_thrust',
    name: '竹影点穴',
    mpCost: 8,
    power: 4,
    attackScale: 1
  }),
  returning_wind: Object.freeze({
    id: 'returning_wind',
    name: '回风拂柳',
    mpCost: 12,
    power: 0,
    attackScale: 2
  })
});

function validSnapshot(snapshot) {
  return !!snapshot &&
    Number.isSafeInteger(snapshot.playerMp) &&
    snapshot.playerMp >= 0 && snapshot.playerMp <= 999 &&
    Number.isSafeInteger(snapshot.attack) && snapshot.attack > 0 &&
    Number.isSafeInteger(snapshot.weaponBonus) && snapshot.weaponBonus >= 0 &&
    Number.isSafeInteger(snapshot.enemyHp) && snapshot.enemyHp > 0;
}

export function canUseDemoTechnique(snapshot, techniqueId) {
  if (!validSnapshot(snapshot) ||
      typeof techniqueId !== 'string' ||
      !Object.hasOwn(DEMO_TECHNIQUES, techniqueId)) return false;
  const technique = DEMO_TECHNIQUES[techniqueId];
  return snapshot.playerMp >= technique.mpCost;
}

// Pure calculation: callers decide when to commit the returned resource changes.
export function resolveDemoTechnique(snapshot, techniqueId) {
  if (!canUseDemoTechnique(snapshot, techniqueId)) return null;
  const technique = DEMO_TECHNIQUES[techniqueId];
  const rawDamage = (snapshot.attack + snapshot.weaponBonus) *
    technique.attackScale + technique.power;
  const damage = Math.min(snapshot.enemyHp, rawDamage);
  return Object.freeze({
    techniqueId,
    mpCost: technique.mpCost,
    remainingMp: snapshot.playerMp - technique.mpCost,
    damage,
    remainingEnemyHp: snapshot.enemyHp - damage
  });
}

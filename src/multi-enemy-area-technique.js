import { resolveDemoTechnique } from './demo-technique-rules.js';

// Pure calculation for original-demo area techniques.
// The caller supplies engine-resolved living targets, never raw UI-selected IDs.
// MP is evaluated once and deducted once; damage is capped independently per target.
const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

export function resolveMultiEnemyAreaTechnique(snapshot, targets, techniqueId) {
  if (!exactKeys(snapshot, ['playerMp', 'attack', 'weaponBonus']) ||
      !Number.isSafeInteger(snapshot.playerMp) || snapshot.playerMp < 0 ||
      !Number.isSafeInteger(snapshot.attack) || snapshot.attack < 1 ||
      !Number.isSafeInteger(snapshot.weaponBonus) || snapshot.weaponBonus < 0 ||
      !Array.isArray(targets) || targets.length < 1 || targets.length > 8) return null;

  const ids = new Set();
  const results = [];
  let mpCost = null;
  for (const target of targets) {
    if (!exactKeys(target, ['id', 'hp']) ||
        typeof target.id !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(target.id) ||
        ids.has(target.id) || !Number.isSafeInteger(target.hp) || target.hp < 1) return null;
    ids.add(target.id);
    const result = resolveDemoTechnique({
      playerMp: snapshot.playerMp,
      attack: snapshot.attack,
      weaponBonus: snapshot.weaponBonus,
      enemyHp: target.hp
    }, techniqueId);
    if (!result) return null;
    if (mpCost === null) mpCost = result.mpCost;
    results.push(Object.freeze({
      targetId: target.id,
      damage: result.damage,
      remainingHp: result.remainingEnemyHp
    }));
  }

  return Object.freeze({
    techniqueId,
    mpCost,
    remainingMp: snapshot.playerMp - mpCost,
    hits: Object.freeze(results)
  });
}

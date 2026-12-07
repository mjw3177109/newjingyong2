import { castLearnedDemoTechnique } from './demo-technique-progression.js';
import { attackDamage, SAVE_VERSION } from './combat-contract.js';

// Transitional adapter for the current V3 original-demo save schema.
// It remains isolated from battle() and the visible controls until the engine
// owns the technique transition. All technique values are demo-only.
export function applyDemoTechniqueTurn(state, progression, techniqueId) {
  if (!state || state.version !== SAVE_VERSION || !state.combat || !state.player ||
      !Number.isSafeInteger(state.player.hp) ||
      !Number.isSafeInteger(state.player.maxHp) ||
      !Number.isSafeInteger(state.player.mp) ||
      !Number.isSafeInteger(state.player.maxMp) ||
      state.player.mp < 0 || state.player.mp > state.player.maxMp ||
      !Number.isSafeInteger(state.combat.enemyHp) ||
      typeof state.combat.guard !== 'boolean') return null;

  const cast = castLearnedDemoTechnique(progression, {
    playerMp: state.player.mp,
    // attackDamage already includes the equipped demo weapon bonus.
    // Pass zero separately so the rules layer cannot count it twice.
    attack: attackDamage(state),
    weaponBonus: 0,
    enemyHp: state.combat.enemyHp
  }, techniqueId);
  if (!cast) return null;

  const next = structuredClone(state);
  next.player.mp = cast.nextSnapshot.playerMp;
  next.combat.enemyHp = cast.nextSnapshot.enemyHp;
  next.journal = [...(next.journal || [])];
  const name = techniqueId === 'bamboo_thrust' ? '竹影点穴' : '回风拂柳';
  next.journal.unshift(`施展原创演示招式「${name}」，造成 ${cast.result.damage} 点伤害。`);
  next.journal = next.journal.slice(0, 6);

  // A defeated enemy cannot retaliate. The adapter leaves victory flags and
  // quest events to the owning engine so it cannot invent or bypass milestones.
  if (next.combat.enemyHp === 0) {
    next.combat = null;
    return Object.freeze({ state: next, progression: cast.progression, outcome: 'victory' });
  }

  const incoming = next.combat.guard ? 3 : 6;
  next.player.hp = Math.max(0, next.player.hp - incoming);
  next.combat.guard = false;
  next.journal.unshift(`试炼者反击，气血减少 ${incoming}。`);
  next.journal = next.journal.slice(0, 6);
  if (next.player.hp === 0) {
    next.player.hp = 50;
    next.player.x = 5;
    next.player.y = 8;
    next.combat = null;
    next.journal.unshift('气血耗尽，被送回村口，恢复至 50 点。');
    next.journal = next.journal.slice(0, 6);
    return Object.freeze({ state: next, progression: cast.progression, outcome: 'defeat' });
  }
  return Object.freeze({ state: next, progression: cast.progression, outcome: 'continue' });
}

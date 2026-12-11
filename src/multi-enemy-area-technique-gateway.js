import { attackDamage, parseSave } from './engine.js';
import { ACTORS } from './demo-data.js';
import { castLearnedDemoTechnique } from './demo-technique-progression.js';
import { resolveMultiEnemyAreaTargets } from './multi-enemy-area-targets.js';
import { resolveMultiEnemyAreaTechnique } from './multi-enemy-area-technique.js';
import { selectMultiEnemyTarget, resolveMultiEnemyHit } from './multi-enemy-battle.js';
import { resolveMultiEnemyEnemyPhase } from './multi-enemy-enemy-phase.js';
import { beginNextMultiEnemyRound } from './multi-enemy-round.js';
import { createMultiEnemyCombatSave } from './multi-enemy-combat-save.js';
import { isApprovedMultiEnemyEncounter } from './multi-enemy-encounter-catalog.js';

// One engine-owned transaction: derive targets, calculate once, apply every hit,
// then run at most one enemy phase. All values belong to the original HTML5 demo.
export function resolveMultiEnemyEngineAreaTechnique(state, encounter, policy, techniqueId, progression) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      !isApprovedMultiEnemyEncounter(encounter) ||
      typeof policy !== 'string' || typeof techniqueId !== 'string') return null;

  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;

  const targetIds = resolveMultiEnemyAreaTargets(encounter, policy);
  if (!targetIds || targetIds.length < 1) return null;
  const snapshot = {
    playerMp: validated.player.mp,
    attack: attackDamage(validated),
    weaponBonus: 0
  };
  const cast = castLearnedDemoTechnique(progression, {
    ...snapshot,
    enemyHp: encounter.enemies.find(enemy => enemy.hp > 0)?.hp ?? 0
  }, techniqueId);
  if (!cast) return null;
  const calculation = resolveMultiEnemyAreaTechnique(snapshot,
    targetIds.map(id => {
      const enemy = encounter.enemies.find(item => item.id === id);
      return enemy ? { id, hp: enemy.hp } : null;
    }), techniqueId);
  if (!calculation || calculation.mpCost !== cast.result.mpCost) return null;

  let nextEncounter = structuredClone(encounter);
  for (const hit of calculation.hits) {
    if (nextEncounter.status === 'victory') break;
    const selected = selectMultiEnemyTarget(nextEncounter, hit.targetId);
    if (!selected) return null;
    nextEncounter = resolveMultiEnemyHit(selected, hit.targetId, hit.damage);
    if (!nextEncounter) return null;
  }

  let playerHp = validated.player.hp;
  let damageTaken = 0;
  let outcome = 'continue';
  if (nextEncounter.status === 'victory') {
    outcome = 'victory';
  } else {
    const enemyPhase = resolveMultiEnemyEnemyPhase(nextEncounter, playerHp, false);
    if (!enemyPhase) return null;
    playerHp = enemyPhase.playerHp;
    damageTaken = enemyPhase.damageTaken;
    if (enemyPhase.defeated) outcome = 'defeat';
    else {
      nextEncounter = beginNextMultiEnemyRound(nextEncounter);
      if (!nextEncounter) return null;
    }
  }

  const next = structuredClone(validated);
  next.player.mp = calculation.remainingMp;
  next.player.hp = outcome === 'defeat' ? 50 : playerHp;
  if (outcome === 'defeat') {
    next.player.x = 5;
    next.player.y = 8;
  }
  if (outcome === 'victory') {
    const firstVictory = !next.flags.banditBeaten;
    next.flags.banditBeaten = true;
    next.journal.unshift(firstVictory
      ? '范围武功试炼胜利！返回竹隐老人处复命。'
      : '再次范围试炼胜利，不重复发放任务奖励。');
  } else if (outcome === 'defeat') {
    next.journal.unshift('范围武功试炼失败，返回村口并恢复至 50 点气血。');
  } else {
    next.journal.unshift(`施展范围招式「${techniqueId}」，命中 ${calculation.hits.length} 个目标。`);
  }
  next.journal = next.journal.slice(0, 6);
  const save = outcome === 'defeat' ? null : createMultiEnemyCombatSave(next.player.hp, nextEncounter);
  if (outcome !== 'defeat' && !save) return null;

  return Object.freeze({
    state: next, encounter: nextEncounter, save, outcome,
    progression: cast.progression, policy, techniqueId,
    mpCost: calculation.mpCost, damageTaken,
    hits: calculation.hits
  });
}

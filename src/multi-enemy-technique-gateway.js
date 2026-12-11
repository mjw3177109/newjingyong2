import { attackDamage, parseSave } from './engine.js';
import { ACTORS } from './demo-data.js';
import { castLearnedDemoTechnique } from './demo-technique-progression.js';
import { resolveMultiEnemyPlayerTurn } from './multi-enemy-combat-controller.js';
import { createMultiEnemyCombatSave } from './multi-enemy-combat-save.js';
import { isApprovedMultiEnemyEncounter } from './multi-enemy-encounter-catalog.js';

// Original-demo technique against one explicitly selected member of an approved
// multi-enemy encounter. Technique values are not recovered from jin.swf.
export function resolveMultiEnemyEngineTechnique(state, encounter, targetId, techniqueId, progression) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      typeof targetId !== 'string' || typeof techniqueId !== 'string' ||
      !isApprovedMultiEnemyEncounter(encounter)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  const target = encounter.enemies.find(enemy => enemy.id === targetId && enemy.hp > 0);
  if (!target) return null;
  const cast = castLearnedDemoTechnique(progression, {
    playerMp: validated.player.mp,
    attack: attackDamage(validated),
    weaponBonus: 0,
    enemyHp: target.hp
  }, techniqueId);
  if (!cast) return null;
  const turn = resolveMultiEnemyPlayerTurn(
    { encounter, playerHp: validated.player.hp },
    { targetId, damage: cast.result.damage }
  );
  if (!turn) return null;

  const next = structuredClone(validated);
  next.player.mp = cast.nextSnapshot.playerMp;
  next.player.hp = turn.playerHp;
  next.journal.unshift(`施展原创演示招式「${techniqueId}」，命中 ${targetId}，造成 ${cast.result.damage} 点伤害。`);
  if (turn.outcome === 'victory') {
    const firstVictory = !next.flags.banditBeaten;
    next.flags.banditBeaten = true;
    next.journal.unshift(firstVictory ? '多敌人武功试炼胜利！返回竹隐老人处复命。' : '再次试炼胜利，不重复发放任务奖励。');
  } else if (turn.outcome === 'defeat') {
    next.player.hp = 50;
    next.player.x = 5;
    next.player.y = 8;
    next.journal.unshift('多敌人武功试炼失败，返回村口并恢复至 50 点气血。');
  }
  next.journal = next.journal.slice(0, 6);
  const save = turn.outcome === 'defeat' ? null : createMultiEnemyCombatSave(next.player.hp, turn.encounter);
  if (turn.outcome !== 'defeat' && !save) return null;
  return Object.freeze({
    state: next, encounter: turn.encounter, save,
    damageTaken: turn.damageTaken, damageDealt: cast.result.damage,
    mpCost: cast.result.mpCost, progression: cast.progression,
    outcome: turn.outcome
  });
}

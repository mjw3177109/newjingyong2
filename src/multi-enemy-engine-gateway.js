import { attackDamage, parseSave } from './engine.js';
import { ACTORS } from './demo-data.js';
import { resolveMultiEnemyPlayerTurn } from './multi-enemy-combat-controller.js';
import { createMultiEnemyCombatSave } from './multi-enemy-combat-save.js';
import { createApprovedDemoEncounter, isApprovedMultiEnemyEncounter } from './multi-enemy-encounter-catalog.js';

// UI supplies only a target ID. Encounter identities and base stats must match
// the engine-owned demo roster; damage is derived from the validated player state.
export function resolveMultiEnemyEngineAttack(state, encounter, targetId) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      !isApprovedMultiEnemyEncounter(encounter)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  const turn = resolveMultiEnemyPlayerTurn(
    { encounter, playerHp: validated.player.hp },
    { targetId, damage: attackDamage(validated) }
  );
  if (!turn) return null;

  const next = structuredClone(validated);
  next.player.hp = turn.playerHp;
  if (turn.outcome === 'victory') {
    const firstVictory = !next.flags.banditBeaten;
    next.flags.banditBeaten = true;
    next.journal.unshift(firstVictory
      ? '多敌人试炼胜利！返回竹隐老人处复命。'
      : '再次试炼胜利，不重复发放任务奖励。');
    next.journal = next.journal.slice(0, 6);
  } else if (turn.outcome === 'defeat') {
    next.player.hp = 50;
    next.player.x = 5;
    next.player.y = 8;
    next.journal.unshift('多敌人试炼失败，返回村口并恢复至 50 点气血。');
    next.journal = next.journal.slice(0, 6);
  }
  const save = turn.outcome === 'defeat'
    ? null
    : createMultiEnemyCombatSave(next.player.hp, turn.encounter);
  if (turn.outcome !== 'defeat' && !save) return null;
  return Object.freeze({
    state: next, encounter: turn.encounter, save,
    damageTaken: turn.damageTaken, outcome: turn.outcome
  });
}


// Consume one original-demo potion inside the engine-owned multi-enemy turn.
// Healing is applied before retaliation; the engine, not the UI, owns the amount.
export function resolveMultiEnemyEngineDrink(state, encounter) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      !isApprovedMultiEnemyEncounter(encounter)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  const potionIndex = validated.inventory.indexOf('回春散');
  if (potionIndex < 0 || validated.player.hp >= validated.player.maxHp) return null;
  const healed = Math.min(30, validated.player.maxHp - validated.player.hp);
  const turn = resolveMultiEnemyPlayerTurn(
    { encounter, playerHp: validated.player.hp + healed },
    { type: 'drink' }
  );
  if (!turn) return null;

  const next = structuredClone(validated);
  next.inventory.splice(potionIndex, 1);
  next.player.hp = turn.playerHp;
  next.journal.unshift(`群战中使用回春散，恢复 ${healed} 点气血。`);
  if (turn.outcome === 'defeat') {
    next.player.hp = 50;
    next.player.x = 5;
    next.player.y = 8;
    next.journal.unshift('服药后仍被击败，返回村口并恢复至 50 点气血。');
  }
  next.journal = next.journal.slice(0, 6);
  const save = turn.outcome === 'defeat'
    ? null
    : createMultiEnemyCombatSave(next.player.hp, turn.encounter);
  if (turn.outcome !== 'defeat' && !save) return null;
  return Object.freeze({
    state: next, encounter: turn.encounter, save,
    damageTaken: turn.damageTaken, healed, outcome: turn.outcome
  });
}

// Create the encounter inside the engine from a validated game checkpoint.
// The browser requests entry; it never supplies enemy identities or base stats.
export function createMultiEnemyEncounterForState(state) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  return createApprovedDemoEncounter();
}

// Engine-owned guard action for the approved multi-enemy demo encounter.
// The UI supplies no mitigation amount; the enemy-phase rule owns it.
export function resolveMultiEnemyEngineGuard(state, encounter) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      !isApprovedMultiEnemyEncounter(encounter)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  const turn = resolveMultiEnemyPlayerTurn(
    { encounter, playerHp: validated.player.hp },
    { type: 'guard' }
  );
  if (!turn) return null;
  const next = structuredClone(validated);
  next.player.hp = turn.playerHp;
  if (turn.outcome === 'defeat') {
    next.player.hp = 50;
    next.player.x = 5;
    next.player.y = 8;
    next.journal.unshift('多敌人试炼失败，返回村口并恢复至 50 点气血。');
    next.journal = next.journal.slice(0, 6);
  }
  const save = turn.outcome === 'defeat'
    ? null
    : createMultiEnemyCombatSave(next.player.hp, turn.encounter);
  if (turn.outcome !== 'defeat' && !save) return null;
  return Object.freeze({
    state: next, encounter: turn.encounter, save,
    damageTaken: turn.damageTaken, outcome: turn.outcome
  });
}


// Retreat is a terminal, non-turn action: it never runs enemy retaliation.
// The browser must successfully clear the session before committing this result.
export function resolveMultiEnemyEngineFlee(state, encounter) {
  if (!state || typeof state !== 'object' || state.combat !== null ||
      state.dialog !== '' || !['active', 'completed'].includes(state.quest) ||
      !isApprovedMultiEnemyEncounter(encounter)) return null;
  const gate = state.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
  const distance = Math.abs(state.player?.x - gate.x) + Math.abs(state.player?.y - gate.y);
  if (distance !== 1) return null;
  const validated = parseSave(JSON.stringify(state));
  if (!validated || validated.combat !== null || validated.dialog !== '') return null;
  const next = structuredClone(validated);
  next.journal.unshift('已主动撤离群战试炼，未触发敌方反击。');
  next.journal = next.journal.slice(0, 6);
  return Object.freeze({ state: next, encounter: null, save: null, damageTaken: 0, outcome: 'fled' });
}

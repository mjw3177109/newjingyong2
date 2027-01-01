import { equipmentBonuses, validateInventory, useHerb } from "./inventory-system.js";

const MAX_HP = 30;
const BASE_ATTACK = 12;
const ENEMY = Object.freeze({ id: "practice-raider", maxHp: 24, attack: 7 });

function validGameState(game) {
  return Boolean(game && game.player &&
    Number.isInteger(game.player.hp) && game.player.hp >= 0 && game.player.hp <= MAX_HP &&
    validateInventory(game.inventory));
}

function validCombatState(combat) {
  return Boolean(combat && combat.version === 1 &&
    combat.enemy?.id === ENEMY.id &&
    Number.isInteger(combat.enemy.hp) && combat.enemy.hp >= 0 && combat.enemy.hp <= ENEMY.maxHp &&
    combat.enemy.maxHp === ENEMY.maxHp &&
    ["active", "victory", "defeat"].includes(combat.status) &&
    Number.isInteger(combat.turns) && combat.turns >= 0);
}

export function isValidDemoCombatSnapshot(game, combat) {
  if (!validGameState(game) || !validCombatState(combat)) return false;
  // A terminal result can only exist after at least one resolved combat turn.
  if (combat.status !== "active" && combat.turns < 1) return false;
  // A terminal label must agree with both sides' HP. Otherwise a forged or
  // partially-written snapshot could restore a dead enemy as active combat,
  // or report victory/defeat while the corresponding HP contradicts it.
  if (combat.status === "active") {
    return game.player.hp > 0 && combat.enemy.hp > 0;
  }
  if (combat.status === "victory") {
    return game.player.hp > 0 && combat.enemy.hp === 0;
  }
  return game.player.hp === 0 && combat.enemy.hp > 0;
}

export function createDemoCombatState() {
  return Object.freeze({
    version: 1,
    enemy: Object.freeze({ id: ENEMY.id, hp: ENEMY.maxHp, maxHp: ENEMY.maxHp }),
    status: "active",
    turns: 0
  });
}

export function resolveDemoCombatAction(game, combat, action) {
  if (!isValidDemoCombatSnapshot(game, combat) ||
      combat.status !== "active" || !["attack", "herb"].includes(action)) return null;

  let nextGame = game;
  let damageDealt = 0;
  if (action === "attack") {
    damageDealt = BASE_ATTACK + equipmentBonuses(game.inventory).attack;
  } else {
    const healed = useHerb(game.inventory, game.player.hp, MAX_HP);
    if (!healed.ok) return null;
    nextGame = { ...game, player: { ...game.player, hp: healed.hp }, inventory: healed.inventory };
  }

  const enemyHp = action === "attack"
    ? Math.max(0, combat.enemy.hp - damageDealt)
    : combat.enemy.hp;
  const defeated = enemyHp === 0;
  const damageTaken = defeated ? 0 : Math.max(1, ENEMY.attack - equipmentBonuses(nextGame.inventory).defense);
  const playerHp = Math.max(0, nextGame.player.hp - damageTaken);
  const status = defeated ? "victory" : playerHp === 0 ? "defeat" : "active";
  const updatedGame = Object.freeze({ ...nextGame, player: Object.freeze({ ...nextGame.player, hp: playerHp }) });
  const updatedCombat = Object.freeze({
    version: 1,
    enemy: Object.freeze({ id: ENEMY.id, hp: enemyHp, maxHp: ENEMY.maxHp }),
    status,
    turns: combat.turns + 1
  });
  return Object.freeze({ game: updatedGame, combat: updatedCombat, damageDealt, damageTaken, outcome: status });
}

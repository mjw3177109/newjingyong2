import { equipmentBonuses, validateInventory, useHerb } from "./inventory-system.js";

const MAX_HP = 30;
const BASE_ATTACK = 12;
const ENEMY = Object.freeze({ id: "practice-raider", maxHp: 24, attack: 7 });

function validGameState(game) {
  return Boolean(game && game.player &&
    Number.isInteger(game.player.hp) && game.player.hp >= 0 && game.player.hp <= MAX_HP &&
    validateInventory(game.inventory));
}

function validCombatState(game, combat) {
  if (!combat || combat.version !== 1 || combat.enemy?.id !== ENEMY.id ||
      !Number.isInteger(combat.enemy.hp) || combat.enemy.hp < 0 ||
      combat.enemy.hp > ENEMY.maxHp || combat.enemy.maxHp !== ENEMY.maxHp ||
      !["active", "victory", "defeat"].includes(combat.status) ||
      !Number.isInteger(combat.turns) || combat.turns < 0) return false;

  // Both sides' HP must agree with the terminal status. A defeated player
  // cannot resume an active turn, and a defeat snapshot must not leave the
  // player alive. Victory is only possible while the player remains alive.
  if (combat.status === "active") return combat.enemy.hp > 0 && game.player.hp > 0;
  if (combat.status === "victory") return combat.enemy.hp === 0 && game.player.hp > 0;
  return combat.enemy.hp > 0 && game.player.hp === 0;
}

export function createDemoCombatState() {
  return Object.freeze({
    version: 1,
    enemy: Object.freeze({ id: ENEMY.id, hp: ENEMY.maxHp, maxHp: ENEMY.maxHp }),
    status: "active",
    turns: 0
  });
}

/**
 * Resolve one original-demo combat action as a pure state transition.
 * Catalog bonuses are authoritative; callers cannot submit damage values.
 * This core is not yet wired to the Canvas UI or World Checkpoint.
 */
export function resolveDemoCombatAction(game, combat, action) {
  if (!validGameState(game) || !validCombatState(game, combat) ||
      combat.status !== "active" || game.player.hp <= 0 ||
      !["attack", "herb"].includes(action)) return null;

  let nextGame = game;
  let damageDealt = 0;
  if (action === "attack") {
    const bonuses = equipmentBonuses(game.inventory);
    damageDealt = BASE_ATTACK + bonuses.attack;
  } else {
    const healed = useHerb(game.inventory, game.player.hp, MAX_HP);
    if (!healed.ok) return null;
    nextGame = {
      ...game,
      player: { ...game.player, hp: healed.hp },
      inventory: healed.inventory
    };
  }

  const enemyHp = action === "attack"
    ? Math.max(0, combat.enemy.hp - damageDealt)
    : combat.enemy.hp;
  const defeated = enemyHp === 0;
  let damageTaken = 0;
  let playerHp = nextGame.player.hp;

  if (!defeated) {
    const defense = equipmentBonuses(nextGame.inventory).defense;
    damageTaken = Math.max(1, ENEMY.attack - defense);
    playerHp = Math.max(0, playerHp - damageTaken);
  }

  const status = defeated ? "victory" : playerHp === 0 ? "defeat" : "active";
  const updatedGame = Object.freeze({
    ...nextGame,
    player: Object.freeze({ ...nextGame.player, hp: playerHp })
  });
  const updatedCombat = Object.freeze({
    version: 1,
    enemy: Object.freeze({ id: ENEMY.id, hp: enemyHp, maxHp: ENEMY.maxHp }),
    status,
    turns: combat.turns + 1
  });

  return Object.freeze({
    game: updatedGame,
    combat: updatedCombat,
    damageDealt,
    damageTaken,
    outcome: status
  });
}

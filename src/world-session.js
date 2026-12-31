import { WORLD } from "./world.js";

const VERSION = 1;
const DEFAULT_KEY = "jianghu-mainline-world-session-v1";
const QUEST_STATES = new Set(["not-started", "accepted", "item-found", "completed"]);

function validWorld(world) {
  return Boolean(world && Number.isInteger(world.x) && Number.isInteger(world.y)
    && world.x >= 0 && world.x < WORLD.width
    && world.y >= 0 && world.y < WORLD.height
    && Number.isInteger(world.steps) && world.steps >= 0);
}

function validInteraction(interaction) {
  return Boolean(interaction && QUEST_STATES.has(interaction.quest)
    && typeof interaction.message === "string");
}

function decode(raw) {
  try {
    const value = JSON.parse(raw);
    if (value?.version !== VERSION || !validWorld(value.world) || !validInteraction(value.interaction)) return null;
    return Object.freeze({
      world: Object.freeze({ ...value.world }),
      interaction: Object.freeze({ ...value.interaction })
    });
  } catch {
    return null;
  }
}

export function createWorldSession(storage, key = DEFAULT_KEY) {
  const usable = storage && typeof storage.getItem === "function" && typeof storage.setItem === "function";
  return Object.freeze({
    restore() {
      if (!usable) return null;
      try {
        const raw = storage.getItem(key);
        return raw === null ? null : decode(raw);
      } catch {
        return null;
      }
    },
    save(world, interaction) {
      if (!usable || !validWorld(world) || !validInteraction(interaction)) return false;
      try {
        const raw = JSON.stringify({ version: VERSION, world, interaction });
        storage.setItem(key, raw);
        return storage.getItem(key) === raw;
      } catch {
        return false;
      }
    }
  });
}

export { DEFAULT_KEY as WORLD_SESSION_KEY };

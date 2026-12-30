import { createWorldState, WORLD } from "./world.js";
import { createInteractionState } from "./interaction.js";
import { restoreQuestCheckpoint } from "./quest-checkpoint.js";
import { restoreWorldCheckpoint } from "./world-checkpoint.js";

export const SESSION_CHECKPOINT_KEY = "jianghu-demo-session-v1";
const LEGACY_CHECKPOINT_KEYS = ["jianghu-demo-world-v1", "jianghu-demo-quest-v1"];
const VALID_QUESTS = new Set(["not-started", "accepted", "item-found", "completed"]);

function initialSession() {
  return { world: createWorldState(), interaction: createInteractionState() };
}

function validWorld(value) {
  return value && Number.isInteger(value.x) && value.x >= 0 && value.x < WORLD.width &&
    Number.isInteger(value.y) && value.y >= 0 && value.y < WORLD.height &&
    Number.isSafeInteger(value.steps) && value.steps >= 0;
}

export function restoreSessionCheckpoint(storage) {
  if (!storage) return initialSession();
  try {
    const raw = storage.getItem(SESSION_CHECKPOINT_KEY);
    if (raw === null) {
      // Read legacy demo keys, then migrate them with one atomic unified write.
      const legacy = {
        world: restoreWorldCheckpoint(storage),
        interaction: restoreQuestCheckpoint(storage)
      };
      try {
        persistSessionCheckpoint(storage, legacy.world, legacy.interaction);
        // The unified checkpoint is now authoritative. Remove stale legacy keys
        // so they cannot be resurrected if the unified key is later cleared.
        for (const key of LEGACY_CHECKPOINT_KEYS) {
          try { storage.removeItem?.(key); } catch { /* Cleanup is best-effort after commit. */ }
        }
      } catch {
        // Keep the readable legacy state if storage rejects the migration write.
      }
      return legacy;
    }
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !validWorld(value.world) || !VALID_QUESTS.has(value.quest)) {
      return initialSession();
    }
    const messages = {
      "not-started": "靠近茶摊行脚客后按“交互”。",
      accepted: "行脚客提醒：行囊还在村道东南侧。",
      "item-found": "你拾起了遗落的行囊。回去交还给行脚客吧。",
      completed: "行囊已交还。行脚客向你道谢：这趟小差事办妥了。"
    };
    return {
      world: { x: value.world.x, y: value.world.y, steps: value.world.steps },
      interaction: Object.freeze({ quest: value.quest, message: messages[value.quest] })
    };
  } catch {
    return initialSession();
  }
}

export function persistSessionCheckpoint(storage, world, interaction) {
  if (!storage || !validWorld(world) || !VALID_QUESTS.has(interaction?.quest)) {
    throw new TypeError("session checkpoint unavailable or invalid");
  }
  // One localStorage write commits position and quest together.
  storage.setItem(SESSION_CHECKPOINT_KEY, JSON.stringify({
    version: 1,
    world: { x: world.x, y: world.y, steps: world.steps },
    quest: interaction.quest
  }));
  return true;
}

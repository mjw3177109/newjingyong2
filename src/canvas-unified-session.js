import { restoreCombatSession } from "./combat-session-bridge.js";
import {
  UNIFIED_SESSION_KEY,
  persistUnifiedSession,
  restoreUnifiedSession
} from "./unified-session-store.js";

const QUEST_TO_STAGE = Object.freeze({
  unstarted: "not-started",
  active: "accepted",
  completed: "completed"
});
const STAGE_TO_QUEST = Object.freeze({
  "not-started": "unstarted",
  accepted: "active",
  "item-found": "active",
  completed: "completed"
});

function envelopeFor(state, worldProgress) {
  const questStage = state.quest === "active" &&
    worldProgress.questStage === "item-found"
    ? "item-found"
    : QUEST_TO_STAGE[state.quest];
  if (!questStage) throw new TypeError("unsupported quest state");
  return {
    schemaVersion: 1,
    kind: "jianghu-session-candidate",
    inventoryState: state,
    worldProgress: {
      steps: worldProgress.steps,
      message: state.message,
      questStage
    }
  };
}

/**
 * Runtime adapter for the Canvas demo. The unified key becomes authoritative
 * after a verified write. Legacy inventory data is read only when the unified
 * key is absent; it is never deleted during migration.
 */
export function createCanvasUnifiedSession(storage, fallbackState) {
  let currentState = fallbackState;
  let worldProgress = {
    steps: 0,
    message: fallbackState.message,
    questStage: QUEST_TO_STAGE[fallbackState.quest]
  };

  function persist(nextStateOrStorage, maybeNextState) {
    const nextState = maybeNextState ?? nextStateOrStorage;
    const moved = currentState &&
      (currentState.player.x !== nextState.player.x ||
       currentState.player.y !== nextState.player.y);
    const nextProgress = {
      steps: worldProgress.steps + (moved ? 1 : 0),
      message: nextState.message,
      questStage: nextState.quest === "active" &&
        worldProgress.questStage === "item-found"
        ? "item-found"
        : QUEST_TO_STAGE[nextState.quest]
    };
    persistUnifiedSession(storage, envelopeFor(nextState, nextProgress));
    currentState = nextState;
    worldProgress = nextProgress;
    return true;
  }

  function restore() {
    if (!storage || typeof storage.getItem !== "function") {
      currentState = fallbackState;
      return fallbackState;
    }
    const raw = storage.getItem(UNIFIED_SESSION_KEY);
    if (raw !== null) {
      const envelope = restoreUnifiedSession(storage);
      if (!envelope) return fallbackState;
      const quest = STAGE_TO_QUEST[envelope.worldProgress.questStage];
      if (!quest || quest !== envelope.inventoryState.quest) return fallbackState;
      // worldProgress.message is the validated presentation checkpoint; the
      // canonical inventory decoder may omit this UI-only field from inventoryState.
      currentState = { ...envelope.inventoryState, message: envelope.worldProgress.message };
      worldProgress = envelope.worldProgress;
      return currentState;
    }

    const legacy = restoreCombatSession(storage, fallbackState);
    if (!legacy) return fallbackState;
    const initialProgress = {
      steps: 0,
      message: legacy.message,
      questStage: QUEST_TO_STAGE[legacy.quest]
    };
    persistUnifiedSession(storage, envelopeFor(legacy, initialProgress));
    currentState = legacy;
    worldProgress = initialProgress;
    return currentState;
  }

  return Object.freeze({
    persist,
    restore,
    getWorldProgress: () => ({ ...worldProgress })
  });
}

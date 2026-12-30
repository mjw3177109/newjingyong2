import { createInteractionState } from "./interaction.js";

export const QUEST_CHECKPOINT_KEY = "jianghu-demo-quest-v1";
const VALID_QUESTS = new Set(["not-started", "accepted", "item-found", "completed"]);

function stateForQuest(quest) {
  const messages = {
    "not-started": "靠近茶摊行脚客后按“交互”。",
    accepted: "行脚客提醒：行囊还在村道东南侧。",
    "item-found": "你拾起了遗落的行囊。回去交还给行脚客吧。",
    completed: "行囊已交还。行脚客向你道谢：这趟小差事办妥了。"
  };
  return Object.freeze({ quest, message: messages[quest] });
}

export function restoreQuestCheckpoint(storage) {
  if (!storage) return createInteractionState();
  try {
    const raw = storage.getItem(QUEST_CHECKPOINT_KEY);
    if (raw === null) return createInteractionState();
    const checkpoint = JSON.parse(raw);
    if (checkpoint?.version !== 1 || !VALID_QUESTS.has(checkpoint.quest)) {
      return createInteractionState();
    }
    return stateForQuest(checkpoint.quest);
  } catch {
    return createInteractionState();
  }
}

export function persistQuestCheckpoint(storage, state) {
  if (!storage || !VALID_QUESTS.has(state?.quest)) {
    throw new TypeError("quest checkpoint unavailable or invalid");
  }
  storage.setItem(QUEST_CHECKPOINT_KEY, JSON.stringify({
    version: 1,
    quest: state.quest
  }));
  return true;
}

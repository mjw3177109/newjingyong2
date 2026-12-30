export const DEMO_NPC = Object.freeze({ x: 7, y: 1, name: "茶摊行脚客" });
export const DEMO_ITEM = Object.freeze({ x: 4, y: 4, name: "遗落的行囊" });

export function createInteractionState() {
  return Object.freeze({ quest: "not-started", message: "靠近茶摊行脚客后按“交互”。" });
}

export function interactWorld(state, position) {
  if (!state || !position || !Number.isInteger(position.x) || !Number.isInteger(position.y)) {
    throw new TypeError("invalid interaction input");
  }
  const nearNpc = Math.abs(position.x - DEMO_NPC.x) + Math.abs(position.y - DEMO_NPC.y) <= 1;
  if (nearNpc) {
    if (state.quest === "not-started") {
      return Object.freeze({ quest: "accepted", message: "行脚客托你找回遗落的行囊。它落在村道东南侧。" });
    }
    if (state.quest === "item-found") {
      return Object.freeze({ quest: "completed", message: "行囊已交还。行脚客向你道谢：这趟小差事办妥了。" });
    }
    if (state.quest === "completed") {
      return Object.freeze({ ...state, message: "行脚客笑着向你点头。" });
    }
    return Object.freeze({ ...state, message: "行脚客提醒：行囊还在村道东南侧。" });
  }
  if (position.x === DEMO_ITEM.x && position.y === DEMO_ITEM.y) {
    if (state.quest === "accepted") {
      return Object.freeze({ quest: "item-found", message: "你拾起了遗落的行囊。回去交还给行脚客吧。" });
    }
    if (state.quest === "item-found" || state.quest === "completed") {
      return Object.freeze({ ...state, message: "这里已经没有其他遗落物品。" });
    }
  }
  return Object.freeze({ ...state, message: "附近没有可交互的对象。" });
}

import { emptyInventory, validateInventory, addItem } from "./inventory-system.js";
import { isValidDemoCombatSnapshot } from "./combat-system.js";

export const WORLD = Object.freeze({
  width: 10,
  height: 6,
  npc: Object.freeze({ x: 7, y: 2 }),
  blocked: Object.freeze(["4,1", "4,2", "4,3", "2,4", "3,4", "6,4"])
});

export function initialState() {
  return {
    player: { x: 1, y: 2, hp: 30 },
    silver: 12,
    herbs: 1,
    inventory: emptyInventory(),
    combat: null,
    metKeeper: false,
    quest: "unstarted",
    message: "欢迎来到青篁村。"
  };
}

export function move(state, dx, dy) {
  if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return state;
  const x = state.player.x + dx, y = state.player.y + dy;
  if (x < 0 || y < 0 || x >= WORLD.width || y >= WORLD.height || WORLD.blocked.includes(`${x},${y}`)) return state;
  return { ...state, player: { ...state.player, x, y }, message: "你沿着村中石径前行。" };
}

export function interact(state) {
  const near = Math.abs(state.player.x - WORLD.npc.x) + Math.abs(state.player.y - WORLD.npc.y) <= 1;
  if (!near) return { ...state, message: "附近没有可以交谈的人。" };
  if (!state.metKeeper) return { ...state, metKeeper: true, quest: "active", message: "守村人：近来山道不太平，替我寻回遗落的药篓吧。（原创演示委托）" };
  if (state.quest === "active") return { ...state, message: "守村人：药篓还没有找到，沿村道再看看。" };
  return { ...state, message: "守村人：多谢少侠，江湖路远，保重。" };
}

export function collectHerb(state) {
  if (state.player.x !== 8 || state.player.y !== 4 || state.quest !== "active") return state;
  const inventory = addItem(state.inventory, "herb", 1);
  if (inventory === state.inventory) return { ...state, message: "行囊已满，无法收下药草；委托进度未改变。" };
  return { ...state, inventory, herbs: state.herbs + 1, quest: "completed", silver: state.silver + 5, message: "你找回了药篓，获得止血草与 5 两银子。（原创演示奖励）" };
}

export function safeLoad(raw) {
  try {
    const value = JSON.parse(raw), s = value?.state, p = s?.player;
    if (![1, 2].includes(value?.version) || !s || !p ||
        !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.x >= WORLD.width ||
        p.y < 0 || p.y >= WORLD.height || !Number.isInteger(p.hp) || p.hp < 0 || p.hp > 30 ||
        WORLD.blocked.includes(`${p.x},${p.y}`) || !Number.isInteger(s.herbs) || s.herbs < 0 ||
        !Number.isInteger(s.silver) || s.silver < 0 || typeof s.metKeeper !== "boolean" ||
        !["unstarted", "active", "completed"].includes(s.quest) ||
        (s.quest === "unstarted") !== (!s.metKeeper) || typeof s.message !== "string") return null;

    let inventory;
    if (value.version === 1) {
      if (s.herbs > 99) return null;
      inventory = { items: { herb: s.herbs }, equipment: { weapon: null, armor: null } };
    } else inventory = s.inventory;
    if (!validateInventory(inventory)) return null;

    const combat = s.combat ?? null;
    if (combat !== null && !isValidDemoCombatSnapshot({ ...s, inventory }, combat)) return null;
    return { ...s, herbs: inventory.items.herb ?? 0, inventory, combat };
  } catch {
    return null;
  }
}

export function encodeSave(state) {
  return JSON.stringify({ version: 2, state });
}

export function persistSave(storage, state, key = "jianghu-demo-v1") {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    storage.setItem(key, encodeSave(state));
    return true;
  } catch {
    return false;
  }
}

export const WORLD = Object.freeze({ width: 10, height: 6, npc: Object.freeze({ x: 7, y: 2 }), blocked: Object.freeze(["4,1", "4,2", "4,3", "2,4", "3,4", "6,4"]) });
export function initialState() {
  return { player: { x: 1, y: 2, hp: 30 }, silver: 12, herbs: 1, metKeeper: false, quest: "unstarted", message: "欢迎来到青篁村。" };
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
  return { ...state, herbs: state.herbs + 1, quest: "completed", silver: state.silver + 5, message: "你找回了药篓，获得 5 两银子。（原创演示奖励）" };
}
export function safeLoad(raw) {
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !Number.isInteger(value.state?.player?.x) || !Number.isInteger(value.state?.player?.y) || value.state.player.x < 0 || value.state.player.x >= WORLD.width || value.state.player.y < 0 || value.state.player.y >= WORLD.height || !["unstarted", "active", "completed"].includes(value.state.quest) || !Number.isInteger(value.state.herbs) || value.state.herbs < 0 || !Number.isInteger(value.state.silver) || value.state.silver < 0) return null;
    return value.state;
  } catch { return null; }
}
export function encodeSave(state) { return JSON.stringify({ version: 1, state }); }
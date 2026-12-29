import { WORLD, initialState, move, interact, collectHerb, encodeSave, safeLoad } from "./game-state.js";
const canvas = document.querySelector("#world");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
let state = initialState();
const tile = 64;
function paint() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#d8dfbd"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < WORLD.height; y++) for (let x = 0; x < WORLD.width; x++) {
    const px = x * tile, py = y * tile;
    ctx.fillStyle = (x + y) % 2 ? "#c8d8ae" : "#d4dfba"; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    if (WORLD.blocked.includes(`${x},${y}`)) { ctx.fillStyle = "#789078"; ctx.fillRect(px + 5, py + 5, 54, 54); ctx.fillStyle = "#526c5b"; ctx.fillRect(px + 12, py + 14, 40, 36); }
  }
  // Original, code-drawn village keeper and herb basket.
  ctx.fillStyle = "#9a6747"; ctx.fillRect(7 * tile + 17, 2 * tile + 13, 30, 39);
  ctx.fillStyle = "#f0d6a5"; ctx.beginPath(); ctx.arc(7 * tile + 32, 2 * tile + 12, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#496c59"; ctx.fillRect(7 * tile + 15, 2 * tile + 2, 34, 7);
  ctx.fillStyle = "#b47a45"; ctx.fillRect(8 * tile + 17, 4 * tile + 24, 30, 18);
  ctx.fillStyle = "#f2d49a"; ctx.fillRect(8 * tile + 21, 4 * tile + 19, 22, 7);
  // Player marker.
  ctx.fillStyle = "#385c91"; ctx.beginPath(); ctx.arc(state.player.x * tile + 32, state.player.y * tile + 30, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff1cf"; ctx.beginPath(); ctx.arc(state.player.x * tile + 32, state.player.y * tile + 24, 9, 0, Math.PI * 2); ctx.fill();
  $("hp").textContent = `${state.player.hp} / 30`; $("silver").textContent = state.silver; $("herbs").textContent = state.herbs;
  $("objective").textContent = state.quest === "unstarted" ? "与村口守村人交谈。" : state.quest === "active" ? "前往东南角，找回药篓。" : "演示委托已完成。";
  $("message").textContent = state.message; $("status").textContent = state.quest === "completed" ? "委托完成" : state.quest === "active" ? "委托进行中" : "探索中";
}
function step(dx, dy) { state = collectHerb(move(state, dx, dy)); paint(); }
function talk() { state = interact(state); paint(); }
document.addEventListener("keydown", (event) => {
  const keys = { ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1], ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0] };
  const direction = keys[event.key];
  if (direction) { event.preventDefault(); step(...direction); }
  else if (event.key.toLowerCase() === "e") { event.preventDefault(); talk(); }
});
canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * WORLD.width);
  const y = Math.floor((event.clientY - rect.top) / rect.height * WORLD.height);
  const dx = x - state.player.x, dy = y - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) step(dx, dy);
});
$("talk").addEventListener("click", talk);
$("save").addEventListener("click", () => { try { localStorage.setItem("jianghu-demo-v1", encodeSave(state)); state.message = "进度已保存到本机浏览器。"; } catch { state.message = "浏览器存储不可用，保存失败。"; } paint(); });
$("load").addEventListener("click", () => { try { const raw = localStorage.getItem("jianghu-demo-v1"); const loaded = raw && safeLoad(raw); if (loaded) state = loaded; else state.message = "没有有效的演示存档。"; } catch { state.message = "浏览器存储不可用，读取失败。"; } paint(); });
$("reset").addEventListener("click", () => {
  let cleared = false;
  try { localStorage.removeItem("jianghu-demo-v1"); cleared = true; } catch {}
  state = initialState();
  state.message = cleared ? "进度已重置，存档已清除。" : "游戏已重置，但浏览器存档清除失败。";
  paint();
});
paint();

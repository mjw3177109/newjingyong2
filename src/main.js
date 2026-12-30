import { WORLD, initialState, move, interact, collectHerb, encodeSave, safeLoad, persistSave } from "./game-state.js";
import { ITEM_CATALOG, equipItem, useHerb, equipmentBonuses } from "./inventory-system.js";
import { createDemoCombatState, resolveDemoCombatAction } from "./combat-system.js";

const canvas = document.querySelector("#world"), ctx = canvas.getContext("2d"), $ = id => document.getElementById(id);
let state = initialState();
try {
  const raw = localStorage.getItem("jianghu-demo-v1"), restored = raw && safeLoad(raw);
  if (restored) state = restored;
} catch { /* Storage may be unavailable; keep a fresh playable state. */ }
const tile = 64;

function paint() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#d8dfbd"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < WORLD.height; y++) for (let x = 0; x < WORLD.width; x++) {
    const px = x * tile, py = y * tile;
    ctx.fillStyle = (x + y) % 2 ? "#c8d8ae" : "#d4dfba";
    ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    if (WORLD.blocked.includes(`${x},${y}`)) {
      ctx.fillStyle = "#789078"; ctx.fillRect(px + 5, py + 5, 54, 54);
      ctx.fillStyle = "#526c5b"; ctx.fillRect(px + 12, py + 14, 40, 36);
    }
  }
  ctx.fillStyle = "#9a6747"; ctx.fillRect(7 * tile + 17, 2 * tile + 13, 30, 39);
  ctx.fillStyle = "#f0d6a5"; ctx.beginPath(); ctx.arc(7 * tile + 32, 2 * tile + 12, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#496c59"; ctx.fillRect(7 * tile + 15, 2 * tile + 2, 34, 7);
  ctx.fillStyle = "#b47a45"; ctx.fillRect(8 * tile + 17, 4 * tile + 24, 30, 18);
  ctx.fillStyle = "#f2d49a"; ctx.fillRect(8 * tile + 21, 4 * tile + 19, 22, 7);
  ctx.fillStyle = "#385c91"; ctx.beginPath(); ctx.arc(state.player.x * tile + 32, state.player.y * tile + 30, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff1cf"; ctx.beginPath(); ctx.arc(state.player.x * tile + 32, state.player.y * tile + 24, 9, 0, Math.PI * 2); ctx.fill();

  const bonus = equipmentBonuses(state.inventory), active = state.combat?.status === "active";
  $("hp").textContent = `${state.player.hp} / 30`;
  $("silver").textContent = state.silver;
  $("herbs").textContent = state.inventory.items.herb ?? 0;
  $("objective").textContent = state.quest === "unstarted" ? "与村口守村人交谈。" : state.quest === "active" ? "前往东南角，找回药篓。" : "演示委托已完成。";
  $("inventory-items").textContent = Object.entries(state.inventory.items).filter(([, n]) => n > 0).map(([id, n]) => `${ITEM_CATALOG[id].name} × ${n}`).join("、") || "空";
  $("equipment").textContent = `武器：${state.inventory.equipment.weapon ? ITEM_CATALOG[state.inventory.equipment.weapon].name : "无"}；防具：${state.inventory.equipment.armor ? ITEM_CATALOG[state.inventory.equipment.armor].name : "无"}`;
  $("bonuses").textContent = `攻击 +${bonus.attack} · 防御 +${bonus.defense}`;
  $("use-herb").disabled = active || (state.inventory.items.herb ?? 0) < 1 || state.player.hp >= 30;
  $("combat-enemy-hp").textContent = state.combat ? `${state.combat.enemy.hp} / ${state.combat.enemy.maxHp}` : "尚未遭遇";
  $("combat-status").textContent = !state.combat ? "未开始" : state.combat.status === "active" ? `交手中 · 第 ${state.combat.turns + 1} 回合` : state.combat.status === "victory" ? "胜利" : "落败";
  $("start-combat").disabled = active || state.player.hp <= 0;
  $("combat-attack").disabled = !active;
  $("combat-herb").disabled = !active || (state.inventory.items.herb ?? 0) < 1 || state.player.hp >= 30;
  $("message").textContent = state.message;
  $("status").textContent = active ? "战斗中" : state.combat?.status === "victory" ? "战斗胜利" : state.combat?.status === "defeat" ? "战斗落败" : state.quest === "completed" ? "委托完成" : state.quest === "active" ? "委托进行中" : "探索中";
}

function step(dx, dy) {
  if (state.combat?.status === "active") { state.message = "交战中无法离开，请先结束战斗。"; paint(); return; }
  state = collectHerb(move(state, dx, dy)); paint();
}
function talk() {
  if (state.combat?.status === "active") { state.message = "交战中无法交谈。"; paint(); return; }
  state = interact(state); paint();
}
function equip(id) {
  if (state.combat?.status === "active") { state.message = "交战中无法更换装备。"; paint(); return; }
  const result = equipItem(state.inventory, id);
  state = { ...state, inventory: result.inventory, message: result.ok ? `已装备${ITEM_CATALOG[id].name}。` : "无法装备：请检查行囊数量或装备槽。" };
  paint();
}
function drinkHerb() {
  if (state.combat?.status === "active") { state.message = "请使用战斗中的止血草指令。"; paint(); return; }
  const result = useHerb(state.inventory, state.player.hp, 30);
  if (!result.ok) state.message = "当前无法使用止血草。";
  else state = { ...state, inventory: result.inventory, herbs: result.inventory.items.herb ?? 0, player: { ...state.player, hp: result.hp }, message: "使用止血草，气血恢复。" };
  paint();
}
function commitCombatCheckpoint(nextState, successMessage) {
  let persisted = false;
  try { persisted = persistSave(localStorage, nextState); }
  catch { persisted = false; }
  if (!persisted) {
    state = { ...state, message: "战斗存档写入失败；本次操作未生效。" };
    paint();
    return false;
  }
  state = { ...nextState, message: successMessage };
  paint();
  return true;
}
function startCombat() {
  if (state.player.hp <= 0 || state.combat?.status === "active") return;
  const nextState = { ...state, combat: createDemoCombatState() };
  commitCombatCheckpoint(nextState, "遭遇原创演示山匪！选择攻击或使用止血草。");
}
function combatAction(action) {
  const result = resolveDemoCombatAction(state, state.combat, action);
  if (!result) { state.message = "战斗指令无效，状态未改变。"; paint(); return; }
  const nextState = { ...result.game, combat: result.combat };
  const message = action === "attack"
    ? `造成 ${result.damageDealt} 点伤害；受到反击 ${result.damageTaken} 点。结果：${result.outcome}。`
    : `使用止血草；受到反击 ${result.damageTaken} 点。结果：${result.outcome}。`;
  commitCombatCheckpoint(nextState, message);
}

document.addEventListener("keydown", event => {
  const keys = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }, dir = keys[event.key];
  if (dir) { event.preventDefault(); step(...dir); }
  else if (event.key.toLowerCase() === "e") { event.preventDefault(); talk(); }
});
canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect(), x = Math.floor((event.clientX - rect.left) / rect.width * WORLD.width), y = Math.floor((event.clientY - rect.top) / rect.height * WORLD.height);
  const dx = x - state.player.x, dy = y - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) step(dx, dy);
});
$("talk").addEventListener("click", talk);
$("equip-bamboo").addEventListener("click", () => equip("bamboo_sword"));
$("equip-iron").addEventListener("click", () => equip("iron_sword"));
$("equip-armor").addEventListener("click", () => equip("cloth_vest"));
$("use-herb").addEventListener("click", drinkHerb);
$("start-combat").addEventListener("click", startCombat);
$("combat-attack").addEventListener("click", () => combatAction("attack"));
$("combat-herb").addEventListener("click", () => combatAction("herb"));
$("save").addEventListener("click", () => {
  try { localStorage.setItem("jianghu-demo-v1", encodeSave(state)); state.message = "进度已保存到本机浏览器（含战斗状态）。"; }
  catch { state.message = "浏览器存储不可用，保存失败。"; }
  paint();
});
$("load").addEventListener("click", () => {
  try {
    const raw = localStorage.getItem("jianghu-demo-v1"), loaded = raw && safeLoad(raw);
    if (loaded) state = loaded; else state.message = "没有有效的演示存档。";
  } catch { state.message = "浏览器存储不可用，读取失败。"; }
  paint();
});
$("reset").addEventListener("click", () => { state = initialState(); paint(); });
paint();

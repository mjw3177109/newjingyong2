import { WORLD, initialState, move, interact, collectHerb } from "./game-state.js";
import { ITEM_CATALOG, equipItem, useHerb, equipmentBonuses } from "./inventory-system.js";
import { persistInventorySession } from "./inventory-session-codec.js";
import { startCombatSession, applyCombatSessionAction, restoreCombatSession } from "./combat-session-bridge.js";

const canvas = document.querySelector("#world");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
let storage = null;
try { storage = window.localStorage; } catch { /* Browser policy may deny storage access. */ }
let state = initialState();
try {
  const restored = restoreCombatSession(storage, state);
  if (restored) state = restored;
  else state = { ...state, message: "存档无效，已使用新的演示状态。" };
} catch {
  state = { ...state, message: "存档读取失败，已使用新的演示状态。" };
}

const tile = 64;
function paint() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#d8dfbd";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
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

  const bonus = equipmentBonuses(state.inventory);
  $("hp").textContent = `${state.player.hp} / 30`;
  $("silver").textContent = state.silver;
  $("herbs").textContent = state.inventory.items.herb ?? 0;
  $("objective").textContent = state.quest === "unstarted" ? "与村口守村人交谈。" : state.quest === "active" ? "前往东南角，找回药篓。" : "演示委托已完成。";
  $("inventory-items").textContent = Object.entries(state.inventory.items).filter(([, n]) => n > 0).map(([id, n]) => `${ITEM_CATALOG[id].name} × ${n}`).join("、") || "空";
  $("equipment").textContent = `武器：${state.inventory.equipment.weapon ? ITEM_CATALOG[state.inventory.equipment.weapon].name : "无"}；防具：${state.inventory.equipment.armor ? ITEM_CATALOG[state.inventory.equipment.armor].name : "无"}`;
  $("bonuses").textContent = `攻击 +${bonus.attack} · 防御 +${bonus.defense}`;
  const inCombat = state.combat?.status === "active";
  $("use-herb").disabled = inCombat || (state.inventory.items.herb ?? 0) < 1 || state.player.hp >= 30;
  $("message").textContent = state.message;
  $("status").textContent = state.quest === "completed" ? "委托完成" : state.quest === "active" ? "委托进行中" : "探索中";

  const combat = state.combat;
  $("combat-status").textContent = !combat ? "尚未开始" :
    combat.status === "active" ? `交手中 · 第 ${combat.turns} 回合` :
    combat.status === "victory" ? "胜利 · 战斗已结束" : "落败 · 战斗已结束";
  $("combat-enemy").textContent = combat ? `山道匪徒：${combat.enemy.hp} / ${combat.enemy.maxHp} 气血` : "山道匪徒：未遭遇";
  const inCombat = combat?.status === "active";
  $("talk").disabled = inCombat;
  $("equip-bamboo").disabled = inCombat;
  $("equip-iron").disabled = inCombat;
  $("equip-armor").disabled = inCombat;
  $("combat-start").disabled = inCombat;
  $("combat-attack").disabled = combat?.status !== "active";
  $("combat-herb").disabled = combat?.status !== "active" || (state.inventory.items.herb ?? 0) < 1 || state.player.hp >= 30;
}

function commit(next, failureMessage = "存档失败：本次操作未生效，请检查浏览器存储权限。") {
  try {
    persistInventorySession(storage, next);
    state = next;
    return true;
  } catch {
    state = { ...state, message: failureMessage };
    return false;
  }
}
function step(dx, dy) {
  if (state.combat?.status === "active") { state = { ...state, message: "战斗中无法移动，必须先结束当前遭遇。" }; paint(); return; }
  const next = collectHerb(move(state, dx, dy));
  if (next !== state) commit(next);
  paint();
}
function talk() {
  if (state.combat?.status === "active") { state = { ...state, message: "战斗中无法交谈。" }; paint(); return; }
  const next = interact(state);
  if (next !== state) commit(next);
  paint();
}
function equip(id) {
  if (state.combat?.status === "active") { state = { ...state, message: "战斗中无法更换装备。" }; paint(); return; }
  const result = equipItem(state.inventory, id);
  if (!result.ok) state = { ...state, message: "无法装备：请检查行囊数量或装备槽。" };
  else commit({ ...state, inventory: result.inventory, message: `已装备${ITEM_CATALOG[id].name}。` });
  paint();
}
function drinkHerb() {
  if (state.combat?.status === "active") { state = { ...state, message: "交手中请使用战斗用药行动。" }; paint(); return; }
  const result = useHerb(state.inventory, state.player.hp, 30);
  if (!result.ok) state = { ...state, message: "当前无法使用止血草。" };
  else commit({ ...state, inventory: result.inventory, herbs: result.inventory.items.herb ?? 0, player: { ...state.player, hp: result.hp }, message: "使用止血草，气血恢复。" });
  paint();
}
function beginCombat() {
  const result = startCombatSession(storage, state);
  if (result.ok) state = { ...result.state, message: "山道匪徒拦住去路！战斗状态已自动保存。" };
  else state = { ...state, message: result.reason === "storage" ? "战斗存档失败：遭遇未开始，请检查浏览器存储。" : "当前无法开始新的遭遇。" };
  paint();
}
function combatAction(action) {
  const result = applyCombatSessionAction(storage, state, action);
  if (!result.ok) {
    state = { ...state, message: result.reason === "storage" ? "战斗存档失败：本回合未生效，已保留上次成功状态。" : "当前无法执行该战斗行动。" };
  } else {
    state = { ...result.state, message: result.outcome === "victory"
      ? "匪徒败退！本次原创演示战斗结束，奖励结算尚未接入。"
      : result.outcome === "defeat" ? "你已力竭，战斗结束。"
      : action === "attack" ? `你造成 ${result.damageDealt} 点伤害，受到 ${result.damageTaken} 点反击。`
      : `你使用止血草，受到 ${result.damageTaken} 点反击。` };
  }
  paint();
}

document.addEventListener("keydown", (event) => {
  const keys = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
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
$("equip-bamboo").addEventListener("click", () => equip("bamboo_sword"));
$("equip-iron").addEventListener("click", () => equip("iron_sword"));
$("equip-armor").addEventListener("click", () => equip("cloth_vest"));
$("use-herb").addEventListener("click", drinkHerb);
$("combat-start").addEventListener("click", beginCombat);
$("combat-attack").addEventListener("click", () => combatAction("attack"));
$("combat-herb").addEventListener("click", () => combatAction("herb"));
$("save").addEventListener("click", () => { commit({ ...state, message: "进度已保存到本机浏览器。" }, "浏览器存储不可用，保存失败。"); paint(); });
$("load").addEventListener("click", () => {
  try {
    const loaded = restoreCombatSession(storage, null);
    if (loaded) state = loaded;
    else state = { ...state, message: "没有有效的演示存档。" };
  } catch { state = { ...state, message: "浏览器存储不可用，读取失败。" }; }
  paint();
});
$("reset").addEventListener("click", () => { commit(initialState(), "重置失败：无法写入存档。"); paint(); });
paint();

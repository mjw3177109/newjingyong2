import { createWorldState, moveWorld, WORLD } from "./world.js";
import { createInteractionState, interactWorld, DEMO_NPC, DEMO_ITEM } from "./interaction.js";
import { restoreQuestCheckpoint, persistQuestCheckpoint } from "./quest-checkpoint.js";
import { restoreWorldCheckpoint, persistWorldCheckpoint } from "./world-checkpoint.js";

const canvas = document.querySelector("#world");
const context = canvas?.getContext("2d");
const status = document.querySelector("#status");
const reset = document.querySelector("#reset");
const interact = document.querySelector("#interact");
let storage = null;
try { storage = window.localStorage; } catch { /* Storage access can be denied by browser policy. */ }
let state = restoreWorldCheckpoint(storage);
let interaction = restoreQuestCheckpoint(storage);

function render() {
  if (!context) return;
  const cellW = canvas.width / WORLD.width;
  const cellH = canvas.height / WORLD.height;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#294333";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(230, 218, 177, .16)";
  for (let x = 0; x <= WORLD.width; x++) {
    context.beginPath(); context.moveTo(x * cellW, 0); context.lineTo(x * cellW, canvas.height); context.stroke();
  }
  for (let y = 0; y <= WORLD.height; y++) {
    context.beginPath(); context.moveTo(0, y * cellH); context.lineTo(canvas.width, y * cellH); context.stroke();
  }
  context.fillStyle = "#9b7650";
  context.fillRect(cellW * (DEMO_NPC.x + .1), cellH * (DEMO_NPC.y + .1), cellW * .8, cellH * .8);
  if (interaction.quest !== "item-found" && interaction.quest !== "completed") {
    context.fillStyle = "#d8b45f";
    context.beginPath();
    context.arc((DEMO_ITEM.x + .5) * cellW, (DEMO_ITEM.y + .5) * cellH, Math.min(cellW, cellH) * .2, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "#e9c77e";
  context.beginPath();
  context.arc((state.x + .5) * cellW, (state.y + .5) * cellH, Math.min(cellW, cellH) * .29, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#17251e";
  context.font = "14px system-ui";
  context.fillText("原创村落演示", 14, 23);
  const questLabel = { "not-started": "未接取", accepted: "寻找行囊", "item-found": "待交还", completed: "已完成" }[interaction.quest];
  if (status) status.textContent = `位置：(${state.x + 1}, ${state.y + 1}) · 行走步数：${state.steps} · 任务：${questLabel}。 ${interaction.message}`;
}

function move(direction) {
  const next = moveWorld(state, direction);
  if (next.x === state.x && next.y === state.y) return;
  try {
    persistWorldCheckpoint(storage, next);
  } catch {
    if (status) status.textContent = "存档失败：位置未改变，请检查浏览器存储权限后重试。";
    return;
  }
  state = next;
  render();
}

function performInteraction() {
  const next = interactWorld(interaction, state);
  if (next.quest !== interaction.quest) {
    try {
      persistQuestCheckpoint(storage, next);
    } catch {
      if (status) status.textContent = "存档失败：任务状态未改变，请检查浏览器存储权限后重试。";
      return;
    }
  }
  interaction = next;
  render();
}

const keyMap = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
window.addEventListener("keydown", event => {
  const direction = keyMap[event.key];
  if (!direction) return;
  event.preventDefault();
  move(direction);
});
document.querySelectorAll("[data-move]").forEach(button => {
  button.addEventListener("click", () => move(button.dataset.move));
});
interact?.addEventListener("click", performInteraction);
reset?.addEventListener("click", () => {
  const initial = createInteractionState();
  const initialWorld = createWorldState();
  try {
    persistWorldCheckpoint(storage, initialWorld);
    persistQuestCheckpoint(storage, initial);
  } catch {
    if (status) status.textContent = "重置失败：无法写入存档。";
    return;
  }
  state = initialWorld;
  interaction = initial;
  render();
});
render();

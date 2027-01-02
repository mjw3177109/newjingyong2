import { createWorldState, moveWorld, WORLD } from "./world.js";
import { createInteractionState, interactWorld, DEMO_NPC, DEMO_ITEM } from "./interaction.js";
import { encodeExplorationSession, decodeExplorationSession } from "./session.js";

const SESSION_KEY = "jianghu-html5-exploration-session-v1";
const canvas = document.querySelector("#world");
const context = canvas?.getContext("2d");
const status = document.querySelector("#status");
const reset = document.querySelector("#reset");
const interact = document.querySelector("#interact");
let state = createWorldState();
let interaction = createInteractionState();
let sessionWritable = true;
let sessionNotice = "";

try {
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (raw !== null) {
    const restored = decodeExplorationSession(raw);
    if (restored) {
      state = { ...restored.world };
      interaction = { ...restored.interaction };
    } else {
      sessionWritable = false;
      sessionNotice = "存档无效，已停止覆盖；请重置演示进度。";
    }
  }
} catch {
  sessionWritable = false;
  sessionNotice = "浏览器存储不可用，本次进度无法持久保存。";
}

function persistSession() {
  if (!sessionWritable) return false;
  const encoded = encodeExplorationSession(state, interaction);
  if (!encoded) {
    sessionWritable = false;
    sessionNotice = "存档校验失败，已停止写入。";
    return false;
  }
  try {
    window.localStorage.setItem(SESSION_KEY, encoded);
    sessionNotice = "";
    return true;
  } catch {
    sessionWritable = false;
    sessionNotice = "浏览器存储写入失败；当前进度仅保留在本页，刷新后可能丢失。";
    return false;
  }
}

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
  if (status) status.textContent = `位置：(${state.x + 1}, ${state.y + 1}) · 行走步数：${state.steps} · 任务：${questLabel}。 ${interaction.message} ${sessionNotice}`.trim();
}

function move(direction) {
  state = moveWorld(state, direction);
  persistSession();
  render();
}

function performInteraction() {
  interaction = interactWorld(interaction, state);
  persistSession();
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
  state = createWorldState();
  interaction = createInteractionState();
  try {
    window.localStorage.removeItem(SESSION_KEY);
    sessionWritable = true;
    sessionNotice = "";
  } catch {
    sessionWritable = false;
    sessionNotice = "浏览器存储不可用；重置仅作用于当前页面。";
  }
  persistSession();
  render();
});
render();

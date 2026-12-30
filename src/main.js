import { createWorldState, moveWorld, WORLD } from "./world.js";

const canvas = document.querySelector("#world");
const context = canvas?.getContext("2d");
const status = document.querySelector("#status");
const reset = document.querySelector("#reset");
let state = createWorldState();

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
  context.fillRect(cellW * 7.1, cellH * 1.1, cellW * 1.4, cellH * 1.2);
  context.fillStyle = "#e9c77e";
  context.beginPath();
  context.arc((state.x + .5) * cellW, (state.y + .5) * cellH, Math.min(cellW, cellH) * .29, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#17251e";
  context.font = "14px system-ui";
  context.fillText("原创村落演示", 14, 23);
  if (status) status.textContent = `位置：(${state.x + 1}, ${state.y + 1}) · 行走步数：${state.steps}`;
}

function move(direction) {
  state = moveWorld(state, direction);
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
reset?.addEventListener("click", () => { state = createWorldState(); render(); });
render();

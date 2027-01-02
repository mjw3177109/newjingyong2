import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html": "text/html", ".js": "text/javascript" };

async function startServer() {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
      const relative = normalize(pathname === "/" ? "index.html" : pathname.slice(1));
      if (relative.startsWith("..")) throw new Error("invalid path");
      const body = await readFile(join(root, relative));
      response.writeHead(200, { "content-type": mime[extname(relative)] || "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end("not found");
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

test("Chromium can explore, accept, collect, turn in, and restore the original demo quest", async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const canvas = page.locator("#world");
    assert.equal(await canvas.count(), 1);
    const pixels = await canvas.evaluate(node => {
      const ctx = node.getContext("2d");
      return ctx.getImageData(10, 10, 1, 1).data[3];
    });
    assert.equal(pixels, 255, "Canvas should render an opaque scene");

    // Start at (1,2), move to (6,1), adjacent to the demo NPC at (7,1).
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：寻找行囊"));

    // Move to the demo item at (4,4) and collect it.
    for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：待交还"));

    // Return adjacent to the NPC and complete the quest.
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：已完成"));
    const beforeRefresh = await page.locator("#status").innerText();
    assert.match(beforeRefresh, /行囊已交还/);

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：已完成"));
    assert.equal(await page.locator("#status").innerText(), beforeRefresh, "position, steps and quest message should survive refresh");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test("Chromium visibly warns when browser storage writes fail", async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "jianghu-html5-exploration-session-v1") throw new DOMException("blocked", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await page.goto(url);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("当前进度仅保留在本页"));
    assert.match(await page.locator("#status").innerText(), /浏览器存储写入失败/);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test("Chromium warns when clearing a save is blocked and preserves the prior persisted save", async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const priorSave = JSON.stringify({
      version: 1,
      world: { x: 6, y: 1, steps: 9 },
      interaction: { quest: "completed", message: "行囊已交还。" }
    });
    await page.evaluate(value => localStorage.setItem("jianghu-html5-exploration-session-v1", value), priorSave);
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：已完成"));

    await page.addInitScript(() => {
      const original = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (key) {
        if (key === "jianghu-html5-exploration-session-v1") throw new DOMException("blocked", "SecurityError");
        return original.call(this, key);
      };
    });
    await page.reload();
    await page.getByRole("button", { name: "重置位置" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("重置仅作用于当前页面"));
    assert.match(await page.locator("#status").innerText(), /浏览器存储不可用/);
    assert.match(await page.locator("#status").innerText(), /任务：未接取/);

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：已完成"));
    assert.match(await page.locator("#status").innerText(), /行囊已交还/);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

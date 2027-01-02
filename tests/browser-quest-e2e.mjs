import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html": "text/html", ".js": "text/javascript" };

test("Chromium can explore, accept, collect, turn in, and restore the original demo quest", async () => {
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
  const address = server.address();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/`);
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

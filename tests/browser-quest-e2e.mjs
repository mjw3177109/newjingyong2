import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html": "text/html", ".js": "text/javascript" };

test("Chromium restores player position and quest state across reloads", async () => {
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
    const pixels = await canvas.evaluate(node => node.getContext("2d").getImageData(10, 10, 1, 1).data[3]);
    assert.equal(pixels, 255, "Canvas should render an opaque scene");

    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：寻找行囊"));

    for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：待交还"));
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("位置：(5, 5)"));

    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("任务：待交还") &&
      document.querySelector("#status").textContent.includes("位置：(5, 5)")
    );

    // Restored at (4,4); move three tiles right and three up to stand next to the NPC.
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：已完成"));
    assert.match(await page.locator("#status").innerText(), /行囊已交还/);
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("任务：已完成") &&
      document.querySelector("#status").textContent.includes("位置：(8, 2)")
    );
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

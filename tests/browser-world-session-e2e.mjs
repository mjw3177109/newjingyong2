import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html": "text/html", ".js": "text/javascript" };

test("Chromium restores exploration and quest state; failed writes do not publish movement", async () => {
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
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await page.getByRole("button", { name: "交互" }).click();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("任务：寻找行囊"));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("jianghu-mainline-world-session-v1")));
    assert.deepEqual(saved.world, { x: 6, y: 1, steps: 6 });
    assert.equal(saved.interaction.quest, "accepted");

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("已恢复上次成功保存"));
    assert.match(await page.locator("#status").innerText(), /位置：\(7, 2\).*任务：寻找行囊/);

    await page.evaluate(() => {
      window.__nativeSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "jianghu-mainline-world-session-v1") throw new DOMException("quota", "QuotaExceededError");
        return window.__nativeSetItem.call(this, key, value);
      };
    });
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("自动存档失败"));
    assert.match(await page.locator("#status").innerText(), /位置：\(7, 2\)/);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("jianghu-mainline-world-session-v1"))), saved);

    await page.evaluate(() => { Storage.prototype.setItem = window.__nativeSetItem; });
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("已恢复上次成功保存"));
    assert.match(await page.locator("#status").innerText(), /位置：\(7, 2\).*任务：寻找行囊/);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

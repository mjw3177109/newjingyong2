import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const server = spawn("python3", ["-m", "http.server", "4173"], { stdio: "ignore" });
let browser;
try {
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch("http://127.0.0.1:4173/");
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(250);
  }
  assert.equal(ready, true, "static server did not become ready");
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  assert.match(await page.title(), /江湖小记/);
  assert.equal(await page.locator("#world").count(), 1);
  assert.equal(await page.locator("#status").innerText(), "探索中");
  await page.keyboard.press("ArrowDown");
  await page.getByRole("button", { name: /保存进度/ }).click();
  assert.match(await page.locator("#message").innerText(), /已保存/);
  await page.keyboard.press("ArrowUp");
  assert.match(await page.locator("#message").innerText(), /石径前行/);
  await page.getByRole("button", { name: /读取进度/ }).click();
  assert.match(await page.locator("#message").innerText(), /石径前行/);

  await page.getByRole("button", { name: /重新开始/ }).click();
  assert.match(await page.locator("#message").innerText(), /存档已清除/);
  assert.equal(await page.evaluate(() => localStorage.getItem("jianghu-demo-v1")), null);
  await page.reload({ waitUntil: "networkidle" });
  assert.match(await page.locator("#message").innerText(), /欢迎来到青篁村/);

  // A blocked browser-storage removal must be visible rather than reported as success.
  await page.keyboard.press("ArrowDown");
  await page.getByRole("button", { name: /保存进度/ }).click();
  assert.notEqual(await page.evaluate(() => localStorage.getItem("jianghu-demo-v1")), null);
  await page.evaluate(() => {
    window.__nativeRemoveItem = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function () { throw new DOMException("blocked", "SecurityError"); };
  });
  await page.getByRole("button", { name: /重新开始/ }).click();
  assert.match(await page.locator("#message").innerText(), /存档清除失败/);
  assert.notEqual(await page.evaluate(() => localStorage.getItem("jianghu-demo-v1")), null);
  // Once storage access is restored, the prior checkpoint must remain loadable.
  await page.evaluate(() => {
    Storage.prototype.removeItem = window.__nativeRemoveItem;
    delete window.__nativeRemoveItem;
  });
  await page.getByRole("button", { name: /读取进度/ }).click();
  assert.match(await page.locator("#message").innerText(), /石径前行/);
  await page.evaluate(() => localStorage.removeItem("jianghu-demo-v1"));
  console.log("Chromium smoke passed: app boot, Canvas, keyboard movement, save/load, reset, no save resurrection, and blocked-storage warning.");
} finally {
  if (browser) await browser.close();
  server.kill();
}

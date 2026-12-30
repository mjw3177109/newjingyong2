import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

test("combat turn persists across reload and failed storage writes leave UI/checkpoint unchanged", async () => {
  const server = spawn("python3", ["-m", "http.server", "5173", "--bind", "127.0.0.1"], {
    stdio: "ignore"
  });
  let browser;
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt++) {
      try {
        const response = await fetch("http://127.0.0.1:5173/");
        if (response.ok) { ready = true; break; }
      } catch {}
      await delay(250);
    }
    assert.equal(ready, true, "local HTML server should become ready");

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: "开始遭遇" }).click();
    await page.getByRole("button", { name: "攻击" }).click();

    const firstSnapshot = await page.evaluate(() => {
      const raw = localStorage.getItem("jianghu-demo-v1");
      return raw ? JSON.parse(raw).state : null;
    });
    assert.ok(firstSnapshot?.combat, "combat snapshot should be persisted");
    assert.equal(firstSnapshot.combat.turns, 1);
    assert.ok(firstSnapshot.combat.enemy.hp < 24);

    await page.reload({ waitUntil: "networkidle" });
    await page.getByText("交手中 · 第 2 回合").waitFor();
    const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("jianghu-demo-v1")).state);
    assert.equal(restored.combat.turns, firstSnapshot.combat.turns);
    assert.equal(restored.combat.enemy.hp, firstSnapshot.combat.enemy.hp);
    assert.equal(restored.player.hp, firstSnapshot.player.hp);

    await page.evaluate(() => { Storage.prototype.__combatOriginalSetItem = Storage.prototype.setItem; });
    // Both quota exhaustion and browser storage denial must preserve the last committed checkpoint.\n    for (const errorName of ["QuotaExceededError", "SecurityError"]) {
      await page.evaluate((name) => {
        Storage.prototype.setItem = function (key, value) {
          if (key === "jianghu-demo-v1") throw new DOMException("blocked", name);
          return Storage.prototype.__combatOriginalSetItem.call(this, key, value);
        };
      }, errorName);
      await page.getByRole("button", { name: "攻击" }).click();
      await page.getByText("战斗存档写入失败；本次操作未生效。").waitFor();

      const afterFailure = await page.evaluate(() => ({
        raw: localStorage.getItem("jianghu-demo-v1"),
        hp: document.querySelector("#hp").textContent,
        enemy: document.querySelector("#combat-enemy-hp").textContent,
        status: document.querySelector("#combat-status").textContent
      }));
      assert.equal(afterFailure.raw, JSON.stringify({ version: 2, state: firstSnapshot }));
      assert.equal(afterFailure.hp, `${firstSnapshot.player.hp} / 30`);
      assert.equal(afterFailure.enemy, `${firstSnapshot.combat.enemy.hp} / ${firstSnapshot.combat.enemy.maxHp}`);
      assert.equal(afterFailure.status, "交手中 · 第 2 回合");
    }
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
});

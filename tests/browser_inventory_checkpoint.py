from pathlib import Path
import subprocess
import sys
import time
import urllib.request
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
server=subprocess.Popen([sys.executable,"-m","http.server","4173","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for _ in range(50):
  try: urllib.request.urlopen("http://127.0.0.1:4173/",timeout=1);break
  except Exception: time.sleep(0.2)
 else: raise RuntimeError("static server did not become ready")
 with sync_playwright() as p:
  browser=p.chromium.launch();page=browser.new_page();page.goto("http://127.0.0.1:4173/",wait_until="networkidle")
  assert "止血草 × 1" in page.locator("#inventory-items").inner_text()
  page.locator("#equip-iron").click();assert "铁木长剑" in page.locator("#equipment").inner_text();assert "攻击 +5" in page.locator("#bonuses").inner_text()
  page.locator("#equip-armor").click();assert "粗布护衣" in page.locator("#equipment").inner_text();assert "防御 +2" in page.locator("#bonuses").inner_text()
  saved=page.evaluate("JSON.parse(localStorage.getItem('jianghu-demo-inventory-session-v1'))")
  assert saved["version"]==1 and saved["kind"]=="inventory-world-session" and saved["state"]["version"]==2
  assert saved["state"]["state"]["inventory"]["equipment"]["weapon"]=="iron_sword"
  assert saved["state"]["state"]["inventory"]["equipment"]["armor"]=="cloth_vest"
  for key in ["ArrowUp","ArrowRight","ArrowRight","ArrowUp","ArrowRight","ArrowRight","ArrowRight","ArrowRight","ArrowDown","e"]: page.keyboard.press(key)
  assert "原创演示委托" in page.locator("#message").inner_text()
  for key in ["ArrowRight","ArrowDown","ArrowDown","ArrowDown"]: page.keyboard.press(key)
  assert "委托完成" in page.locator("#status").inner_text() and page.locator("#herbs").inner_text()=="2"
  saved=page.evaluate("JSON.parse(localStorage.getItem('jianghu-demo-inventory-session-v1'))")
  assert saved["state"]["state"]["player"]["x"]==8 and saved["state"]["state"]["player"]["y"]==4
  assert saved["state"]["state"]["quest"]=="completed"
  page.reload(wait_until="networkidle")
  assert "铁木长剑" in page.locator("#equipment").inner_text() and "粗布护衣" in page.locator("#equipment").inner_text()
  assert page.locator("#herbs").inner_text()=="2" and "委托完成" in page.locator("#status").inner_text()
  page.evaluate("""() => {const e=JSON.parse(localStorage.getItem('jianghu-demo-inventory-session-v1'));e.state.state.player.hp=15;localStorage.setItem('jianghu-demo-inventory-session-v1',JSON.stringify(e));}""")
  page.reload(wait_until="networkidle");assert page.locator("#use-herb").is_enabled();page.locator("#use-herb").click()
  assert page.locator("#hp").inner_text()=="25 / 30" and page.locator("#herbs").inner_text()=="1"
  healed=page.evaluate("JSON.parse(localStorage.getItem('jianghu-demo-inventory-session-v1'))")
  assert healed["state"]["state"]["player"]["hp"]==25 and healed["state"]["state"]["inventory"]["items"]["herb"]==1
  page.reload(wait_until="networkidle");assert page.locator("#hp").inner_text()=="25 / 30" and page.locator("#herbs").inner_text()=="1"

  # A failed automatic checkpoint must reject the action and preserve the last committed snapshot.
  before=page.evaluate("localStorage.getItem('jianghu-demo-inventory-session-v1')")
  page.evaluate("""() => {
    window.__originalStorageSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === "jianghu-demo-inventory-session-v1") {
        throw new DOMException("simulated quota exhaustion", "QuotaExceededError");
      }
      return window.__originalStorageSetItem.call(this, key, value);
    };
  }""")
  page.keyboard.press("ArrowUp")
  assert "存档失败" in page.locator("#message").inner_text()
  after=page.evaluate("localStorage.getItem('jianghu-demo-inventory-session-v1')")
  assert after==before, "failed autosave must not replace the last committed snapshot"
  page.evaluate("""() => { Storage.prototype.setItem = function(key, value) { return window.__originalStorageSetItem.call(this, key, value); }; }""")
  page.reload(wait_until="networkidle")
  restored=page.evaluate("JSON.parse(localStorage.getItem('jianghu-demo-inventory-session-v1'))")
  assert restored["state"]["state"]["player"]["x"]==8 and restored["state"]["state"]["player"]["y"]==4
  assert page.locator("#hp").inner_text()=="25 / 30" and page.locator("#herbs").inner_text()=="1"
  browser.close()
finally:
 server.terminate();server.wait(timeout=5)

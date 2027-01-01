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
  saved=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1'))")
  assert saved["schemaVersion"]==1 and saved["kind"]=="jianghu-session-candidate"
  assert saved["inventoryState"]["inventory"]["equipment"]["weapon"]=="iron_sword"
  assert saved["inventoryState"]["inventory"]["equipment"]["armor"]=="cloth_vest"
  for key in ["ArrowUp","ArrowRight","ArrowRight","ArrowUp","ArrowRight","ArrowRight","ArrowRight","ArrowRight","ArrowDown","e"]: page.keyboard.press(key)
  assert "原创演示委托" in page.locator("#message").inner_text()
  for key in ["ArrowRight","ArrowDown","ArrowDown","ArrowDown"]: page.keyboard.press(key)
  assert "委托完成" in page.locator("#status").inner_text() and page.locator("#herbs").inner_text()=="2"
  saved=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1'))")
  assert saved["inventoryState"]["player"]["x"]==8 and saved["inventoryState"]["player"]["y"]==4
  assert saved["inventoryState"]["quest"]=="completed" and saved["worldProgress"]["questStage"]=="completed"
  page.reload(wait_until="networkidle")
  assert "铁木长剑" in page.locator("#equipment").inner_text() and "粗布护衣" in page.locator("#equipment").inner_text()
  assert page.locator("#herbs").inner_text()=="2" and "委托完成" in page.locator("#status").inner_text()
  page.evaluate("""() => {const e=JSON.parse(localStorage.getItem('jianghu-unified-session-v1'));e.inventoryState.player.hp=15;localStorage.setItem('jianghu-unified-session-v1',JSON.stringify(e));}""")
  page.reload(wait_until="networkidle");assert page.locator("#use-herb").is_enabled();page.locator("#use-herb").click()
  assert page.locator("#hp").inner_text()=="25 / 30" and page.locator("#herbs").inner_text()=="1"
  healed=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1'))")
  assert healed["inventoryState"]["player"]["hp"]==25 and healed["inventoryState"]["inventory"]["items"]["herb"]==1
  page.reload(wait_until="networkidle");assert page.locator("#hp").inner_text()=="25 / 30" and page.locator("#herbs").inner_text()=="1"
  page.locator("#combat-start").click()
  assert "交手中" in page.locator("#combat-status").inner_text()
  before_move=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1')).inventoryState.player")
  page.keyboard.press("ArrowRight")
  after_move=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1')).inventoryState.player")
  assert (before_move["x"],before_move["y"])==(after_move["x"],after_move["y"])
  assert "战斗中无法移动" in page.locator("#message").inner_text()
  page.locator("#combat-attack").click()
  assert page.locator("#combat-enemy").inner_text()=="山道匪徒：7 / 24 气血"
  assert page.locator("#hp").inner_text()=="20 / 30"
  assert page.locator("#use-herb").is_disabled()
  combat_saved=page.evaluate("JSON.parse(localStorage.getItem('jianghu-unified-session-v1'))")
  assert combat_saved["inventoryState"]["combat"]["turns"]==1
  assert combat_saved["inventoryState"]["combat"]["enemy"]["hp"]==7
  page.reload(wait_until="networkidle")
  assert page.locator("#combat-enemy").inner_text()=="山道匪徒：7 / 24 气血"
  before=page.evaluate("localStorage.getItem('jianghu-unified-session-v1')")
  page.evaluate("""() => {window.__originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='jianghu-unified-session-v1')throw new DOMException('quota','QuotaExceededError');return window.__originalSetItem.call(this,key,value);};}""")
  page.locator("#combat-attack").click()
  assert "本回合未生效" in page.locator("#message").inner_text()
  assert page.evaluate("localStorage.getItem('jianghu-unified-session-v1')")==before
  page.evaluate("""() => {Storage.prototype.setItem=function(key,value){return window.__originalSetItem.call(this,key,value);};}""")
  page.reload(wait_until="networkidle")
  assert page.locator("#combat-enemy").inner_text()=="山道匪徒：7 / 24 气血"
  page.locator("#combat-attack").click()
  assert "战斗已结束" in page.locator("#combat-status").inner_text()
  assert page.locator("#combat-enemy").inner_text()=="山道匪徒：0 / 24 气血"
  assert "获得 8 两银子" in page.locator("#message").inner_text()
  victory_saved=page.evaluate("""() => JSON.parse(localStorage.getItem('jianghu-unified-session-v1'))""")
  assert victory_saved["inventoryState"]["combat"]["rewardClaimed"] is True
  assert victory_saved["inventoryState"]["silver"]==combat_saved["inventoryState"]["silver"]+8
  assert page.locator("#combat-start").is_disabled()
  page.reload(wait_until="networkidle")
  assert "战斗已结束" in page.locator("#combat-status").inner_text()
  assert page.locator("#combat-enemy").inner_text()=="山道匪徒：0 / 24 气血"
  assert page.locator("#combat-start").is_disabled()
  assert "获得 8 两银子" in page.locator("#message").inner_text()
  browser.close()
finally:
 server.terminate();server.wait(timeout=5)

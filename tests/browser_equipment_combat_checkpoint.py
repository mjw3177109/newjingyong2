#!/usr/bin/env python3
"""Verify equipment changes persist and drive real Canvas combat damage."""
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "newjingyong2:world-checkpoint:v1"
SWORD = "竹纹短剑"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def read_checkpoint(page):
    return page.evaluate("""async () => {
      const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
      return decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
    }""")

def main():
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(ROOT)))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
      with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get("BROWSER_EXECUTABLE") or None)
        page=browser.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(f"http://127.0.0.1:{server.server_port}/index.html",wait_until="networkidle")
        page.evaluate("""async () => {
          const {initialState}=await import('./src/engine.js');
          const {encodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          const game=initialState();
          game.player.x=6; game.player.y=6;
          game.player.silver=40;
          game.quest='completed';
          game.flags.herbTaken=true; game.flags.banditBeaten=true;
          game.inventory=['清心草','竹纹短剑'];
          game.equipment={weapon:null};
          game.journal=['原创演示任务已完成。'];
          const raw=encodeWorldCheckpoint({game,eventHistory:{demo_quest_completed:true},bambooSession:null});
          if(!raw) throw new Error('could not encode equipped-weapon test checkpoint');
          localStorage.setItem('newjingyong2:world-checkpoint:v1',raw);
        }""")
        page.reload(wait_until="networkidle")
        assert page.locator("#attack-num").inner_text()=="12"
        assert "拳脚" in page.locator("#attack").inner_text()
        before=read_checkpoint(page)
        assert before["game"]["equipment"]["weapon"] is None

        # A silent failed write must not publish an equipped weapon to the UI.
        page.evaluate("""() => {
          const descriptor=Object.getOwnPropertyDescriptor(Storage.prototype,'setItem');
          window.__restoreWorldWrite=()=>Object.defineProperty(Storage.prototype,'setItem',descriptor);
          const original=descriptor.value;
          Object.defineProperty(Storage.prototype,'setItem',{
            configurable:true,writable:true,
            value:function(key,value){
              if(key==='newjingyong2:world-checkpoint:v1') return;
              return original.call(this,key,value);
            }
          });
        }""")
        page.locator("#equip-weapon").click()
        page.wait_for_function("document.querySelector('#toast').textContent.includes('世界存档提交失败')")
        assert page.locator("#attack-num").inner_text()=="12"
        assert "拳脚" in page.locator("#attack").inner_text()
        assert read_checkpoint(page)==before

        page.evaluate("window.__restoreWorldWrite()")
        page.locator("#equip-weapon").click()
        page.wait_for_function("document.querySelector('#attack-num').textContent==='16'")
        assert "青竹剑" in page.locator("#attack").inner_text()
        equipped=read_checkpoint(page)
        assert equipped["game"]["equipment"]["weapon"]==SWORD
        assert equipped["game"]["inventory"].count(SWORD)==1

        # Equipment must survive reload and affect the actual rematch damage.
        page.reload(wait_until="networkidle")
        assert page.locator("#attack-num").inner_text()=="16"
        assert "青竹剑" in page.locator("#attack").inner_text()
        page.locator("#rematch").click()
        page.wait_for_function("!document.querySelector('#combat').classList.contains('hidden')")
        page.locator("#attack").click()
        page.wait_for_function("document.querySelector('#combat-info').textContent.includes('12/28')")
        page.locator("#attack").click()
        page.wait_for_function("document.querySelector('#combat').classList.contains('hidden')")
        after_victory=read_checkpoint(page)
        assert after_victory["game"]["equipment"]["weapon"]==SWORD
        assert after_victory["game"]["inventory"].count(SWORD)==1
        assert after_victory["game"]["player"]["silver"]==40

        # Unequipping is also a persisted state transition and restores base damage.
        page.locator("#equip-weapon").click()
        page.wait_for_function("document.querySelector('#attack-num').textContent==='12'")
        assert "拳脚" in page.locator("#attack").inner_text()
        unequipped=read_checkpoint(page)
        assert unequipped["game"]["equipment"]["weapon"] is None
        page.reload(wait_until="networkidle")
        assert page.locator("#attack-num").inner_text()=="12"
        assert unequipped==read_checkpoint(page)
        assert not errors,errors
        browser.close()
        print("PASS: equipment write rollback, reload persistence, and combat damage integration")
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)

if __name__=="__main__":
    main()

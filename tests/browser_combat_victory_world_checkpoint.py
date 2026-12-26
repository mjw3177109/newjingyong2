#!/usr/bin/env python3
"""Verify combat victory and its one-time event marker commit atomically."""
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "newjingyong2:world-checkpoint:v1"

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
          const [{initialState},{encodeWorldCheckpoint}]=await Promise.all([
            import('./src/engine.js'),import('./src/world-checkpoint.js')
          ]);
          const game=initialState();
          game.player.x=18; game.player.y=7;
          game.quest='active'; game.flags.herbTaken=true;
          game.inventory=['清心草'];
          const raw=encodeWorldCheckpoint({game,eventHistory:{},bambooSession:null});
          if(!raw) throw new Error('could not encode combat checkpoint');
          localStorage.setItem('newjingyong2:world-checkpoint:v1',raw);
        }""")
        page.reload(wait_until="networkidle")
        page.keyboard.press("e")
        page.wait_for_function("document.querySelector('#combat').classList.contains('hidden')===false")
        page.locator("#attack").click()
        page.locator("#attack").click()
        before=read_checkpoint(page)
        assert before["game"]["combat"]["enemyHp"]==4
        assert "demo_first_bandit_victory" not in before["eventHistory"]

        # A silent storage write failure on the killing blow must not publish the event ledger.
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
        page.locator("#attack").click()
        page.wait_for_function("document.querySelector('#toast').textContent.includes('世界存档提交失败')")
        failed=read_checkpoint(page)
        assert failed["game"]["combat"]["enemyHp"]==4
        assert "demo_first_bandit_victory" not in failed["eventHistory"]

        # A later save must not persist a victory marker for a victory that never committed.
        page.locator("#save").click()
        after_save=read_checkpoint(page)
        assert after_save["game"]["combat"]["enemyHp"]==4
        assert "demo_first_bandit_victory" not in after_save["eventHistory"]

        page.evaluate("window.__restoreWorldWrite()")
        page.locator("#attack").click()
        page.wait_for_function("""async () => {
          const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          const value=decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
          return value?.game?.flags?.banditBeaten===true &&
            value?.game?.combat===null &&
            value?.eventHistory?.demo_first_bandit_victory===true;
        }""")
        page.reload(wait_until="networkidle")
        restored=read_checkpoint(page)
        assert restored["game"]["flags"]["banditBeaten"] is True
        assert restored["game"]["combat"] is None
        assert restored["eventHistory"]["demo_first_bandit_victory"] is True
        assert not errors,errors
        browser.close()
        print("PASS: combat victory and event marker commit atomically to the world checkpoint")
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)

if __name__=="__main__":
    main()

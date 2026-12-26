#!/usr/bin/env python3
"""Verify NPC quest acceptance commits to the authoritative world checkpoint."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "newjingyong2:world-checkpoint:v1"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def reach_elder(page):
    route = page.locator("#step-route")
    for _ in range(100):
        if route.is_disabled():
            return
        route.click()
    raise AssertionError("could not reach the current NPC objective")

def checkpoint(page):
    return page.evaluate("""async () => {
      const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
      const raw=localStorage.getItem('newjingyong2:world-checkpoint:v1');
      return {raw, value:decodeWorldCheckpoint(raw)};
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
        page.wait_for_function("document.querySelector('#quest-desc').textContent.includes('下一步：')")
        reach_elder(page)
        before=checkpoint(page)
        assert before["value"] and before["value"]["game"]["quest"]=="unstarted"
        assert "demo_quest_accepted" not in before["value"]["eventHistory"]
        progress=page.locator("#quest-progress").inner_text()

        # Silent write loss must not publish either the game state or event history.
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
        page.keyboard.press("e")
        page.wait_for_function("document.querySelector('#toast').textContent.includes('世界存档提交失败')")
        after=checkpoint(page)
        assert after["raw"]==before["raw"],"failed NPC transaction changed the authoritative checkpoint"
        assert page.locator("#quest-progress").inner_text()==progress
        assert after["value"]["game"]["quest"]=="unstarted"
        assert "demo_quest_accepted" not in after["value"]["eventHistory"]

        # Restore native Storage and retry; the quest and event marker must commit together.
        page.evaluate("window.__restoreWorldWrite()")
        page.keyboard.press("e")
        page.wait_for_function("""async () => {
          const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          const value=decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
          return value?.game?.quest==='active' && value?.eventHistory?.demo_quest_accepted===true;
        }""")
        page.reload(wait_until="networkidle")
        restored=checkpoint(page)["value"]
        assert restored["game"]["quest"]=="active"
        assert restored["eventHistory"]["demo_quest_accepted"] is True
        assert not errors,errors
        browser.close()
        print("PASS: NPC quest acceptance and event history commit atomically to the world checkpoint")
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)

if __name__=="__main__":
    main()

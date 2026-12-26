#!/usr/bin/env python3
"""Verify quest completion, reward, and event marker commit atomically."""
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
          const {initialState}=await import('./src/engine.js');
          const {encodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          const game=initialState();
          game.player.x=6; game.player.y=6;
          game.player.silver=10;
          game.quest='active';
          game.flags.herbTaken=true; game.flags.banditBeaten=true;
          game.inventory=['清心草'];
          const raw=encodeWorldCheckpoint({game,eventHistory:{},bambooSession:null});
          if(!raw) throw new Error('could not encode quest-completion checkpoint');
          localStorage.setItem('newjingyong2:world-checkpoint:v1',raw);
        }""")
        page.reload(wait_until="networkidle")
        before=read_checkpoint(page)
        assert before["game"]["quest"]=="active"
        assert before["game"]["player"]["silver"]==10
        assert before["game"]["inventory"]==["清心草"]
        assert "demo_quest_completed" not in before["eventHistory"]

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
        page.locator("#interact").click()
        page.wait_for_function("document.querySelector('#toast').textContent.includes('世界存档提交失败')")
        failed=read_checkpoint(page)
        assert failed["game"]["quest"]=="active"
        assert failed["game"]["player"]["silver"]==10
        assert failed["game"]["inventory"]==["清心草"]
        assert "demo_quest_completed" not in failed["eventHistory"]

        page.evaluate("window.__restoreWorldWrite()")
        page.locator("#interact").click()
        page.wait_for_function("""async () => {
          const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          const value=decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
          return value?.game?.quest==='completed' &&
            value?.game?.player?.silver===40 &&
            value?.game?.inventory?.includes('竹纹短剑') &&
            value?.eventHistory?.demo_quest_completed===true;
        }""")
        page.reload(wait_until="networkidle")
        restored=read_checkpoint(page)
        assert restored["game"]["quest"]=="completed"
        assert restored["game"]["player"]["silver"]==40
        assert "竹纹短剑" in restored["game"]["inventory"]
        assert restored["eventHistory"]["demo_quest_completed"] is True

        # Revisit the completed NPC after reload: completion must be idempotent.
        page.locator("#interact").click()  # dismiss the persisted reward dialogue
        page.locator("#interact").click()  # talk again after completion
        repeated=read_checkpoint(page)
        assert repeated["game"]["quest"]=="completed"
        assert repeated["game"]["player"]["silver"]==40
        assert repeated["game"]["inventory"].count("竹纹短剑")==1
        assert repeated["eventHistory"]["demo_quest_completed"] is True
        page.reload(wait_until="networkidle")
        final=read_checkpoint(page)
        assert final["game"]["quest"]=="completed"
        assert final["game"]["player"]["silver"]==40
        assert final["game"]["inventory"].count("竹纹短剑")==1
        assert final["eventHistory"]["demo_quest_completed"] is True
        assert not errors,errors
        browser.close()
        print("PASS: quest completion, reward, and event marker commit atomically")
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)

if __name__=="__main__":
    main()

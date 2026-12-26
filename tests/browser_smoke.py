#!/usr/bin/env python3
"""Exercise the original HTML5 demo and the one-key world checkpoint in Chromium.
This is not an original-SWF plot, map, or battle-fidelity test.
"""
import os,threading,json
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
KEY='newjingyong2:world-checkpoint:v1'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*_args): pass
def world(page):
    raw=page.evaluate(f"localStorage.getItem('{KEY}')")
    return json.loads(raw) if raw else None
def session(page):
    value=world(page)
    return json.loads(value['regionSession']) if value and value['regionSession'] else None
def click_tile(page,x,y,width,height):
    box=page.locator('#game').bounding_box();assert box
    page.mouse.click(box['x']+box['width']*(x+.5)/width,box['y']+box['height']*(y+.5)/height)
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT)))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
      with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get('BROWSER_EXECUTABLE') or None)
        context=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':960})
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html',wait_until='networkidle')
        page.wait_for_function("document.querySelector('#quest-desc').textContent.includes('下一步：')")
        page.wait_for_function("document.querySelector('.portrait img').naturalWidth>0")
        assert page.locator('#silver').inner_text()=='10'
        assert page.locator('#attack-num').inner_text()=='12'
        assert '拳脚' in page.locator('#attack').inner_text()
        assert page.evaluate("document.querySelector('#game').getContext('2d').getImageData(10,10,1,1).data[3]>0")
        page.locator('#save').click()
        assert world(page)['format']=='jianghu-world-checkpoint-v1'
        first=world(page)
        page.keyboard.press('ArrowRight')
        moved=world(page)
        assert moved!=first,'movement should commit through the world checkpoint'
        page.reload(wait_until='networkidle')
        assert world(page)==moved,'refresh must restore the last committed game state'
        # World checkpoint portable export is available from every region.
        with page.expect_download() as download_info: page.locator('#export-save').click()
        download=download_info.value
        assert download.suggested_filename=='jianghu-world-checkpoint-v1.json'
        # Corrupt authoritative world data must not fall back to a stale legacy save.
        page.evaluate("""() => {
          localStorage.setItem('jianghu-q-save-v1', JSON.stringify({stale:true}));
          localStorage.setItem('newjingyong2:world-checkpoint:v1','not-json');
        }""")
        page.reload(wait_until='networkidle')
        page.keyboard.press('ArrowRight')
        assert '世界存档提交失败' in page.locator('#toast').inner_text()
        assert page.evaluate(f"localStorage.getItem('{KEY}')")=='not-json'
        # Seed a valid gate checkpoint using the production encoder, then use actual UI.
        page.evaluate("""async () => {
          const [{initialState},{encodeWorldCheckpoint}]=await Promise.all([
            import('./src/engine.js'),import('./src/world-checkpoint.js')
          ]);
          const game=initialState();game.player.x=24;game.player.y=7;
          const raw=encodeWorldCheckpoint({game,eventHistory:{smoke:true},bambooSession:null});
          if(!raw) throw new Error('could not encode gate checkpoint');
          localStorage.setItem('newjingyong2:world-checkpoint:v1',raw);
          localStorage.removeItem('jianghu-q-save-v1');
        }""")
        page.reload(wait_until='networkidle')
        page.keyboard.press('e')
        assert '竹风山径' in page.locator('#quest-desc').inner_text()
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':1,'y':4}}
        assert not page.locator('#save').is_disabled()
        # Silent world-key writes block region movement without changing the stored tile.
        before=world(page)
        page.evaluate("""() => {
          const originalDescriptor=Object.getOwnPropertyDescriptor(Storage.prototype,'setItem');
          window.__restoreWorldSet=()=>Object.defineProperty(Storage.prototype,'setItem',originalDescriptor);
          const original=originalDescriptor.value;
          Object.defineProperty(Storage.prototype,'setItem',{
            configurable:true,writable:true,
            value:function(key,value){
              if(key==='newjingyong2:world-checkpoint:v1') return;
              return original.call(this,key,value);
            }
          });
        }""")
        page.keyboard.press('ArrowRight')
        assert '区域位置提交失败' in page.locator('#toast').inner_text()
        assert world(page)==before
        page.evaluate("window.__restoreWorldSet()")
        page.reload(wait_until='networkidle')
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':1,'y':4}}
        # A successful region move must commit to the authoritative world key.
        page.keyboard.press('ArrowRight')
        moved_region=world(page)
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':2,'y':4}}, session(page)
        assert moved_region!=before,'successful region movement must change the checkpoint'
        page.reload(wait_until='networkidle')
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':2,'y':4}}, 'region position must survive refresh'
        # Traverse the clear eastern lane, exit the region, then verify the village return anchor.
        for _ in range(8):
            page.keyboard.press('ArrowRight')
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':10,'y':4}}, 'player must reach the region exit'
        page.keyboard.press('e')
        assert session(page) is None, 'successful exit must clear the region session atomically'
        restored=page.evaluate("""async () => {
          const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          return decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
        }""")
        assert restored and restored['bambooSession'] is None
        assert restored['game']['player']['x']==23 and restored['game']['player']['y']==7, 'exit must persist the village return anchor'
        page.reload(wait_until='networkidle')
        restored=page.evaluate("""async () => {
          const {decodeWorldCheckpoint}=await import('./src/world-checkpoint.js');
          return decodeWorldCheckpoint(localStorage.getItem('newjingyong2:world-checkpoint:v1'));
        }""")
        assert restored and restored['bambooSession'] is None
        assert restored['game']['player']['x']==23 and restored['game']['player']['y']==7, 'village return anchor must survive refresh'
        assert not errors,errors
        page.screenshot(path=str(ROOT/'reports/browser_smoke.png'),full_page=True)
        context.close();browser.close()
        print('PASS: Chromium Canvas startup, save, export, corrupt-key fail-closed and region checkpoint rollback')
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)
if __name__=='__main__': main()

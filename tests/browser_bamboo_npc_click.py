#!/usr/bin/env python3
"""Real Chromium NPC and region checkpoint regression for original demo content."""
import os, threading, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
KEY='newjingyong2:world-checkpoint:v1'
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*_args): pass
def world(page):
    return page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
def session(page):
    value=world(page)
    return json.loads(value['regionSession']) if value and value['regionSession'] else None
def click_tile(page,x,y,width,height):
    box=page.locator('#game').bounding_box()
    page.mouse.click(box['x']+box['width']*(x+.5)/width,box['y']+box['height']*(y+.5)/height)
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT)))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
      with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get('BROWSER_EXECUTABLE') or None)
        page=browser.new_page(viewport={'width':1440,'height':960});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html',wait_until='networkidle')
        # Walk to the declared village gate using real Canvas clicks.
        for _ in range(80): click_tile(page,24,7,25,15)
        page.keyboard.press('e')
        assert '竹风山径' in page.locator('#quest-desc').inner_text()
        assert session(page)=={'regionId':'bamboo-pass','position':{'x':1,'y':4}}
        assert not page.locator('#save').is_disabled()
        page.locator('#save').click()
        # Click the keeper's occupied Canvas tile repeatedly; each tap may move at most one legal tile.
        for _ in range(108):
            previous=session(page)
            click_tile(page,6,3,12,9)
            current=session(page)
            assert current is not None
            distance=abs(current['position']['x']-previous['position']['x'])+abs(current['position']['y']-previous['position']['y'])
            assert distance in (0,1),'Canvas NPC click skipped a tile'
            if abs(current['position']['x']-6)+abs(current['position']['y']-3)==1:
                break
        else: raise AssertionError('NPC not reachable through real Canvas clicks')
        adjacent=session(page)
        click_tile(page,6,3,12,9)
        assert session(page)==adjacent,'clicking adjacent NPC unexpectedly moved player'
        page.keyboard.press('e')
        assert '山路曲折' in page.locator('#toast').inner_text()
        saved=session(page)
        page.reload(wait_until='networkidle')
        assert session(page)==saved,'refresh must restore the exact region tile'
        # Route to exit, saving every step in the single world envelope.
        for _ in range(108):
            current=session(page)
            if current['position']=={'x':10,'y':4}: break
            page.locator('#step-route').click()
            next_value=session(page)
            assert abs(next_value['position']['x']-current['position']['x'])+abs(next_value['position']['y']-current['position']['y'])==1
        else: raise AssertionError('could not reach bamboo exit')
        page.keyboard.press('e')
        assert session(page) is None
        assert page.locator('.scene-name').inner_text()=='青竹村'
        village=world(page)
        assert village['regionSession'] is None
        page.reload(wait_until='networkidle')
        assert session(page) is None
        assert page.locator('.scene-name').inner_text()=='青竹村'
        assert page.evaluate("localStorage.getItem('newjingyong2:bamboo-session:v1')") is None
        assert page.evaluate("localStorage.getItem('newjingyong2:bamboo-entry:v1')") is None
        assert not errors,errors
        browser.close()
        print('PASS: Chromium one-key world checkpoint, NPC dialogue, region refresh, exit and village return')
    finally:
      server.shutdown();server.server_close();thread.join(timeout=5)
if __name__=='__main__': main()

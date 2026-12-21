#!/usr/bin/env python3
"""Real Chromium bamboo manual-save, full-page recovery and NPC interaction regression."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ENTRY_KEY = "newjingyong2:bamboo-entry:v1"
SESSION_KEY = "newjingyong2:bamboo-session:v1"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def click_tile(page, x, y, width, height):
    box = page.locator('#game').bounding_box()
    assert box
    page.mouse.click(box['x'] + box['width'] * (x + .5) / width,
                     box['y'] + box['height'] * (y + .5) / height)

def session(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert raw, "bamboo session checkpoint missing"
    import json
    return json.loads(raw)

def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.environ.get('BROWSER_EXECUTABLE') or None)
            page = browser.new_page(viewport={'width': 1440, 'height': 960})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html', wait_until='networkidle')
            # Walk to the village's east gate (24,7) before interacting.
            for _ in range(80):
                click_tile(page, 24, 7, 25, 15)
            page.keyboard.press('e')
            assert '竹风山径' in page.locator('#quest-desc').inner_text(), 'could not enter bamboo region'
            before = session(page)
            assert before['regionId'] == 'bamboo-pass'
            # Move to a non-spawn checkpoint beside the keeper using real Canvas clicks.
            for _ in range(108):
                previous = session(page)
                click_tile(page, 6, 3, 12, 9)
                current = session(page)
                assert current, 'session vanished during movement'
                distance = abs(current['position']['x'] - previous['position']['x']) + abs(current['position']['y'] - previous['position']['y'])
                assert distance in (0, 1), 'canvas click skipped a tile'
                assert (current['position']['x'], current['position']['y']) != (6, 3), 'player occupied NPC tile'
                if abs(current['position']['x'] - 6) + abs(current['position']['y'] - 3) == 1:
                    break
            else:
                raise AssertionError('NPC was not reachable by repeated real clicks')
            assert '按 E 交谈' in page.locator('#toast').inner_text()
            adjacent = session(page)
            click_tile(page, 6, 3, 12, 9)
            assert session(page) == adjacent, 'clicking adjacent NPC unexpectedly moved player'
            assert '按 E 交谈' in page.locator('#toast').inner_text()

            # Exercise the actual visible manual-save button while in the region.
            page.locator('#save').click()
            assert '山径进度已保存' in page.locator('#toast').inner_text(), 'manual save did not report verified success'
            saved_entry = page.evaluate('(key) => localStorage.getItem(key)', ENTRY_KEY)
            saved_session = page.evaluate('(key) => localStorage.getItem(key)', SESSION_KEY)
            assert saved_entry, 'village entry snapshot was not written by manual save'
            assert saved_session, 'bamboo position snapshot was not written by manual save'
            assert session(page) == adjacent, 'manual save changed the live region position'

            # A full document reload must restore both sides of the recovery pair
            # and the exact non-spawn bamboo location, not merely keep a live JS object.
            page.reload(wait_until='networkidle')
            assert page.evaluate('(key) => localStorage.getItem(key)', ENTRY_KEY) == saved_entry, 'village entry snapshot changed on reload'
            assert page.evaluate('(key) => localStorage.getItem(key)', SESSION_KEY) == saved_session, 'bamboo session snapshot changed on reload'
            restored = session(page)
            assert restored == adjacent, 'full-page reload did not restore the exact bamboo location'
            page.keyboard.press('e')
            assert '山路曲折' in page.locator('#toast').inner_text() or '山路曲折' in page.locator('#quest-desc').inner_text(), 'NPC dialogue not visible after restore'

            # Complete the browser journey: route to the exit and return to village.
            for _ in range(108):
                current = session(page)
                if current['position'] == {'x': 10, 'y': 4}:
                    break
                page.locator('#step-route').click()
                next_session = session(page)
                assert next_session, 'region checkpoint vanished before exit'
                distance = abs(next_session['position']['x'] - current['position']['x']) + abs(next_session['position']['y'] - current['position']['y'])
                assert distance == 1, 'exit routing did not make exactly one legal step'
            else:
                raise AssertionError('could not reach bamboo exit through browser controls')
            page.keyboard.press('e')
            assert page.evaluate('(key) => localStorage.getItem(key)', SESSION_KEY) is None, 'region checkpoint remained after returning to village'
            assert page.evaluate('(key) => localStorage.getItem(key)', ENTRY_KEY) is None, 'village entry snapshot remained after returning'
            assert '青竹村' in page.locator('#quest-desc').inner_text() or '已返回青竹村' in page.locator('#toast').inner_text(), 'village return not visible'
            page.reload(wait_until='networkidle')
            assert page.evaluate('(key) => localStorage.getItem(key)', SESSION_KEY) is None, 'refresh unexpectedly restored departed region'
            assert not errors, f'page errors: {errors}'
            browser.close()
            print('PASS: Chromium bamboo manual save, two-key readback, full-page location restore, NPC interaction and village return')
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

if __name__ == '__main__':
    main()

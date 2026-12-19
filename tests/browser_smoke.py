#!/usr/bin/env python3
"""Exercise the original HTML5 demo in a real Chromium browser.

This is NOT an original-SWF plot, map, or battle-fidelity test.
"""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def walk_to_objective(page):
    button = page.locator('#step-route')
    for _ in range(400):
        if button.is_disabled():
            hint = page.locator('#quest-desc').inner_text()
            assert '已靠近' in hint, f'route stopped before reaching target: {hint}'
            return
        button.click()
    raise AssertionError('objective route did not finish within 400 steps')


def main():
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT))
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                executable_path=os.environ.get('BROWSER_EXECUTABLE') or None,
            )
            context = browser.new_context(accept_downloads=True, viewport={'width': 1440, 'height': 960})
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url, wait_until='networkidle')
            # Access to the localStorage property itself may throw before any
            # Storage method can be guarded. Startup must still fail closed.
            denied_context = browser.new_context()
            denied_context.add_init_script("Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('storage property denied', 'SecurityError'); } });")
            denied_page = denied_context.new_page()
            denied_errors = []
            denied_page.on('pageerror', lambda error: denied_errors.append(str(error)))
            denied_page.goto(url, wait_until='networkidle')
            assert '竹径存档状态不安全' in denied_page.get_by_role('alert').inner_text()
            assert not denied_errors, f'localStorage getter denial crashed startup: {denied_errors}'
            denied_context.close()
            page.wait_for_function("document.querySelector('#quest-desc').textContent.includes('下一步：')")
            page.wait_for_function("document.querySelector('.portrait img').naturalWidth > 0")
            assert page.locator('#silver').inner_text() == '10'
            assert page.locator('#attack-num').inner_text() == '12'
            assert '拳脚' in page.locator('#attack').inner_text()
            assert '12 伤害' in page.locator('#attack').inner_text()
            assert page.locator('#rematch').is_disabled()
            assert page.evaluate("document.querySelector('#game').getContext('2d').getImageData(10, 10, 1, 1).data[3] > 0")
            # A mouse click focuses the Save button; movement keys must still work
            # without requiring an undocumented click on the canvas/background.
            page.locator('#save').click()
            assert page.evaluate("document.activeElement.id") == 'save'
            page.keyboard.press('ArrowRight')
            page.locator('#save').click()
            assert page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x"
            ) == 6, 'focused game button swallowed the movement shortcut'
            # A legacy strict-v2 checkpoint must still load through the real UI.
            # This tests browser integration, not just the standalone adapter.
            legacy_game = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game"
            )
            legacy_game['version'] = 2
            legacy_game['player'].pop('mp')
            legacy_game['player'].pop('maxMp')
            page.evaluate(
                """game => localStorage.setItem(
                    'jianghu-q-save-v1', JSON.stringify(game)
                )""",
                legacy_game,
            )
            page.reload(wait_until='networkidle')
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            assert page.locator('#silver').inner_text() == '10'
            page.locator('#save').click()
            upgraded = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert upgraded['format'] == 'demo-event-envelope'
            assert upgraded['game']['player']['x'] == 6
            assert upgraded['eventHistory'] == {}
            # A fresh browser without a manual V2 save must survive bamboo refresh.
            # Importing a gate checkpoint changes live state only; it must not
            # silently create or overwrite the user's manual checkpoint.
            no_save_context = browser.new_context()
            no_save_page = no_save_context.new_page()
            no_save_page.on('pageerror', lambda error: errors.append(str(error)))
            no_save_page.goto(url, wait_until='networkidle')
            unsaved_gate = json.loads(json.dumps(upgraded))
            unsaved_gate['game']['player']['x'] = 24
            unsaved_gate['game']['player']['y'] = 7
            assert no_save_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) is None
            no_save_page.once('dialog', lambda dialog: dialog.accept())
            no_save_page.locator('#import-save-file').set_input_files({
                'name': 'unsaved-gate.json',
                'mimeType': 'application/json',
                'buffer': json.dumps(unsaved_gate).encode('utf-8'),
            })
            no_save_page.wait_for_function(
                "() => document.querySelector('#toast').textContent.includes('已导入当前游戏')"
            )
            # A silently dropped entry snapshot must block travel, even if
            # the independent bamboo-session storage would otherwise succeed.
            no_save_page.evaluate("""
                () => {
                    const original = Storage.prototype.setItem;
                    window.__restoreEntrySet = () => {
                        Storage.prototype.setItem = original;
                    };
                    Storage.prototype.setItem = function(key, value) {
                        if (key === 'newjingyong2:bamboo-entry:v1') return;
                        return original.call(this, key, value);
                    };
                }
            """)
            no_save_page.locator('#interact').click()
            assert '竹径存档提交失败，旧存档已恢复；未进入山径' in no_save_page.locator('#toast').inner_text()
            assert '竹风山径' not in no_save_page.locator('#quest-desc').inner_text()
            assert no_save_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None
            assert no_save_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-entry:v1')"
            ) is None, 'rejected entry snapshot must not leave an orphan checkpoint'
            assert no_save_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) is None
            no_save_page.evaluate("window.__restoreEntrySet()")
            no_save_page.locator('#interact').click()
            assert '竹风山径' in no_save_page.locator('#quest-desc').inner_text()
            assert no_save_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-entry:v1')"
            ) is not None
            assert no_save_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) is None
            no_save_page.reload(wait_until='networkidle')
            assert '竹风山径' in no_save_page.locator('#quest-desc').inner_text()
            for _ in range(9):
                no_save_page.keyboard.press('ArrowRight')
            no_save_page.keyboard.press('e')
            assert '竹风山径' not in no_save_page.locator('#quest-desc').inner_text()
            assert no_save_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-entry:v1')"
            ) is None
            assert no_save_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) is None, 'region recovery must not create a manual V2 save'
            no_save_context.close()
            # A Storage adapter may silently ignore removal of the manual save.
            # Reset must not discard the live run while the old save remains.
            reset_context = browser.new_context()
            reset_page = reset_context.new_page()
            reset_page.goto(url, wait_until='networkidle')
            reset_page.locator('#save').click()
            reset_page.keyboard.press('ArrowRight')
            reset_page.evaluate("""
                () => {
                    const original = Storage.prototype.removeItem;
                    window.__restoreResetRemove = () => { Storage.prototype.removeItem = original; };
                    Storage.prototype.removeItem = function(key) {
                        if (key === 'jianghu-q-save-v1') return;
                        return original.call(this, key);
                    };
                }
            """)
            reset_page.once('dialog', lambda dialog: dialog.accept())
            reset_page.locator('#new-game').click()
            assert '本机存档未能清除' in reset_page.locator('#toast').inner_text()
            assert reset_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x"
            ) == 5
            reset_page.locator('#save').click()
            assert reset_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x"
            ) == 6, 'failed reset discarded live progress'
            reset_page.evaluate("window.__restoreResetRemove()")
            reset_page.once('dialog', lambda dialog: dialog.accept())
            reset_page.locator('#new-game').click()
            assert reset_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) is None
            reset_context.close()
            # End-to-end exit route: button and G must share one-step movement,
            # survive a reload, and restore village navigation after E.
            route_context = browser.new_context()
            route_page = route_context.new_page()
            route_page.on('pageerror', lambda error: errors.append(str(error)))
            route_page.goto(url, wait_until='networkidle')
            route_gate = json.loads(json.dumps(upgraded))
            route_gate['game']['player']['x'] = 24
            route_gate['game']['player']['y'] = 7
            route_page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                json.dumps(route_gate),
            )
            route_page.once('dialog', lambda dialog: dialog.accept())
            route_page.locator('#load').click()
            route_page.locator('#interact').click()
            assert '竹风山径' in route_page.locator('#quest-desc').inner_text()
            assert route_page.locator('.scene-name').inner_text() == '竹风山径'
            assert route_page.locator('.scene-heading').get_attribute('aria-label') == '当前地图：竹风山径'
            assert route_page.locator('#quest-title').inner_text() == '竹风山径 · 探索'
            assert '守径人：' in route_page.locator('#quest-progress').inner_text()
            assert '可点击出口寻路按钮逐步前进' in route_page.locator('#quest-desc').inner_text()
            assert route_page.locator('#step-route').inner_text().startswith('向山径出口走一步（剩余 ')
            last = route_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            )
            # A route click must not advance live or persisted position when
            # the browser silently discards the bamboo session write.
            route_page.evaluate("""
                () => {
                    const original = Storage.prototype.setItem;
                    window.__restoreRouteSet = () => { Storage.prototype.setItem = original; };
                    Storage.prototype.setItem = function(key, value) {
                        if (key === 'newjingyong2:bamboo-session:v1') return;
                        return original.call(this, key, value);
                    };
                }
            """)
            route_page.locator('#step-route').click()
            assert '山径位置保存失败' in route_page.locator('#toast').inner_text()
            assert route_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == last, 'failed route click changed persisted position'
            route_page.evaluate("window.__restoreRouteSet()")
            route_page.reload(wait_until='networkidle')
            assert route_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == last, 'failed route click changed restored position'
            steps = 0
            for step in range(100):
                if route_page.locator('#step-route').is_disabled():
                    break
                if step % 2:
                    route_page.keyboard.press('g')
                else:
                    route_page.locator('#step-route').click()
                current = route_page.evaluate(
                    "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
                )
                assert abs(current['x'] - last['x']) + abs(current['y'] - last['y']) == 1, (
                    'exit navigation must persist exactly one orthogonal step'
                )
                last = current
                steps += 1
                if steps == 2:
                    route_page.reload(wait_until='networkidle')
                    assert '竹风山径' in route_page.locator('#quest-desc').inner_text()
                    assert route_page.locator('.scene-name').inner_text() == '竹风山径'
                    assert route_page.evaluate(
                        "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
                    ) == last, 'refresh lost the persisted route position'
            else:
                raise AssertionError('exit navigation exceeded 100 steps')
            assert steps > 2, 'route ended before reload coverage'
            assert route_page.locator('#step-route').is_disabled()
            route_page.keyboard.press('e')
            assert '竹风山径' not in route_page.locator('#quest-desc').inner_text()
            assert route_page.locator('.scene-name').inner_text() == '青竹村'
            assert route_page.locator('.scene-heading').get_attribute('aria-label') == '当前地图：青竹村'
            assert route_page.locator('#step-route').inner_text() == '沿任务路标走一步'
            assert route_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None
            # Returning from the region must clear the private entry snapshot,
            # without overwriting the manually saved village checkpoint.
            assert route_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-entry:v1')"
            ) is None, 'exit left a stale village entry snapshot'
            assert route_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            ) == route_gate, 'region travel overwrote the manual village checkpoint'
            route_page.reload(wait_until='networkidle')
            assert '竹风山径' not in route_page.locator('#quest-desc').inner_text()
            assert route_page.locator('#step-route').inner_text() == '沿任务路标走一步'
            assert route_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None, 'region resumed after successful exit and reload'
            route_context.close()
            # Exercise the independent bamboo scene in real Chromium, not merely
            # its source-level wiring. This is original demo content, not SWF fidelity.
            bamboo_context = browser.new_context()
            bamboo_page = bamboo_context.new_page()
            bamboo_page.on('pageerror', lambda error: errors.append(str(error)))
            bamboo_page.goto(url, wait_until='networkidle')
            gate_save = json.loads(json.dumps(upgraded))
            gate_save['game']['player']['x'] = 24
            gate_save['game']['player']['y'] = 7
            bamboo_page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                json.dumps(gate_save),
            )
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#load').click()
            # Reject entry when localStorage silently discards the region checkpoint.
            bamboo_page.evaluate("""
                () => {
                    const original = Storage.prototype.setItem;
                    window.__restoreBambooSet = () => { Storage.prototype.setItem = original; };
                    Storage.prototype.setItem = function(key, value) {
                        if (key === 'newjingyong2:bamboo-session:v1') return;
                        return original.call(this, key, value);
                    };
                }
            """)
            bamboo_page.locator('#interact').click()
            assert '竹径存档提交失败，旧存档已恢复' in bamboo_page.locator('#toast').inner_text()
            assert '竹风山径' not in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None
            # The two-key compensating transaction must also remove its private village snapshot.
            # Otherwise a stale snapshot can outlive a rejected travel attempt.
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-entry:v1')"
            ) is None, 'failed region entry left an orphan village snapshot'
            bamboo_page.evaluate("window.__restoreBambooSet()")
            bamboo_page.locator('#interact').click()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            # Failed movement writes must preserve the previous persisted position.
            bamboo_page.evaluate("""
                () => {
                    const original = Storage.prototype.setItem;
                    window.__restoreBambooSet = () => { Storage.prototype.setItem = original; };
                    Storage.prototype.setItem = function(key, value) {
                        if (key === 'newjingyong2:bamboo-session:v1') return;
                        return original.call(this, key, value);
                    };
                }
            """)
            bamboo_page.keyboard.press('ArrowRight')
            assert '山径位置保存失败' in bamboo_page.locator('#toast').inner_text()
            assert bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == {'x': 1, 'y': 4}
            bamboo_page.evaluate("window.__restoreBambooSet()")
            assert bamboo_page.locator('#save').is_disabled()
            assert bamboo_page.locator('#export-save').is_disabled()
            for _ in range(2):
                bamboo_page.keyboard.press('ArrowRight')
            stored_region = bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1'))"
            )
            assert stored_region['position'] == {'x': 3, 'y': 4}
            bamboo_page.reload(wait_until='networkidle')
            assert bamboo_page.locator('#save').is_disabled(), 'region did not restore after refresh'
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            # Actual Chromium click-to-route: a distant tile advances exactly
            # one legal step, while an obstacle click never changes the save.
            def click_bamboo_tile(x, y):
                geometry = bamboo_page.locator('#game').evaluate("""(canvas, tile) => {
                    const {x, y} = tile;
                    const rect = canvas.getBoundingClientRect();
                    const cell = Math.min(canvas.width / 12, canvas.height / 9);
                    const ox = (canvas.width - cell * 12) / 2;
                    const oy = (canvas.height - cell * 9) / 2;
                    return {
                        x: (ox + (x + .5) * cell) * rect.width / canvas.width,
                        y: (oy + (y + .5) * cell) * rect.height / canvas.height,
                    };
                }""", {"x": x, "y": y})
                bamboo_page.locator('#game').click(position=geometry)

            click_bamboo_tile(4, 3)  # blocked bamboo tile
            assert bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == {'x': 3, 'y': 4}, 'blocked canvas click moved the player'
            click_bamboo_tile(10, 4)  # distant exit: plan path, take one step
            assert bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == {'x': 4, 'y': 4}, 'distant canvas click must persist exactly one step'
            bamboo_page.reload(wait_until='networkidle')
            assert bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('newjingyong2:bamboo-session:v1')).position"
            ) == {'x': 4, 'y': 4}, 'canvas route step was lost on reload'
            for _ in range(6):
                bamboo_page.keyboard.press('ArrowRight')
            # A silent storage deletion failure must not exit the live region.
            bamboo_page.evaluate("""
                () => {
                    const original = Storage.prototype.removeItem;
                    window.__restoreExitRemove = () => { Storage.prototype.removeItem = original; };
                    Storage.prototype.removeItem = function(key) {
                        if (key === 'newjingyong2:bamboo-session:v1') return;
                        return original.call(this, key);
                    };
                }
            """)
            before_failed_exit = bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            )
            bamboo_page.keyboard.press('e')
            assert '无法清除山径记录' in bamboo_page.locator('#toast').inner_text()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.locator('#save').is_disabled()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == before_failed_exit
            bamboo_page.evaluate("window.__restoreExitRemove()")
            bamboo_page.keyboard.press('e')
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None, 'exiting region must clear the independent checkpoint'
            assert '竹风山径' not in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.locator('#save').is_enabled()
            assert bamboo_page.locator('#export-save').is_enabled()
            bamboo_page.locator('#save').click()
            returned = bamboo_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert (returned['game']['player']['x'], returned['game']['player']['y']) == (23, 7)
            # Corrupt legacy recovery data must fail closed: preserve the raw
            # value and prevent every game action, including loading a V2 save.
            bamboo_page.evaluate(
                "() => localStorage.setItem('newjingyong2:bamboo-session:v1', '{broken-json')"
            )
            bamboo_page.reload(wait_until='networkidle')
            assert '竹径存档状态不安全' in bamboo_page.get_by_role('alert').inner_text()
            assert bamboo_page.locator('#save').is_enabled()
            corrupt_legacy_raw = bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            )
            assert corrupt_legacy_raw == '{broken-json'
            quest_before_blocked_load = bamboo_page.locator('#quest-desc').inner_text()
            bamboo_page.locator('#load').dispatch_event('click')
            assert bamboo_page.locator('#quest-desc').inner_text() == quest_before_blocked_load, 'blocked startup must leave the visible game state unchanged'
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == corrupt_legacy_raw, 'blocked startup must preserve the corrupt recovery source'
            # Remove only this deliberately injected fixture, then reload to
            # continue independent V2/region lifecycle coverage.
            bamboo_page.evaluate(
                "() => localStorage.removeItem('newjingyong2:bamboo-session:v1')"
            )
            bamboo_page.reload(wait_until='networkidle')
            # Starting over must remove a valid region checkpoint as well as
            # the V2 game save; a subsequent refresh must not revive the region.
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#load').click()  # restore village x=23 from saved V2
            bamboo_page.keyboard.press('ArrowRight')  # approach gate x=24
            bamboo_page.locator('#interact').click()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            # Cancelling a reset must preserve the live region and its checkpoint.
            before_cancel = bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            )
            assert before_cancel is not None
            bamboo_page.once('dialog', lambda dialog: dialog.dismiss())
            bamboo_page.locator('#new-game').click()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == before_cancel, 'cancelled reset must preserve the region checkpoint'
            bamboo_page.reload(wait_until='networkidle')
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            # A storage adapter that silently ignores region deletion must not
            # reset the live game or discard its village save.
            bamboo_page.evaluate("""
                () => {
                    const original = Storage.prototype.removeItem;
                    window.__restoreRegionRemove = () => { Storage.prototype.removeItem = original; };
                    Storage.prototype.removeItem = function(key) {
                        if (key === 'newjingyong2:bamboo-session:v1') return;
                        return original.call(this, key);
                    };
                }
            """)
            village_before_failed_reset = bamboo_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            )
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#new-game').click()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == before_cancel
            assert bamboo_page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) == village_before_failed_reset
            # Loading/importing V2 while region cleanup is blocked must preserve
            # the live region and avoid reporting a successful replacement.
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#load').click()
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            assert '无法清除山径记录' in bamboo_page.locator('#toast').inner_text()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == before_cancel
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#import-save-file').set_input_files({
                'name': 'demo-v2.json',
                'mimeType': 'application/json',
                'buffer': json.dumps(gate_save).encode('utf-8'),
            })
            # File reading is asynchronous; the confirmation may occur later.
            bamboo_page.wait_for_function(
                "() => document.querySelector('#toast').textContent.includes('无法清除山径记录')"
            )
            assert '竹风山径' in bamboo_page.locator('#quest-desc').inner_text()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) == before_cancel
            bamboo_page.evaluate("window.__restoreRegionRemove()")
            bamboo_page.once('dialog', lambda dialog: dialog.accept())
            bamboo_page.locator('#new-game').click()
            assert bamboo_page.evaluate(
                "localStorage.getItem('newjingyong2:bamboo-session:v1')"
            ) is None
            bamboo_page.reload(wait_until='networkidle')
            assert '竹风山径' not in bamboo_page.locator('#quest-desc').inner_text()
            bamboo_context.close()
            # Non-empty replay metadata must survive the actual browser load/save path.
            # This is adapter persistence coverage, not an original-SWF event mapping.
            with_history = {**upgraded, 'eventHistory': {'demo_event_1': True}}
            page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                json.dumps(with_history),
            )
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            page.locator('#save').click()
            persisted = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert persisted['eventHistory'] == {'demo_event_1': True}
            page.reload(wait_until='networkidle')
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            page.locator('#save').click()
            assert page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1')).eventHistory"
            ) == {'demo_event_1': True}
            # Reset metadata to keep the remaining original-demo assertions isolated.
            page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                json.dumps(upgraded),
            )
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            # Canvas pointer coordinates must respect CSS scaling; each click moves one tile.
            canvas_box = page.locator('#game').bounding_box()
            assert canvas_box
            def click_tile(x, y):
                page.mouse.click(
                    canvas_box['x'] + canvas_box['width'] * (x + 0.5) / 25,
                    canvas_box['y'] + canvas_box['height'] * (y + 0.5) / 15,
                )
            click_tile(7, 8)
            page.locator('#save').click()
            assert page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x") == 7
            click_tile(6, 8)
            page.locator('#save').click()
            assert page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x") == 6
            page.keyboard.press('b')
            assert '背包：' in page.locator('#toast').inner_text()
            page.keyboard.press('j')
            assert '未接受' in page.locator('#toast').inner_text()

            walk_to_objective(page)
            page.locator('#interact').focus()
            assert page.evaluate("document.activeElement.id") == 'interact'
            page.keyboard.press('e')
            assert '清心草' in page.locator('#quest-progress').inner_text()
            # Real UI acceptance must produce exactly one replay marker in the envelope.
            page.locator('#save').click()
            accepted = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert accepted['eventHistory'] == {'demo_quest_accepted': True}
            assert accepted['game']['quest'] == 'active'
            # Acceptance metadata must survive a real reload and explicit UI load.
            # This is a demo marker, not a recovered jin.swf event.
            page.reload(wait_until='networkidle')
            assert page.locator('#silver').inner_text() == '10'
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            page.locator('#save').click()
            reloaded_acceptance = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert reloaded_acceptance['game']['quest'] == 'active'
            assert reloaded_acceptance['eventHistory'] == {'demo_quest_accepted': True}
            page.keyboard.press('Escape')  # dismiss dialogue without activating focused button
            assert not page.locator('#dialog').is_visible()
            walk_to_objective(page)
            page.locator('#interact').click()
            assert '清心草' in page.locator('#inventory').inner_text()
            page.locator('#interact').click()
            walk_to_objective(page)
            page.locator('#interact').click()
            assert page.locator('#combat').is_visible()
            assert page.locator('#drink').is_disabled(), 'empty combat potion button must be disabled'
            assert '0 包' in page.locator('#drink').inner_text()
            before_invalid_potion = page.locator('#journal').inner_text()
            page.keyboard.press('3')
            assert page.locator('#journal').inner_text() == before_invalid_potion, 'disabled potion shortcut must not create a fake turn'
            page.keyboard.press('Escape')
            assert page.locator('#combat').is_visible(), 'Escape must not silently abandon a battle'
            page.locator('#attack').click()
            assert '拳脚，造成 12 点伤害' in page.locator('#journal').inner_text()
            for _ in range(2):
                page.locator('#attack').click()
            assert not page.locator('#combat').is_visible()
            page.locator('#save').click()
            first_victory = page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).eventHistory")
            assert first_victory == {'demo_quest_accepted': True, 'demo_first_bandit_victory': True}
            walk_to_objective(page)
            page.locator('#interact').click()
            assert page.locator('#silver').inner_text() == '40'
            assert '竹纹短剑' in page.locator('#inventory').inner_text()
            page.locator('#save').click()
            completed_history = page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).eventHistory")
            assert completed_history == {**first_victory, 'demo_quest_completed': True}
            assert page.locator('#rest-village').is_disabled(), 'reward dialogue must block village rest'
            page.locator('#interact').click()
            # Two enemy counterattacks cost 12 HP; R restores exactly the missing 12.
            assert page.locator('#hp-num').inner_text() == '88 / 100'
            assert page.locator('#rest-village').is_enabled()
            assert '恢复 12 气血' in page.locator('#rest-village').inner_text()
            page.locator('#rest-village').focus()
            page.keyboard.press('r')
            assert page.locator('#hp-num').inner_text() == '100 / 100'
            assert page.locator('#rest-village').is_disabled()
            assert '恢复 12 点气血' in page.locator('#journal').inner_text()
            rested_journal = page.locator('#journal').inner_text()
            page.keyboard.press('r')
            assert page.locator('#journal').inner_text() == rested_journal, 'full-HP R must be a no-op'
            page.locator('#equip-weapon').click()
            assert page.locator('#attack-num').inner_text() == '16'
            assert '青竹剑' in page.locator('#attack').inner_text()
            assert '16 伤害' in page.locator('#attack').inner_text()
            assert page.locator('#rematch').is_enabled()
            page.locator('#rematch').click()
            assert page.locator('#combat').is_visible()
            assert page.locator('#rematch').is_disabled()
            page.locator('#attack').click()
            page.locator('#attack').click()
            assert not page.locator('#combat').is_visible()
            assert '再试胜利！不重复发放任务奖励' in page.locator('#journal').inner_text()
            assert page.locator('#silver').inner_text() == '40'
            assert page.locator('#inventory').inner_text().count('竹纹短剑') == 1
            page.locator('#save').click()
            after_rematch = page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).eventHistory")
            assert after_rematch == completed_history, 'rematch must not duplicate milestone events'
            # The button path must use the same capped heal rule as the R shortcut.
            assert page.locator('#hp-num').inner_text() == '94 / 100'
            assert '恢复 6 气血' in page.locator('#rest-village').inner_text()
            page.locator('#rest-village').click()
            assert page.locator('#hp-num').inner_text() == '100 / 100'
            assert page.locator('#rest-village').is_disabled()
            assert '恢复 6 点气血' in page.locator('#journal').inner_text()

            # Rejecting an older local checkpoint must preserve unsaved completed
            # progress AND its in-memory event replay history (not only UI silver).
            page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                json.dumps(accepted),
            )
            page.once('dialog', lambda dialog: dialog.dismiss())
            page.locator('#load').click()
            # Dismissing a stale checkpoint must not overwrite either the current
            # run or the original stored bytes before the player explicitly saves.
            assert page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1'))") == accepted
            assert page.locator('#silver').inner_text() == '40'
            assert page.locator('#hp-num').inner_text() == '100 / 100'
            assert page.locator('#inventory').inner_text().count('竹纹短剑') == 1
            assert page.locator('#rematch').is_enabled()
            page.locator('#save').click()
            after_cancelled_load = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert after_cancelled_load['game']['quest'] == 'completed'
            assert after_cancelled_load['eventHistory'] == completed_history, (
                'cancelled load must preserve in-memory completion markers'
            )
            page.reload(wait_until='networkidle')
            assert page.locator('#silver').inner_text() == '10'
            # Cancel local checkpoint preview: current run and stored checkpoint stay intact.
            load_previews = []
            page.once('dialog', lambda dialog: (load_previews.append(dialog.message), dialog.dismiss()))
            page.locator('#load').click()
            assert page.locator('#silver').inner_text() == '10'
            assert page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.quest") == 'completed'
            page.once('dialog', lambda dialog: (load_previews.append(dialog.message), dialog.accept()))
            page.locator('#load').click()
            assert page.locator('#silver').inner_text() == '40'
            assert page.locator('#attack-num').inner_text() == '16'
            assert len(load_previews) == 2
            assert all('银两 40' in message and '不会删除或修改本机存档' in message for message in load_previews)
            # Completed quest milestones must survive a second real UI reload/load.
            # This is original-demo persistence coverage, not SWF plot fidelity.
            page.locator('#save').click()
            page.reload(wait_until='networkidle')
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#load').click()
            assert page.locator('#silver').inner_text() == '40'
            assert page.locator('#rematch').is_enabled()
            page.locator('#save').click()
            restored_completion = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert restored_completion['game']['quest'] == 'completed'
            assert restored_completion['eventHistory'] == completed_history
            assert restored_completion['game']['player']['silver'] == 40
            # A rematch after loading a completed checkpoint must not replay rewards
            # or append milestone events; exercise the real UI, not the adapter alone.
            page.locator('#rematch').click()
            assert page.locator('#combat').is_visible()
            page.locator('#attack').click()
            page.locator('#attack').click()
            assert not page.locator('#combat').is_visible()
            assert page.locator('#silver').inner_text() == '40'
            assert page.locator('#inventory').inner_text().count('竹纹短剑') == 1
            page.locator('#save').click()
            after_restored_rematch = page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert after_restored_rematch['game']['quest'] == 'completed'
            assert after_restored_rematch['eventHistory'] == completed_history
            assert after_restored_rematch['game']['player']['silver'] == 40

            with page.expect_download() as download_info:
                page.locator('#export-save').click()
            download = download_info.value
            exported = json.loads(Path(download.path()).read_text(encoding='utf-8'))
            assert exported['format'] == 'demo-event-envelope' and exported['version'] == 1
            assert exported['game']['version'] == 3 and exported['game']['quest'] == 'completed'
            assert exported['eventHistory'] == {'demo_quest_accepted': True, 'demo_first_bandit_victory': True, 'demo_quest_completed': True}, 'quest milestones must survive save/export'

            fresh = browser.new_context(accept_downloads=True)
            imported_page = fresh.new_page()
            imported_page.on('pageerror', lambda error: errors.append(str(error)))
            imported_page.goto(url, wait_until='networkidle')
            # Import preview must not replace unsaved progress without consent.
            preview_messages = []
            imported_page.once('dialog', lambda dialog: (preview_messages.append(dialog.message), dialog.dismiss()))
            imported_page.locator('#import-save-file').set_input_files(download.path())
            imported_page.wait_for_function("document.querySelector('#toast').textContent.includes('已取消导入')")
            assert imported_page.locator('#silver').inner_text() == '10'
            assert imported_page.evaluate("localStorage.getItem('jianghu-q-save-v1')") is None
            imported_page.once('dialog', lambda dialog: (preview_messages.append(dialog.message), dialog.accept()))
            imported_page.locator('#import-save-file').set_input_files(download.path())
            imported_page.wait_for_function("document.querySelector('#silver').textContent === '40'")
            assert len(preview_messages) == 2
            assert all('银两 40' in message and '不会自动覆盖本机存档' in message for message in preview_messages)
            assert imported_page.locator('#attack-num').inner_text() == '16'
            # Imported completion milestones must be retained in memory, even
            # though importing does not silently write a local checkpoint.
            with imported_page.expect_download() as imported_download_info:
                imported_page.locator('#export-save').click()
            imported_export = json.loads(
                Path(imported_download_info.value.path()).read_text(encoding='utf-8')
            )
            assert imported_export['game']['quest'] == 'completed'
            assert imported_export['eventHistory'] == completed_history, (
                'accepted portable import must restore all completion milestones'
            )
            assert imported_page.evaluate("localStorage.getItem('jianghu-q-save-v1')") is None
            # Explicit save after portable import must persist the imported event
            # milestones; import alone must never write a local checkpoint.
            imported_page.locator('#save').click()
            imported_checkpoint = imported_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert imported_checkpoint['game']['quest'] == 'completed'
            assert imported_checkpoint['eventHistory'] == completed_history
            imported_page.reload(wait_until='networkidle')
            assert imported_page.locator('#silver').inner_text() == '10', 'checkpoint must require explicit load after refresh'
            imported_page.once('dialog', lambda dialog: dialog.accept())
            imported_page.locator('#load').click()
            assert imported_page.locator('#silver').inner_text() == '40'
            with imported_page.expect_download() as persisted_import_download:
                imported_page.locator('#export-save').click()
            persisted_import = json.loads(
                Path(persisted_import_download.value.path()).read_text(encoding='utf-8')
            )
            assert persisted_import['eventHistory'] == completed_history, (
                'explicitly saved imported milestones must survive refresh and load'
            )
            # Independent touch-enabled Chromium context at a narrow mobile viewport.
            # Only original-demo controls are tested; this is not source-SWF fidelity.
            mobile = browser.new_context(
                viewport={'width': 390, 'height': 844},
                device_scale_factor=1,
                is_mobile=True,
                has_touch=True,
                accept_downloads=True,
            )
            mobile_page = mobile.new_page()
            mobile_page.on('pageerror', lambda error: errors.append(str(error)))
            mobile_page.goto(url, wait_until='networkidle')
            mobile_page.wait_for_function("document.querySelector('#quest-desc').textContent.includes('下一步：')")
            assert mobile_page.locator('.mobile-pad').is_visible(), 'touch direction pad is hidden'
            assert mobile_page.locator('[data-direction="right"]').is_visible()
            assert mobile_page.evaluate(
                "document.querySelector('#game').getBoundingClientRect().width <= window.innerWidth"
            ), 'mobile game canvas extends beyond the viewport'
            mobile_page.locator('[data-direction="right"]').tap()
            mobile_page.locator('#save').tap()
            saved = mobile_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert saved['format'] == 'demo-event-envelope' and saved['version'] == 1
            assert (saved['game']['player']['x'], saved['game']['player']['y']) == (6, 8), (
                'touch direction must move exactly one walkable tile'
            )
            mobile_box = mobile_page.locator('#game').bounding_box()
            assert mobile_box
            def tap_tile(x, y):
                mobile_page.touchscreen.tap(
                    mobile_box['x'] + mobile_box['width'] * (x + 0.5) / 25,
                    mobile_box['y'] + mobile_box['height'] * (y + 0.5) / 15,
                )
            tap_tile(7, 8)
            mobile_page.locator('#save').tap()
            assert mobile_page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x") == 7
            tap_tile(6, 8)
            mobile_page.locator('#save').tap()
            assert mobile_page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.player.x") == 6
            mobile_page.reload(wait_until='networkidle')
            assert mobile_page.locator('#silver').inner_text() == '10'
            mobile_page.once('dialog', lambda dialog: dialog.accept())
            mobile_page.locator('#load').tap()
            with mobile_page.expect_download() as mobile_download:
                mobile_page.locator('#export-save').tap()
            restored = json.loads(Path(mobile_download.value.path()).read_text(encoding='utf-8'))
            assert restored['format'] == 'demo-event-envelope' and restored['version'] == 1
            assert (restored['game']['player']['x'], restored['game']['player']['y']) == (6, 8)
            route_button = mobile_page.locator('#step-route')
            for _ in range(400):
                if route_button.is_disabled():
                    assert '已靠近' in mobile_page.locator('#quest-desc').inner_text()
                    break
                route_button.tap()
            else:
                raise AssertionError('touch route did not reach the first NPC')
            mobile_page.locator('#interact').tap()
            assert '清心草' in mobile_page.locator('#quest-progress').inner_text()
            mobile_page.locator('#interact').tap()
            mobile_output = ROOT / 'reports' / 'browser_smoke_mobile.png'
            mobile_output.parent.mkdir(parents=True, exist_ok=True)
            mobile_page.screenshot(path=str(mobile_output), full_page=True)
            mobile.close()
            assert not errors, f'browser JavaScript errors: {errors}'
            output = ROOT / 'reports' / 'browser_smoke.png'
            output.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(output), full_page=True)
            # Restart must not erase a completed run or local checkpoint when cancelled.
            page.once('dialog', lambda dialog: dialog.dismiss())
            page.locator('#new-game').click()
            assert page.locator('#silver').inner_text() == '40'
            assert page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1')).game.quest") == 'completed'
            # Confirmed restart clears both current run and this browser's checkpoint.
            page.once('dialog', lambda dialog: dialog.accept())
            page.locator('#new-game').click()
            assert page.locator('#silver').inner_text() == '10'
            assert page.locator('#attack-num').inner_text() == '12'
            assert page.evaluate("localStorage.getItem('jianghu-q-save-v1')") is None
            page.reload(wait_until='networkidle')
            page.locator('#load').click()
            assert '没有有效的存档' in page.locator('#toast').inner_text()
            # A malformed event envelope must never be interpreted as a legacy save.
            # Reject it without a confirmation prompt, mutating progress, or deleting data.
            malformed = json.dumps({
                'format': 'demo-event-envelope',
                'version': 1,
                'game': {'version': 2},
                'eventHistory': {},
            })
            page.evaluate(
                "(raw) => localStorage.setItem('jianghu-q-save-v1', raw)",
                malformed,
            )
            page.locator('#load').click()
            assert '没有有效的存档' in page.locator('#toast').inner_text()
            assert page.locator('#silver').inner_text() == '10'
            assert page.evaluate(
                "localStorage.getItem('jianghu-q-save-v1')"
            ) == malformed, 'invalid checkpoint must remain available for manual recovery'
            # Local checkpoints obey the same UTF-8 64 KiB limit as portable imports.
            # This payload is short in JS code units but oversized in UTF-8 bytes.
            page.evaluate("localStorage.setItem('jianghu-q-save-v1', '汉'.repeat(22000))")
            assert page.evaluate("localStorage.getItem('jianghu-q-save-v1').length") == 22000
            page.locator('#load').click()
            assert '本机存档超过 64 KB' in page.locator('#toast').inner_text()
            assert page.locator('#silver').inner_text() == '10'
            assert page.evaluate("localStorage.getItem('jianghu-q-save-v1').length") == 22000
            # End-to-end original-demo technique flow: use only visible controls and route steps.
            # This deliberately verifies the UI boundary, not source-SWF combat fidelity.
            technique_context = browser.new_context(viewport={'width': 1440, 'height': 960})
            technique_page = technique_context.new_page()
            technique_page.on('pageerror', lambda error: errors.append(str(error)))
            technique_page.goto(url, wait_until='networkidle')
            walk_to_objective(technique_page)
            technique_page.locator('#interact').click()
            assert '清心草' in technique_page.locator('#quest-progress').inner_text() and '未接受' not in technique_page.locator('#quest-progress').inner_text()
            technique_page.locator('#interact').click()  # close the elder dialogue
            assert technique_page.locator('#learn-technique').is_enabled()
            assert technique_page.locator('#silver').inner_text() == '10'
            technique_page.locator('#learn-technique').click()
            silver_after_learning = technique_page.locator('#silver').inner_text()
            learning_diagnostics = technique_page.evaluate("""() => ({
                silver: document.querySelector('#silver')?.textContent,
                buttonText: document.querySelector('#learn-technique')?.textContent,
                buttonDisabled: document.querySelector('#learn-technique')?.disabled,
                toast: document.querySelector('#toast')?.textContent,
                questProgress: document.querySelector('#quest-progress')?.textContent,
                dialog: document.querySelector('#dialog')?.textContent,
                dialogHidden: document.querySelector('#dialog')?.classList.contains('hidden'),
                hp: document.querySelector('#hp-num')?.textContent,
                mp: document.querySelector('#mp-num')?.textContent
            })""")
            assert silver_after_learning == '5', (
                f"learning click did not settle expected silver 10→5; "
                f"observed={learning_diagnostics}"
            )
            assert technique_page.locator('#learn-technique').inner_text() == '已学会：竹影点穴'
            walk_to_objective(technique_page)  # collect the herb through the normal objective route
            technique_page.locator('#interact').click()
            assert '清心草' in technique_page.locator('#inventory').inner_text()
            technique_page.locator('#interact').click()
            walk_to_objective(technique_page)  # approach the trial opponent
            technique_page.locator('#interact').click()
            assert not technique_page.locator('#combat').is_hidden()
            assert technique_page.locator('#technique').is_enabled()
            assert '40 / 40' == technique_page.locator('#mp-num').inner_text()
            technique_page.locator('#technique').click()
            assert technique_page.locator('#mp-num').inner_text() == '32 / 40'
            assert '12/28' in technique_page.locator('#combat-info').inner_text()
            technique_page.locator('#attack').click()
            assert technique_page.locator('#combat').is_hidden()
            assert '试炼 ✓' in technique_page.locator('#quest-progress').inner_text()
            walk_to_objective(technique_page)  # return to the elder; save is forbidden in the pass
            technique_page.locator('#interact').click()
            assert '已完成' in technique_page.locator('#quest-progress').inner_text()
            technique_page.locator('#interact').click()  # dismiss completion dialogue
            technique_page.locator('#save').click()
            saved_technique = technique_page.evaluate(
                "JSON.parse(localStorage.getItem('jianghu-q-save-v1'))"
            )
            assert saved_technique['format'] == 'demo-event-envelope'
            assert saved_technique['techniqueProgression']['learned'] == ['bamboo_thrust']
            technique_page.reload(wait_until='networkidle')
            technique_page.once('dialog', lambda dialog: dialog.accept())
            technique_page.locator('#load').click()
            assert technique_page.locator('#learn-technique').inner_text() == '已学会：竹影点穴'
            # The completed demo quest grants 30 silver after the 5-silver lesson.
            # The saved checkpoint must therefore restore 35, not the pre-reward balance 5.
            assert technique_page.locator('#silver').inner_text() == '35'
            assert technique_page.locator('#rematch').is_enabled()
            technique_page.locator('#rematch').click()
            assert technique_page.locator('#technique').is_enabled()
            technique_page.locator('#technique').click()
            assert technique_page.locator('#mp-num').inner_text() == '24 / 40'
            assert '12/28' in technique_page.locator('#combat-info').inner_text()
            technique_context.close()
            print('PASS: Chromium canvas, complete original-demo playthrough, equipment, local save, JSON export/import, and import persistence boundary')
            fresh.close()
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == '__main__':
    main()

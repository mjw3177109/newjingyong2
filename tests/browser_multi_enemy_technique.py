#!/usr/bin/env python3
"""Chromium E2E for the original-demo learned technique in multi-enemy mode."""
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

def close_dialog(page):
    if not page.locator("#dialog").is_hidden():
        page.keyboard.press("Escape")
    assert page.locator("#dialog").is_hidden()

def advance_to_objective(page):
    close_dialog(page)
    route = page.locator("#step-route")
    for _ in range(400):
        if route.is_disabled():
            assert "已靠近" in page.locator("#quest-desc").inner_text()
            return
        route.click()
    raise AssertionError("objective route did not terminate")

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("BROWSER_EXECUTABLE") or None)
            context = browser.new_context(viewport={"width": 1440, "height": 960})
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")

            # Accept the original-demo quest at the elder, then learn the authored technique.
            advance_to_objective(page)
            page.keyboard.press("e")
            close_dialog(page)
            learn = page.locator("#learn-technique")
            assert learn.is_enabled(), "technique learning should be available beside the elder"
            learn.click()
            assert "已学会竹影点穴" in learn.inner_text() or "已学会" in learn.inner_text()

            # Complete the herb prerequisite and reach the trial entry gate.
            advance_to_objective(page)
            page.keyboard.press("e")
            close_dialog(page)
            advance_to_objective(page)
            assert "试炼者" in page.locator("#quest-desc").inner_text()
            page.locator("#start-multi-enemy").click()
            assert "群战试炼开始" in page.locator("#toast").inner_text()

            before = page.evaluate("""() => {
              const raw=localStorage.getItem('newjingyong2:multi-enemy-session:v1');
              const s=JSON.parse(raw), c=JSON.parse(s.combatSave), p=JSON.parse(s.checkpoint);
              return {mp:p.game.player.mp, enemies:c.encounter.enemies.map(e=>({id:e.id,hp:e.hp}))};
            }""")
            assert before["mp"] == 40, f"unexpected initial MP: {before['mp']}"
            mode = page.locator("#multi-enemy-technique")
            assert mode.is_enabled(), "learned technique control should be enabled during encounter"
            mode.click()
            assert "武功模式已开启" in page.locator("#toast").inner_text()
            # Three-lane roster centers are raider_a=(625,118), archer=(730,118),
            # scout=(835,118). The former 760 coordinate selected the archer instead.
            rect = page.locator("#game").bounding_box()
            page.locator("#game").click(position={"x": 835 * rect["width"] / 900, "y": 118 * rect["height"] / 540})
            after = page.evaluate("""() => {
              const raw=localStorage.getItem('newjingyong2:multi-enemy-session:v1');
              const s=JSON.parse(raw), c=JSON.parse(s.combatSave), p=JSON.parse(s.checkpoint);
              return {mp:p.game.player.mp, enemies:c.encounter.enemies.map(e=>({id:e.id,hp:e.hp}))};
            }""")
            assert after["mp"] == 32, f"technique MP cost not persisted: {after['mp']}"
            hp = {e["id"]:e["hp"] for e in after["enemies"]}
            assert hp["scout"] == 4, f"selected enemy did not receive technique damage: {hp}"
            assert hp["raider_a"] == 100, f"unselected enemy was affected: {hp}"
            assert hp["archer"] == before["enemies"][2]["hp"], f"wrong lane target was affected: {hp}"
            page.reload(wait_until="networkidle")
            restored = page.evaluate("""() => {
              const raw=localStorage.getItem('newjingyong2:multi-enemy-session:v1');
              const s=JSON.parse(raw), c=JSON.parse(s.combatSave), p=JSON.parse(s.checkpoint);
              return {mp:p.game.player.mp, enemies:c.encounter.enemies.map(e=>({id:e.id,hp:e.hp}))};
            }""")
            assert restored == after, "refresh did not restore technique MP and per-enemy HP"
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Exercise first combat victory checkpoint commit and rollback in real Chromium."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "jianghu-q-save-v1"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def walk_to_objective(page):
    route = page.locator("#step-route")
    for _ in range(100):
        if route.is_disabled():
            return
        route.click()
    raise AssertionError("could not reach the current objective")

def interact(page):
    page.keyboard.press("e")

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.environ.get("BROWSER_EXECUTABLE") or None)
            page = browser.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")

            # Complete the original-demo quest prerequisites through actual Canvas controls.
            walk_to_objective(page)
            interact(page)  # accept quest
            interact(page)  # dismiss dialogue
            walk_to_objective(page)
            interact(page)  # collect herb
            interact(page)  # dismiss dialogue
            walk_to_objective(page)
            interact(page)  # enter trial combat
            page.locator("#combat").wait_for(state="visible")

            # Two 12-damage attacks leave the demo opponent at 4 HP.
            page.locator("#attack").click()
            page.locator("#attack").click()
            before = page.evaluate(f"localStorage.getItem('{KEY}')")
            assert before, "quest checkpoint should already exist before combat victory"
            before_value = page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
            assert before_value["game"]["combat"] is None
            assert before_value["eventHistory"].get("demo_first_bandit_victory") is not True

            # Silently discard only the victory checkpoint write.
            page.evaluate("""() => {
                const original = Storage.prototype.setItem;
                window.__restoreCombatSet = () => { Storage.prototype.setItem = original; };
                Storage.prototype.setItem = function(key, value) {
                    if (key === "jianghu-q-save-v1") return;
                    return original.call(this, key, value);
                };
            }""")
            page.locator("#attack").click()
            page.wait_for_function("document.querySelector('#toast').textContent.includes('任务保存失败')")
            after = page.evaluate(f"localStorage.getItem('{KEY}')")
            assert after == before, "failed victory commit must preserve the previous checkpoint"
            assert page.locator("#combat").is_visible(), "failed commit must not publish victory"
            assert not errors, f"page errors: {errors}"

            # Retry with Storage restored; the victory must commit and survive reload.
            page.evaluate("window.__restoreCombatSet()")
            page.locator("#attack").click()
            page.wait_for_function(f"""() => {{
                const raw = localStorage.getItem('{KEY}');
                if (!raw) return false;
                const value = JSON.parse(raw);
                return value.format === "demo-event-envelope" &&
                    value.game.flags.banditBeaten === true &&
                    value.game.combat === null &&
                    value.eventHistory.demo_first_bandit_victory === true;
            }}""")
            page.reload(wait_until="networkidle")
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("#load").click()
            restored = page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
            assert restored["game"]["flags"]["banditBeaten"] is True
            assert restored["eventHistory"]["demo_first_bandit_victory"] is True
            assert not errors, f"page errors: {errors}"
            browser.close()
            print("PASS: first combat victory rolls back on silent Storage loss, then commits and restores after reload")
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

if __name__ == "__main__":
    main()

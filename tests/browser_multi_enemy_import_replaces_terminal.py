#!/usr/bin/env python3
"""Verify importing a save clears a terminal multi-enemy checkpoint before publishing state."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SESSION_KEY = "newjingyong2:multi-enemy-session:v1"
SAVE_KEY = "jianghu-q-save-v1"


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
            browser = playwright.chromium.launch(
                headless=True, executable_path=os.environ.get("BROWSER_EXECUTABLE") or None
            )
            context = browser.new_context(viewport={"width": 1440, "height": 960})
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")

            # Produce a valid, distinguishable pre-combat save for import.
            advance_to_objective(page)
            page.keyboard.press("e")
            close_dialog(page)
            learn = page.locator("#learn-technique")
            assert learn.is_enabled(), "technique learning should be available beside the elder"
            learn.click()
            assert "已学会竹影点穴" in page.locator("#toast").inner_text()
            advance_to_objective(page)
            page.keyboard.press("e")
            close_dialog(page)
            advance_to_objective(page)
            page.locator("#save").click()
            imported_raw = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert imported_raw, "pre-combat local save should exist"
            imported_checkpoint = json.loads(imported_raw)

            # Start and finish the approved demo encounter, leaving a terminal v2 envelope.
            page.locator("#start-multi-enemy").click()
            for _ in range(12):
                raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
                assert raw, "active/terminal multi-enemy session should exist"
                envelope = json.loads(raw)
                if envelope["combatSave"] is None:
                    break
                combat = json.loads(envelope["combatSave"])
                alive = [e for e in combat["encounter"]["enemies"] if e["hp"] > 0]
                if not alive:
                    break
                target = "raider_a" if any(e["id"] == "raider_a" for e in alive) else alive[0]["id"]
                point = {"raider_a": {"x": 650, "y": 118}, "scout": {"x": 760, "y": 118}}[target]
                page.locator("#game").click(position=point)

            terminal_raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
            assert terminal_raw, "terminal checkpoint must exist before import"
            terminal = json.loads(terminal_raw)
            assert terminal["combatSave"] is None
            assert json.loads(terminal["checkpoint"])["game"]["flags"]["banditBeaten"] is True

            # Import the earlier valid checkpoint. It must clear the terminal session,
            # otherwise startup recovery would overwrite the imported progress on reload.
            payload = {"name": "pre-combat-save.json", "mimeType": "application/json", "buffer": imported_raw.encode()}
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("#import-save-file").set_input_files(payload)
            page.wait_for_function(
                "() => document.querySelector('#toast').textContent.includes('已导入当前游戏')"
            )
            assert page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY) is None

            # Import itself remains in-memory by design; save explicitly, then reload.
            page.locator("#save").click()
            persisted = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert persisted == imported_raw
            page.reload(wait_until="networkidle")
            assert page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY) is None
            restored = json.loads(page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY))
            assert restored == imported_checkpoint
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

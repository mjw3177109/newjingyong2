#!/usr/bin/env python3
"""Canvas herb pickup: E-key bridge, verified checkpoint, reload and duplicate rejection."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SAVE_KEY = "jianghu-q-save-v1"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.environ.get("BROWSER_EXECUTABLE") or None)
            page = browser.new_page(viewport={"width": 1440, "height": 960})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("dialog", lambda dialog: dialog.accept())
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")

            # Original demo spawn is (5,8); walk to (11,10), adjacent to herb at (12,10).
            for _ in range(6):
                page.keyboard.press("d")
            for _ in range(2):
                page.keyboard.press("s")
            page.keyboard.press("e")

            toast = page.locator("#toast").inner_text()
            assert "已采集清心草" in toast, f"pickup bridge did not report success: {toast}"
            inventory = page.locator("#inventory").inner_text()
            assert "清心草" in inventory, "inventory UI did not show herb"

            raw = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert raw, "pickup did not persist a checkpoint"
            checkpoint = json.loads(raw)
            assert checkpoint["game"]["flags"]["herbTaken"] is True
            assert "清心草" in checkpoint["game"]["inventory"]

            # Full document reload, then use the existing explicit Load action.
            page.reload(wait_until="networkidle")
            page.locator("#load").click()
            assert "清心草" in page.locator("#inventory").inner_text(), "manual load did not restore collected herb"
            before = page.locator("#inventory").inner_text()
            page.keyboard.press("e")
            after = page.locator("#inventory").inner_text()
            assert after == before, "duplicate interaction changed inventory after reload"
            assert not errors, f"browser page errors: {errors}"
            browser.close()
            print("PASS: Canvas E-key herb pickup, exact checkpoint persistence, full reload/manual restore and duplicate rejection")
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

if __name__ == "__main__":
    main()

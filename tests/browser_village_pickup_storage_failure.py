#!/usr/bin/env python3
"""Prove failed checkpoint writes preserve the previous save and allow retry."""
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
            page.add_init_script("""
              (() => {
                const original = Storage.prototype.setItem;
                window.__failPickupCheckpointWrite = false;
                Storage.prototype.setItem = function(key, value) {
                  if (key === "jianghu-q-save-v1" && window.__failPickupCheckpointWrite) {
                    // Fail only the attempted pickup write; let the transaction's
                    // compensating write restore the previous checkpoint bytes.
                    window.__failPickupCheckpointWrite = false;
                    throw new DOMException("simulated quota/write failure", "QuotaExceededError");
                  }
                  return original.call(this, key, value);
                };
              })();
            """)
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")
            for _ in range(6):
                page.keyboard.press("d")
            for _ in range(2):
                page.keyboard.press("s")

            # Establish a valid pre-existing checkpoint. The failure must restore
            # these exact bytes rather than merely leave an empty storage slot.
            page.locator("#save").click()
            baseline = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert baseline, "could not establish the pre-existing checkpoint"
            before = page.locator("#inventory").inner_text()

            page.evaluate("window.__failPickupCheckpointWrite = true")
            page.keyboard.press("e")
            failed_toast = page.locator("#toast").inner_text()
            assert "采集存档失败" in failed_toast, f"expected rollback notice, got: {failed_toast}"
            assert page.locator("#inventory").inner_text() == before, "inventory changed despite failed persistence"
            raw = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert raw == baseline, "failed pickup did not preserve the exact previous checkpoint"

            # Remove the injected fault and retry without reloading: the herb must
            # still be present and the in-memory state must still be uncollected.
            page.evaluate("window.__failPickupCheckpointWrite = false")
            page.keyboard.press("e")
            success_toast = page.locator("#toast").inner_text()
            assert "已采集清心草" in success_toast, f"retry did not collect after storage recovery: {success_toast}"
            assert "清心草" in page.locator("#inventory").inner_text(), "successful retry did not update inventory"
            raw = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert raw and '"herbTaken":true' in raw, "successful retry did not persist the pickup flag"
            assert raw != baseline, "successful retry did not replace the previous checkpoint"
            assert not errors, f"browser page errors: {errors}"
            browser.close()
            print("PASS: failed pickup preserves the exact prior checkpoint; retry succeeds after storage recovery")
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

if __name__ == "__main__":
    main()

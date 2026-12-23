#!/usr/bin/env python3
"""Verify village NPC quest acceptance commits before Canvas state publication."""
import json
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

def reach_elder(page):
    route = page.locator("#step-route")
    for _ in range(100):
        if route.is_disabled():
            return
        route.click()
    raise AssertionError("could not reach the current NPC objective")

def accept_dialog(page):
    page.keyboard.press("e")

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.environ.get("BROWSER_EXECUTABLE") or None)

            # Success path: the NPC action itself must persist the event envelope.
            page = browser.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")
            reach_elder(page)
            accept_dialog(page)
            page.wait_for_function("""() => {
                const raw = localStorage.getItem("jianghu-q-save-v1");
                if (!raw) return false;
                const value = JSON.parse(raw);
                return value.format === "demo-event-envelope" &&
                    value.game.quest === "active" &&
                    value.eventHistory.demo_quest_accepted === true;
            }""")
            committed = page.evaluate("localStorage.getItem('jianghu-q-save-v1')")
            page.reload(wait_until="networkidle")
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("#load").click()
            restored = page.evaluate("JSON.parse(localStorage.getItem('jianghu-q-save-v1'))")
            assert restored["game"]["quest"] == "active"
            assert restored["eventHistory"]["demo_quest_accepted"] is True
            assert page.locator("#quest-progress").inner_text() != ""
            assert not errors, f"page errors: {errors}"

            # Failure path: silently discard the NPC checkpoint write. The
            # transaction must compensate, and the live quest state must not publish.
            failed = browser.new_page()
            failed.on("pageerror", lambda error: errors.append(str(error)))
            failed.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")
            reach_elder(failed)
            before = failed.locator("#quest-progress").inner_text()
            failed.evaluate("""() => {
                const original = Storage.prototype.setItem;
                window.__restoreNpcSet = () => { Storage.prototype.setItem = original; };
                Storage.prototype.setItem = function(key, value) {
                    if (key === "jianghu-q-save-v1") return;
                    return original.call(this, key, value);
                };
            }""")
            accept_dialog(failed)
            failed.wait_for_function("document.querySelector('#toast').textContent.includes('任务保存失败')")
            assert failed.evaluate("localStorage.getItem('jianghu-q-save-v1')") is None
            assert failed.locator("#quest-progress").inner_text() == before, "failed NPC commit published quest progress"
            failed.evaluate("window.__restoreNpcSet()")
            assert not errors, f"page errors: {errors}"
            browser.close()
            print("PASS: NPC quest acceptance is persisted before publication; silent write loss leaves live state unchanged")
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Chromium E2E for multi-enemy retreat and session-clear rollback.

Exercises only the original HTML5 demo, not jin.swf semantics.
"""
import os
import threading
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SESSION_KEY = "newjingyong2:multi-enemy-session:v1"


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


def enter_trial(page):
    advance_to_objective(page)
    page.keyboard.press("e")
    advance_to_objective(page)
    page.keyboard.press("e")
    close_dialog(page)
    advance_to_objective(page)
    assert "试炼者" in page.locator("#quest-desc").inner_text()
    page.locator("#start-multi-enemy").click()
    assert "群战试炼开始" in page.locator("#toast").inner_text()


def read_session(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert raw, "multi-enemy session missing"
    saved = json.loads(raw)
    return json.loads(saved["combatSave"]), json.loads(saved["checkpoint"])


def main():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/index.html"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                executable_path=os.environ.get("BROWSER_EXECUTABLE") or None,
            )
            context = browser.new_context(viewport={"width": 1440, "height": 960})
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(url, wait_until="networkidle")
            enter_trial(page)

            flee = page.locator("#multi-enemy-flee")
            assert flee.is_visible() and flee.is_enabled()
            before_combat, before_checkpoint = read_session(page)
            before_hp = before_checkpoint["game"]["player"]["hp"]
            before_position = before_checkpoint["game"]["player"]
            before_encounter = before_combat["encounter"]

            # removeItem throws before deleting: retreat must be cancelled and
            # the durable encounter must remain recoverable.
            page.evaluate("""(key) => {
                const original = Storage.prototype.removeItem;
                Storage.prototype.removeItem = function (name) {
                    if (name === key) throw new DOMException("injected remove failure", "SecurityError");
                    return original.call(this, name);
                };
                window.__restoreRemove = () => { Storage.prototype.removeItem = original; };
            }""", SESSION_KEY)
            flee.click()
            expect(page.locator("#toast")).to_contain_text("撤离已取消", timeout=3000)
            failed_combat, failed_checkpoint = read_session(page)
            assert failed_combat == before_combat
            assert failed_checkpoint == before_checkpoint
            assert flee.is_enabled()
            page.evaluate("window.__restoreRemove()")

            # removeItem succeeds but the immediate verification read fails once.
            # The storage helper must restore the previous serialized session.
            page.evaluate("""(key) => {
                const originalGet = Storage.prototype.getItem;
                const originalRemove = Storage.prototype.removeItem;
                let removed = false;
                let failOnce = true;
                Storage.prototype.removeItem = function (name) {
                    const result = originalRemove.call(this, name);
                    if (name === key) removed = true;
                    return result;
                };
                Storage.prototype.getItem = function (name) {
                    if (name === key && removed && failOnce) {
                        failOnce = false;
                        throw new DOMException("injected read-back failure", "SecurityError");
                    }
                    return originalGet.call(this, name);
                };
                window.__restoreRead = () => {
                    Storage.prototype.getItem = originalGet;
                    Storage.prototype.removeItem = originalRemove;
                };
            }""", SESSION_KEY)
            flee.click()
            assert "撤离已取消" in page.locator("#toast").inner_text()
            page.evaluate("window.__restoreRead()")
            restored_combat, restored_checkpoint = read_session(page)
            assert restored_combat == before_combat
            assert restored_checkpoint == before_checkpoint
            assert flee.is_enabled()

            # A normal retry clears the session without enemy retaliation,
            # HP loss, or movement; a refresh must not resurrect the encounter.
            flee.click()
            toast = page.locator("#toast").inner_text()
            assert "已撤离群战" in toast, f"retreat did not complete: {toast!r}"
            assert page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY) is None
            assert page.locator("#multi-enemy-flee").is_disabled()
            page.reload(wait_until="networkidle")
            assert page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY) is None
            assert page.locator("#multi-enemy-flee").is_disabled()
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

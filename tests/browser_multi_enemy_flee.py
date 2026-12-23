#!/usr/bin/env python3
"""Chromium E2E for multi-enemy retreat persistence and rollback.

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
    expect(page.locator("#toast")).to_contain_text("群战试炼开始")


def read_envelope(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert raw, "multi-enemy terminal/session envelope missing"
    return json.loads(raw)


def assert_active_envelope(page, expected_raw):
    current = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert current == expected_raw, "failed retreat changed the durable session"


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
            before_raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
            before = json.loads(before_raw)
            assert before["version"] == 2 and before["combatSave"] is not None

            # Retreat writes a terminal V2 envelope; it does not remove the key.
            # A throwing setItem must cancel the action and preserve the old bytes.
            page.evaluate("""(key) => {
                const original = Storage.prototype.setItem;
                Storage.prototype.setItem = function (name, value) {
                    if (name === key) throw new DOMException("injected write failure", "SecurityError");
                    return original.call(this, name, value);
                };
                window.__restoreSet = () => { Storage.prototype.setItem = original; };
            }""", SESSION_KEY)
            flee.click()
            expect(page.locator("#toast")).to_contain_text("撤离已取消", timeout=3000)
            assert_active_envelope(page, before_raw)
            assert flee.is_enabled()
            page.evaluate("window.__restoreSet()")

            # A silent write drop must also fail exact read-back and roll back.
            page.evaluate("""(key) => {
                const original = Storage.prototype.setItem;
                let dropOnce = true;
                Storage.prototype.setItem = function (name, value) {
                    if (name === key && dropOnce) { dropOnce = false; return; }
                    return original.call(this, name, value);
                };
                window.__restoreDrop = () => { Storage.prototype.setItem = original; };
            }""", SESSION_KEY)
            flee.click()
            expect(page.locator("#toast")).to_contain_text("撤离已取消", timeout=3000)
            page.evaluate("window.__restoreDrop()")
            assert_active_envelope(page, before_raw)
            assert flee.is_enabled()

            # A normal retry persists the terminal checkpoint, with no active combat.
            flee.click()
            expect(page.locator("#toast")).to_contain_text("已撤离群战", timeout=3000)
            terminal_raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
            terminal = json.loads(terminal_raw)
            assert terminal["version"] == 2
            assert terminal["combatSave"] is None
            before_game = json.loads(before["checkpoint"])["game"]
            terminal_game = json.loads(terminal["checkpoint"])["game"]
            # Retreat intentionally appends a journal entry. All other game
            # state must remain equivalent at the parsed-object level.
            before_game_without_journal = {
                key: value for key, value in before_game.items() if key != "journal"
            }
            terminal_game_without_journal = {
                key: value for key, value in terminal_game.items() if key != "journal"
            }
            assert terminal_game_without_journal == before_game_without_journal
            assert terminal_game["journal"] != before_game["journal"]
            assert page.locator("#multi-enemy-flee").is_disabled()

            page.reload(wait_until="networkidle")
            restored = read_envelope(page)
            assert restored["version"] == 2
            assert restored["combatSave"] is None
            assert restored["checkpoint"] == terminal["checkpoint"]
            assert page.locator("#multi-enemy-flee").is_disabled()
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Chromium E2E for the dedicated multi-enemy guard control.

This covers only the original HTML5 demo, not original SWF combat semantics.
"""
import os
import threading
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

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
    assert ("接受原创演示任务" in page.locator("#quest-desc").inner_text()
            or "清心草" in page.locator("#quest-desc").inner_text())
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

            guard = page.locator("#multi-enemy-guard")
            assert guard.is_visible(), "dedicated guard control is not visible"
            assert guard.is_enabled(), "guard control is disabled during an active encounter"
            before_combat, before_checkpoint = read_session(page)
            before_hp = before_checkpoint["game"]["player"]["hp"]

            # Fault-inject the browser storage boundary before a successful turn.
            # A rejected write must leave both the last durable session and live UI
            # state untouched; then restore the native method and retry normally.
            page.evaluate("""(key) => {
                const original = Storage.prototype.setItem;
                Storage.prototype.setItem = function (name, value) {
                    if (name === key) throw new DOMException("injected quota failure", "QuotaExceededError");
                    return original.call(this, name, value);
                };
                window.__restoreStorageWrite = () => { Storage.prototype.setItem = original; };
            }""", SESSION_KEY)
            guard.click()
            failed_toast = page.locator("#toast").inner_text()
            assert "防御状态未能安全保存" in failed_toast, (
                f"failed persistence was not reported safely: {failed_toast!r}"
            )
            failed_combat, failed_checkpoint = read_session(page)
            assert failed_combat == before_combat, "failed write changed durable encounter"
            assert failed_checkpoint == before_checkpoint, "failed write changed durable checkpoint"
            assert guard.is_enabled(), "failed write left the guard control locked"
            page.evaluate("window.__restoreStorageWrite()")

            guard.click()
            toast = page.locator("#toast").inner_text()
            assert "防御成功" in toast, f"guard action did not complete: {toast!r}"
            after_combat, after_checkpoint = read_session(page)
            after_hp = after_checkpoint["game"]["player"]["hp"]
            assert 0 < after_hp < before_hp, "guard did not apply an enemy phase"
            assert after_combat["encounter"] != before_combat["encounter"], (
                "guard did not advance the persisted encounter round"
            )
            assert page.locator("#multi-enemy-guard").is_enabled()

            expected_hp = after_hp
            expected_encounter = after_combat["encounter"]
            page.reload(wait_until="networkidle")
            restored_combat, restored_checkpoint = read_session(page)
            assert restored_checkpoint["game"]["player"]["hp"] == expected_hp, (
                "refresh did not restore HP after guarding"
            )
            assert restored_combat["encounter"] == expected_encounter, (
                "refresh did not restore the post-guard encounter"
            )
            assert page.locator("#multi-enemy-guard").is_enabled()
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

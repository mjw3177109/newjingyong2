#!/usr/bin/env python3
"""Chromium E2E for the persistent Bamboo quarantine startup gate.

Only tests original HTML5 application infrastructure; no jin.swf story data.
"""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "jianghu-q:bamboo-recovery-quarantine:v1"
VALID = '{"schema":1,"quarantined":true,"reason":"rollback-failed","createdAt":1760000000000}'


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def open_page(browser, marker=None, deny_read=False):
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    if marker is not None:
        context.add_init_script(
            f"if (location.protocol === 'http:') localStorage.setItem({KEY!r}, {marker!r});"
        )
    if deny_read:
        context.add_init_script(
            f"""(() => {{
                const key = {KEY!r};
                const original = Storage.prototype.getItem;
                Storage.prototype.getItem = function (name) {{
                    if (name === key) throw new DOMException("injected storage denial", "SecurityError");
                    return original.call(this, name);
                }};
            }})();"""
        )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    return context, page, errors


def assert_blocked(page):
    gate = page.get_by_role("alert")
    assert gate.is_visible(), "quarantine startup gate is not visible"
    assert page.get_by_role("heading", name="旧存档恢复已暂停").is_visible()
    assert "不会进入新游戏" in gate.inner_text()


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

            # Valid marker: startup is blocked and remains blocked after refresh.
            context, page, errors = open_page(browser, VALID)
            page.goto(url, wait_until="networkidle")
            assert_blocked(page)
            original = page.evaluate("(key) => localStorage.getItem(key)", KEY)
            assert original == VALID
            page.locator("#new-game").click(force=True)
            assert_blocked(page)
            page.reload(wait_until="networkidle")
            assert_blocked(page)
            assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == original
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()

            # Corrupt marker is preserved and fails closed across refresh.
            context, page, errors = open_page(browser, "{broken")
            page.goto(url, wait_until="networkidle")
            assert_blocked(page)
            assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == "{broken"
            page.reload(wait_until="networkidle")
            assert_blocked(page)
            assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == "{broken"
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()

            # Storage read denial also fails closed; do not fall through to new game.
            context, page, errors = open_page(browser, deny_read=True)
            page.goto(url, wait_until="networkidle")
            assert_blocked(page)
            page.reload(wait_until="networkidle")
            assert_blocked(page)
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()

            # Storage write denial: exercise the real quarantine module with a
            # browser-side Storage-shaped object whose setItem throws. This
            # verifies the API fails closed, but deliberately does not claim
            # cross-refresh persistence when the browser refuses the write.
            context, page, errors = open_page(browser)
            page.goto(url, wait_until="networkidle")
            result = page.evaluate("""async () => {
                const { persistBambooRecoveryQuarantine } =
                    await import('./src/bamboo-persistent-quarantine.js');
                const denied = {
                    getItem() { return null; },
                    setItem() { throw new DOMException('quota denied', 'QuotaExceededError'); }
                };
                const missing = { getItem() { return null; } };
                return {
                    denied: persistBambooRecoveryQuarantine(denied, 'rollback-failed'),
                    missing: persistBambooRecoveryQuarantine(missing, 'rollback-failed')
                };
            }""")
            assert result["denied"]["status"] == "blocked"
            assert result["denied"]["reason"] == "storage-write-failed"
            assert result["missing"]["status"] == "blocked"
            assert result["missing"]["reason"] == "storage-unavailable"
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

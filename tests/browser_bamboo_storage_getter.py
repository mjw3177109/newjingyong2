#!/usr/bin/env python3
"""Verify denied Window.localStorage access fails closed before Canvas recovery."""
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


def main():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/index.html"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                executable_path=os.environ.get("BROWSER_EXECUTABLE") or None,
            )
            context = browser.new_context()
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script("""
                Object.defineProperty(window, "localStorage", {
                    configurable: true,
                    get() { throw new DOMException("storage denied", "SecurityError"); }
                });
            """)
            page.goto(url, wait_until="networkidle")
            page.wait_for_function(
                "() => document.querySelector('#toast').textContent.includes('旧存档恢复已安全暂停')"
            )
            assert page.locator("#quest-desc").is_visible()
            before = page.locator("#toast").inner_text()
            page.locator("#interact").click()
            assert page.locator("#toast").inner_text() == before, (
                "the startup recovery lock must swallow game input"
            )
            assert not errors, f"unexpected browser errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


if __name__ == "__main__":
    main()

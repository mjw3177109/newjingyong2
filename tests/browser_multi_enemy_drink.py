#!/usr/bin/env python3
"""Chromium E2E for the original-demo multi-enemy potion command."""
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
            return
        route.click()
    raise AssertionError("objective route did not terminate")


def enter_trial_with_potion(page):
    advance_to_objective(page)
    page.keyboard.press("e")
    advance_to_objective(page)

    # Buy one original-demo potion through the real map and NPC interaction.
    canvas = page.locator("#game")
    # Try free tiles adjacent to the merchant; never path to the occupied NPC tile.
    for target_x, target_y in [(15, 9), (17, 9), (16, 8), (16, 10)]:
        for _ in range(40):
            page.locator("#save").click()
            raw = page.evaluate("(key) => localStorage.getItem(key)", "jianghu-q-save-v1")
            player = json.loads(raw)["game"]["player"]
            if abs(player["x"] - 16) + abs(player["y"] - 9) <= 1:
                break
            canvas.click(position={"x": target_x * 36 + 18, "y": target_y * 36 + 18})
        page.locator("#save").click()
        raw = page.evaluate("(key) => localStorage.getItem(key)", "jianghu-q-save-v1")
        player = json.loads(raw)["game"]["player"]
        if abs(player["x"] - 16) + abs(player["y"] - 9) <= 1:
            break
    assert abs(player["x"] - 16) + abs(player["y"] - 9) <= 1, f"could not reach merchant: {player}"
    page.keyboard.press("e")
    assert "回春散" in page.locator("#dialog").inner_text(), "merchant did not sell a potion"
    close_dialog(page)

    advance_to_objective(page)
    page.keyboard.press("e")
    advance_to_objective(page)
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
            enter_trial_with_potion(page)

            # Take one real enemy turn first so the potion has a non-zero heal.
            canvas = page.locator("#game")
            canvas.click(position={"x": 650, "y": 118})
            first_toast = page.locator("#toast").inner_text()
            assert "攻击命中" in first_toast, f"initial attack failed: {first_toast!r}"
            before_combat, before_checkpoint = read_session(page)
            before_hp = before_checkpoint["game"]["player"]["hp"]
            before_items = before_checkpoint["game"]["inventory"].count("回春散")
            assert before_items == 1 and 0 < before_hp < 100

            drink = page.locator("#multi-enemy-drink")
            assert drink.is_visible() and drink.is_enabled()

            # A failed session write must roll back the in-memory potion use.
            page.evaluate("""(key) => {
                const original = Storage.prototype.setItem;
                Storage.prototype.setItem = function (name, value) {
                    if (name === key) throw new DOMException("injected quota failure", "QuotaExceededError");
                    return original.call(this, name, value);
                };
                window.__restoreStorageWrite = () => { Storage.prototype.setItem = original; };
            }""", SESSION_KEY)
            drink.click()
            failed_toast = page.locator("#toast").inner_text()
            assert "服药状态未能安全保存" in failed_toast, (
                f"failed persistence was not reported safely: {failed_toast!r}"
            )
            failed_combat, failed_checkpoint = read_session(page)
            assert failed_combat == before_combat
            assert failed_checkpoint == before_checkpoint
            page.evaluate("window.__restoreStorageWrite()")

            drink.click()
            toast = page.locator("#toast").inner_text()
            assert "恢复" in toast and "受到反击" in toast, f"drink turn failed: {toast!r}"
            after_combat, after_checkpoint = read_session(page)
            assert after_checkpoint["game"]["inventory"].count("回春散") == 0
            assert after_checkpoint["game"]["player"]["hp"] > 0
            assert after_combat["encounter"] != before_combat["encounter"]
            expected_hp = after_checkpoint["game"]["player"]["hp"]
            expected_encounter = after_combat["encounter"]

            page.reload(wait_until="networkidle")
            restored_combat, restored_checkpoint = read_session(page)
            assert restored_checkpoint["game"]["player"]["hp"] == expected_hp
            assert restored_checkpoint["game"]["inventory"].count("回春散") == 0
            assert restored_combat["encounter"] == expected_encounter
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

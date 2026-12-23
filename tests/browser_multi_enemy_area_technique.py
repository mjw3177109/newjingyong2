#!/usr/bin/env python3
"""Chromium E2E for original-demo area techniques; not a jin.swf fidelity test."""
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


def read_session(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert raw, "multi-enemy session missing"
    saved = json.loads(raw)
    combat = json.loads(saved["combatSave"]) if saved["combatSave"] is not None else None
    return combat, json.loads(saved["checkpoint"])


def enter_learned_trial(page):
    # Accept the authored quest, learn the authored technique, collect the
    # prerequisite, and reach the approved multi-enemy entry gate.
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
    assert "试炼者" in page.locator("#quest-desc").inner_text()
    page.locator("#start-multi-enemy").click()
    assert "群战试炼开始" in page.locator("#toast").inner_text()


def main():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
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
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")
            enter_learned_trial(page)

            before_combat, before_checkpoint = read_session(page)
            before_enemies = {e["id"]: e for e in before_combat["encounter"]["enemies"]}
            assert set(before_enemies) == {"raider_a", "scout"}
            assert before_checkpoint["game"]["player"]["mp"] == 40

            # All-living must hit each currently living target and charge MP once.
            all_button = page.locator("#multi-enemy-area-all")
            front_button = page.locator("#multi-enemy-area-frontline")
            assert all_button.is_enabled() and front_button.is_enabled()
            all_button.click()
            all_combat, all_checkpoint = read_session(page)
            all_enemies = {e["id"]: e for e in all_combat["encounter"]["enemies"]}
            assert all_enemies["raider_a"]["hp"] == before_enemies["raider_a"]["hp"] - 16
            assert all_enemies["scout"]["hp"] == before_enemies["scout"]["hp"] - 16
            assert all_checkpoint["game"]["player"]["mp"] == 32, "area cast must charge MP once"
            assert all_checkpoint["game"]["player"]["hp"] < before_checkpoint["game"]["player"]["hp"], (
                "non-victory area cast should execute the enemy phase"
            )

            # Refresh must restore both per-enemy HP and the single MP deduction.
            expected_hp = {key: value["hp"] for key, value in all_enemies.items()}
            expected_mp = all_checkpoint["game"]["player"]["mp"]
            page.reload(wait_until="networkidle")
            restored_combat, restored_checkpoint = read_session(page)
            restored_hp = {e["id"]: e["hp"] for e in restored_combat["encounter"]["enemies"]}
            assert restored_hp == expected_hp
            assert restored_checkpoint["game"]["player"]["mp"] == expected_mp

            # The current approved demo roster has only two enemies. Therefore
            # frontline currently selects the same two living targets as all-living;
            # this test checks the route works but does NOT claim rearline exclusion.
            assert front_button.is_enabled()
            front_button.click()
            front_combat, front_checkpoint = read_session(page)
            front_enemies = {e["id"]: e for e in front_combat["encounter"]["enemies"]}
            assert front_enemies["raider_a"]["hp"] == expected_hp["raider_a"] - 16
            assert front_enemies["scout"]["hp"] == expected_hp["scout"] - 4
            assert front_checkpoint["game"]["player"]["mp"] == 24, "second area cast must charge MP once"

            # Finish the remaining approved encounter. The terminal checkpoint
            # must survive even though there is no longer an active combatSave.
            for _ in range(12):
                terminal_combat, terminal_checkpoint = read_session(page)
                if terminal_combat is None:
                    break
                alive = [e for e in terminal_combat["encounter"]["enemies"] if e["hp"] > 0]
                if not alive:
                    break
                target = "raider_a" if any(e["id"] == "raider_a" for e in alive) else alive[0]["id"]
                point = {"raider_a": {"x": 650, "y": 118}, "scout": {"x": 760, "y": 118}}[target]
                page.locator("#game").click(position=point)
            terminal_combat, terminal_checkpoint = read_session(page)
            assert terminal_combat is None, "victory must persist a terminal envelope, not erase the checkpoint"
            assert terminal_checkpoint["game"]["flags"]["banditBeaten"] is True
            page.reload(wait_until="networkidle")
            restored_combat, restored_checkpoint = read_session(page)
            assert restored_combat is None, "reload must not resurrect an ended encounter"
            assert restored_checkpoint == terminal_checkpoint, "terminal game state must survive reload"
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

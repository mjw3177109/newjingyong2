#!/usr/bin/env python3
"""Real Chromium regression for the original-demo multi-enemy encounter.

This verifies only the newly authored demo combat, not jin.swf fidelity.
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
    dialog = page.locator("#dialog")
    if not dialog.is_hidden():
        page.keyboard.press("Escape")
    assert dialog.is_hidden(), "prerequisite dialogue did not close"


def advance_to_objective(page):
    # A modal dialogue disables the route button. Close it before attempting
    # navigation; otherwise the old helper returned immediately without moving.
    close_dialog(page)
    route = page.locator("#step-route")
    for _ in range(400):
        if route.is_disabled():
            hint = page.locator("#quest-desc").inner_text()
            assert "已靠近" in hint, f"route stopped before reaching objective: {hint!r}"
            return
        route.click()
    raise AssertionError("objective route did not terminate within 400 steps")


def session(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
    assert raw, "multi-enemy session was not persisted"
    return json.loads(raw)


def snapshot(page):
    saved = session(page)
    combat = json.loads(saved["combatSave"])
    checkpoint = json.loads(saved["checkpoint"])
    return combat, checkpoint




def install_canvas_click_capture(page):
    """Install non-mutating click telemetry on the current document's canvas."""
    page.evaluate("""() => {
        const canvas = document.querySelector('#game');
        if (!canvas) throw new Error('game canvas missing during click capture setup');
        window.__multiEnemyCanvasClick = null;
        canvas.addEventListener('click', event => {
            const rect = canvas.getBoundingClientRect();
            window.__multiEnemyCanvasClick = {
                clientX: event.clientX,
                clientY: event.clientY,
                offsetX: event.offsetX,
                offsetY: event.offsetY,
                logicalX: (event.clientX - rect.left) * canvas.width / rect.width,
                logicalY: (event.clientY - rect.top) * canvas.height / rect.height,
                targetTag: event.target?.tagName || null,
                trusted: event.isTrusted
            };
        }, true);
    }""")

def click_target(page, x, y):
    canvas = page.locator("#game")
    rect = canvas.bounding_box()
    canvas.click(position={
        "x": x * rect["width"] / 900,
        "y": y * rect["height"] / 540,
    })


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
            # Capture clicks in this document; page.reload() creates a new
            # document and therefore requires reinstalling this diagnostic.
            install_canvas_click_capture(page)

            # Explicitly complete the original-demo prerequisites in order:
            # accept the quest, collect the herb, then navigate adjacent to the
            # trial NPC. Do not press E at the NPC: that would start legacy
            # single-enemy combat instead of the dedicated multi-enemy UI.
            advance_to_objective(page)
            page.keyboard.press("e")
            assert "接受原创演示任务" in page.locator("#quest-desc").inner_text() or \
                "清心草" in page.locator("#quest-desc").inner_text()

            advance_to_objective(page)
            page.keyboard.press("e")
            close_dialog(page)

            advance_to_objective(page)
            hint = page.locator("#quest-desc").inner_text()
            assert "试炼者" in hint, f"expected trial NPC as next objective: {hint!r}"
            assert not page.locator("#start-multi-enemy").is_disabled(), (
                "demo encounter prerequisites did not reach the approved entry gate"
            )
            assert page.locator("#dialog").is_hidden()

            # Save a valid ordinary checkpoint before combat, then make its
            # silver value deliberately conflict with the combat checkpoint.
            # The ordinary-save restore path is covered separately by browser_smoke;
            # this case proves an active multi-enemy session wins the startup race.
            page.locator("#save").click()
            manual_save_raw = page.evaluate(
                "(key) => localStorage.getItem(key)", "jianghu-q-save-v1"
            )
            assert manual_save_raw, "ordinary manual checkpoint was not written"
            conflicting_manual_save = json.loads(manual_save_raw)
            manual_save_silver = conflicting_manual_save["game"]["player"]["silver"]
            conflicting_manual_save["game"]["player"]["silver"] = 777
            conflicting_manual_save_raw = json.dumps(
                conflicting_manual_save, ensure_ascii=False, separators=(",", ":")
            )

            # The engine independently enforces quest state, dialogue state,
            # and Manhattan distance == 1; this click must enter and persist.
            page.locator("#start-multi-enemy").click()
            toast = page.locator("#toast").inner_text()
            assert "群战试炼开始" in toast, f"群战入口未完成：{toast!r}"
            before, before_checkpoint = snapshot(page)
            assert before_checkpoint["game"]["player"]["silver"] == manual_save_silver
            page.evaluate(
                """({key, value}) => localStorage.setItem(key, value)""",
                {"key": "jianghu-q-save-v1", "value": conflicting_manual_save_raw},
            )
            page.reload(wait_until="networkidle")
            install_canvas_click_capture(page)
            restored_conflict, restored_conflict_checkpoint = snapshot(page)
            assert restored_conflict["encounter"]["status"] == "active"
            assert restored_conflict_checkpoint["game"]["player"]["silver"] == manual_save_silver, (
                "ordinary manual save overrode the active multi-enemy checkpoint"
            )
            persisted_manual_save = page.evaluate(
                "(key) => JSON.parse(localStorage.getItem(key))", "jianghu-q-save-v1"
            )
            assert persisted_manual_save["game"]["player"]["silver"] == 777, (
                "conflicting ordinary save should remain untouched by combat restore"
            )
            before, before_checkpoint = snapshot(page)
            assert before["encounter"]["status"] == "active"
            enemies = {item["id"]: item for item in before["encounter"]["enemies"]}
            assert set(enemies) == {"raider_a", "scout", "archer"}

            # Hit the weaker scout first and prove the other enemy is unchanged.
            click_target(page, 835, 118)
            after_scout, checkpoint = snapshot(page)
            scout = {item["id"]: item for item in after_scout["encounter"]["enemies"]}
            assert scout["scout"]["hp"] < enemies["scout"]["hp"]
            assert scout["raider_a"]["hp"] == enemies["raider_a"]["hp"]
            assert checkpoint["game"]["player"]["hp"] < before_checkpoint["game"]["player"]["hp"]

            # Hit the raider independently; then reload and verify both HP values.
            click_target(page, 625, 118)
            after_raider, checkpoint_after = snapshot(page)
            raider = {item["id"]: item for item in after_raider["encounter"]["enemies"]}
            assert raider["raider_a"]["hp"] < scout["raider_a"]["hp"]
            assert raider["scout"]["hp"] == scout["scout"]["hp"]
            expected = {key: value["hp"] for key, value in raider.items()}
            expected_player_hp = checkpoint_after["game"]["player"]["hp"]
            page.reload(wait_until="networkidle")
            install_canvas_click_capture(page)
            restored, restored_checkpoint = snapshot(page)
            actual = {item["id"]: item["hp"] for item in restored["encounter"]["enemies"]}
            assert actual == expected, "refresh did not restore each enemy's independent HP"
            assert restored_checkpoint["game"]["player"]["hp"] == expected_player_hp
            assert page.locator("#start-multi-enemy").is_enabled() is False

            # Finish the scout, then the rear archer; the encounter must remain active
            # until the final frontline enemy is defeated.
            # Keep targeting the scout until its own HP reaches zero. Each
            # turn must reduce only the selected scout; do not assume one hit
            # is lethal after equipment/damage progression changes.
            previous_scout_hp = scout["scout"]["hp"]
            for _ in range(5):
                if previous_scout_hp == 0:
                    break
                before_raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
                assert before_raw is not None, "session missing before scout diagnostic click"
                before_saved = json.loads(before_raw)
                before_combat = json.loads(before_saved["combatSave"])
                before_checkpoint = json.loads(before_saved["checkpoint"])
                canvas_rect = page.locator("#game").bounding_box()
                click_target(page, 835, 118)
                raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
                assert raw is not None, "session cleared before all enemies were defeated"
                current = json.loads(raw)
                after_combat = json.loads(current["combatSave"])
                after_checkpoint = json.loads(current["checkpoint"])
                remaining = {
                    item["id"]: item
                    for item in after_combat["encounter"]["enemies"]
                }
                if remaining["scout"]["hp"] >= previous_scout_hp:
                    diagnostic = {
                        "target": "scout",
                        "before_active_enemy": before_combat["encounter"]["activeEnemyId"],
                        "after_active_enemy": after_combat["encounter"]["activeEnemyId"],
                        "before_scout_hp": previous_scout_hp,
                        "after_scout_hp": remaining["scout"]["hp"],
                        "before_player_hp": before_checkpoint["game"]["player"]["hp"],
                        "after_player_hp": after_checkpoint["game"]["player"]["hp"],
                        "toast": page.locator("#toast").inner_text(),
                        "canvas_rect": canvas_rect,
                        "captured_canvas_click": page.evaluate("() => window.__multiEnemyCanvasClick"),
                        "canvas_size": page.locator("#game").evaluate(
                            "(canvas) => ({width: canvas.width, height: canvas.height})"
                        ),
                    }
                    raise AssertionError(
                        "scout target received no independent damage; "
                        + json.dumps(diagnostic, ensure_ascii=False, sort_keys=True)
                    )
                assert remaining["raider_a"]["hp"] == raider["raider_a"]["hp"], "scout attack changed raider HP"
                assert remaining["archer"]["hp"] == raider["archer"]["hp"], "scout attack changed archer HP"
                previous_scout_hp = remaining["scout"]["hp"]
            assert previous_scout_hp == 0, "scout was not independently defeated within five turns"

            # A single normal strike is not guaranteed to defeat the 36-HP archer.
            # Prove independent damage first, then continue until its HP reaches zero.
            archer_hp_before = remaining["archer"]["hp"]
            click_target(page, 730, 118)
            raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
            assert raw is not None, "session cleared while raider was still alive"
            remaining = {item["id"]: item for item in json.loads(json.loads(raw)["combatSave"])["encounter"]["enemies"]}
            assert 0 < remaining["archer"]["hp"] < archer_hp_before, "rear archer did not take independent damage"

            for _ in range(5):
                if remaining["archer"]["hp"] == 0:
                    break
                click_target(page, 730, 118)
                raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
                assert raw is not None, "session cleared while raider was still alive"
                remaining = {item["id"]: item for item in json.loads(json.loads(raw)["combatSave"])["encounter"]["enemies"]}
            assert remaining["archer"]["hp"] == 0, "rear archer was not independently defeated"

            outcome = None
            for _ in range(20):
                click_target(page, 625, 118)
                raw = page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY)
                if raw is None:
                    outcome = "session-cleared"
                    break
            assert outcome == "session-cleared", (
                f"victory did not clear the multi-enemy session (outcome={outcome})"
            )
            page.reload(wait_until="networkidle")
            assert page.evaluate("(key) => localStorage.getItem(key)", SESSION_KEY) is None
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Chromium E2E for the original-demo multi-enemy defeat lifecycle.

All low-HP state is produced through the same checkpoint/save encoders used by
the application. No production test hook or engine function is exposed.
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
    assert dialog.is_hidden()


def advance_to_objective(page):
    close_dialog(page)
    route = page.locator("#step-route")
    for _ in range(400):
        if route.is_disabled():
            assert "已靠近" in page.locator("#quest-desc").inner_text()
            return
        route.click()
    raise AssertionError("objective route did not terminate")


def enter_multi_enemy_trial(page):
    advance_to_objective(page)
    page.keyboard.press("e")
    assert "接受原创演示任务" in page.locator("#quest-desc").inner_text() or \
        "清心草" in page.locator("#quest-desc").inner_text()
    advance_to_objective(page)
    page.keyboard.press("e")
    close_dialog(page)
    advance_to_objective(page)
    assert "试炼者" in page.locator("#quest-desc").inner_text()
    page.locator("#start-multi-enemy").click()
    assert "群战试炼开始" in page.locator("#toast").inner_text()


def click_raider(page):
    canvas = page.locator("#game")
    rect = canvas.bounding_box()
    canvas.click(position={
        "x": 650 * rect["width"] / 900,
        "y": 118 * rect["height"] / 540,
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
            enter_multi_enemy_trial(page)

            # Use production codecs and storage validation to create a legal,
            # internally consistent low-HP checkpoint/session for this test.
            fixture = page.evaluate("""async (key) => {
              const [{decodeDemoProgressCheckpoint, encodeDemoProgressCheckpoint},
                     {createMultiEnemyCombatSave, serializeMultiEnemyCombatSave},
                     {saveMultiEnemySession}] = await Promise.all([
                import('/src/demo-progress-checkpoint.js'),
                import('/src/multi-enemy-combat-save.js'),
                import('/src/multi-enemy-session-storage.js')
              ]);
              const raw = localStorage.getItem(key);
              if (!raw) throw new Error('missing live multi-enemy session');
              const saved = JSON.parse(raw);
              const existingCombat = JSON.parse(saved.combatSave);
              const checkpoint = decodeDemoProgressCheckpoint(saved.checkpoint);
              if (!checkpoint) throw new Error('production checkpoint decoder rejected session');
              const game = structuredClone(checkpoint.game);
              game.player.hp = 1;
              const encoded = encodeDemoProgressCheckpoint(
                game, checkpoint.eventHistory, checkpoint.techniqueProgression
              );
              const combat = createMultiEnemyCombatSave(1, existingCombat.encounter);
              const serialized = serializeMultiEnemyCombatSave(combat);
              if (!encoded || !serialized ||
                  !saveMultiEnemySession(localStorage, encoded, serialized)) {
                throw new Error('production validators rejected legal low-HP fixture');
              }
              return {
                checkpointHp: decodeDemoProgressCheckpoint(encoded).game.player.hp,
                combatHp: JSON.parse(serialized).playerHp
              };
            }""", SESSION_KEY)
            assert fixture == {"checkpointHp": 1, "combatHp": 1}

            page.reload(wait_until="networkidle")
            restored = page.evaluate(
                "(key) => JSON.parse(localStorage.getItem(key))", SESSION_KEY
            )
            assert restored is not None, "legal low-HP encounter did not restore"
            assert json.loads(restored["checkpoint"])["game"]["player"]["hp"] == 1
            assert json.loads(restored["combatSave"])["playerHp"] == 1

            # A real Canvas click executes the player turn and enemy retaliation.
            click_raider(page)
            assert "试炼失败" in page.locator("#toast").inner_text(), (
                "real browser action did not reach the defeat UI"
            )
            terminal_raw = page.evaluate(
                "(key) => localStorage.getItem(key)", SESSION_KEY
            )
            assert terminal_raw is not None, "defeat must preserve a terminal checkpoint"
            terminal = json.loads(terminal_raw)
            assert terminal["version"] == 2
            assert terminal["combatSave"] is None, "defeat must not resurrect an active encounter"
            terminal_checkpoint = json.loads(terminal["checkpoint"])
            assert terminal_checkpoint["game"]["player"]["hp"] == 50
            assert terminal_checkpoint["game"]["flags"]["banditBeaten"] is False

            # The defeat settlement must also update the ordinary playable state,
            # not merely clear the encounter session.
            assert page.locator("#hp-num").inner_text() == "50 / 100", (
                "defeat did not restore the visible player HP to 50"
            )
            page.locator("#save").click()
            saved_player = page.evaluate("""async (key) => {
              const {decodeDemoProgressCheckpoint} = await import('/src/demo-progress-checkpoint.js');
              const raw = localStorage.getItem(key);
              const checkpoint = raw && decodeDemoProgressCheckpoint(raw);
              if (!checkpoint) throw new Error('defeat recovery did not produce a valid ordinary save');
              return checkpoint.game.player;
            }""", "jianghu-q-save-v1")
            assert saved_player["hp"] == 50, "ordinary save did not persist defeat HP=50"
            assert (saved_player["x"], saved_player["y"]) == (5, 8), (
                "ordinary save did not persist the village return coordinates (5,8)"
            )

            page.reload(wait_until="networkidle")
            assert page.evaluate(
                "(key) => localStorage.getItem(key)", SESSION_KEY
            ) is None, "defeated encounter reappeared after refresh"
            assert page.locator("#start-multi-enemy").is_enabled(), (
                "multi-enemy entry remained disabled after defeat and refresh"
            )

            # Ordinary saves are deliberately manual: reload, then use the real
            # load control and confirmation dialog to restore the saved state.
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("#load").click()
            assert page.locator("#hp-num").inner_text() == "50 / 100", (
                "manual reload did not restore the saved defeat HP"
            )
            page.locator("#save").click()
            reloaded_player = page.evaluate("""async (key) => {
              const {decodeDemoProgressCheckpoint} = await import('/src/demo-progress-checkpoint.js');
              const checkpoint = decodeDemoProgressCheckpoint(localStorage.getItem(key));
              if (!checkpoint) throw new Error('reloaded ordinary save became invalid');
              return checkpoint.game.player;
            }""", "jianghu-q-save-v1")
            assert (reloaded_player["x"], reloaded_player["y"]) == (5, 8), (
                "manual load did not restore the village coordinates"
            )
            assert not errors, f"browser JavaScript errors: {errors}"
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

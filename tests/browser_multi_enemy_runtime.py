#!/usr/bin/env python3
"""Current-runtime Chromium E2E for original-demo multi-enemy transactions.

The fixture is created through the production world-checkpoint encoder. It is
not extracted from jin.swf and does not claim original-game fidelity.
"""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WORLD_KEY = "newjingyong2:world-checkpoint:v1"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def read_checkpoint(page):
    return page.evaluate("""async (key) => {
      const [{decodeWorldCheckpoint}, {decodeMultiEnemyWorldCheckpoint}] =
        await Promise.all([
          import('/src/world-checkpoint.js'),
          import('/src/multi-enemy-world-checkpoint.js')
        ]);
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return decodeMultiEnemyWorldCheckpoint(raw) ??
             decodeWorldCheckpoint(raw);
    }""", WORLD_KEY)


def main():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        partial(QuietHandler, directory=str(ROOT)),
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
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
            page.goto(
                f"http://127.0.0.1:{server.server_port}/index.html",
                wait_until="networkidle",
            )

            # Place the original-demo player beside its own trial actor. All
            # state is validated/serialized by the production checkpoint code.
            seeded = page.evaluate("""async (key) => {
              const [{initialState}, {encodeWorldCheckpoint}] = await Promise.all([
                import('/src/engine.js'),
                import('/src/world-checkpoint.js')
              ]);
              const game = initialState();
              game.player.x = 18;
              game.player.y = 7;
              game.player.hp = 48;
              game.quest = 'active';
              game.inventory = ['回春散'];
              const raw = encodeWorldCheckpoint({
                game, eventHistory: {}, bambooSession: null
              });
              if (!raw) throw new Error('production checkpoint encoder rejected fixture');
              localStorage.setItem(key, raw);
              return JSON.parse(raw).format;
            }""", WORLD_KEY)
            assert seeded == "jianghu-world-checkpoint-v1"

            page.reload(wait_until="networkidle")
            page.keyboard.press("e")
            assert "进入原创多敌人试炼" in page.locator("#toast").inner_text()
            assert page.locator("#combat").is_visible()
            target = page.locator("#multi-enemy-target")
            assert target.is_visible()
            assert target.locator("option").count() >= 2

            before = read_checkpoint(page)
            assert before and before["encounter"]
            before_enemies = {
                enemy["id"]: enemy["hp"] for enemy in before["encounter"]["enemies"]
            }
            target.select_option(index=1)
            selected_id = target.input_value()
            page.locator("#attack").click()
            after_attack = read_checkpoint(page)
            after_enemies = {
                enemy["id"]: enemy["hp"] for enemy in after_attack["encounter"]["enemies"]
            }
            assert after_enemies[selected_id] < before_enemies[selected_id], (
                "selected target HP did not decrease after the real Canvas action"
            )

            # Switch to the other living enemy and prove target identity is not
            # accidentally retained from the previous selection.
            other_index = 0 if target.locator("option").count() == 2 else 2
            target.select_option(index=other_index)
            other_id = target.input_value()
            assert other_id != selected_id
            before_other = read_checkpoint(page)
            other_hp_before = {
                enemy["id"]: enemy["hp"] for enemy in before_other["encounter"]["enemies"]
            }
            page.locator("#attack").click()
            after_other = read_checkpoint(page)
            other_hp_after = {
                enemy["id"]: enemy["hp"] for enemy in after_other["encounter"]["enemies"]
            }
            assert other_hp_after[other_id] < other_hp_before[other_id], (
                "second target HP did not decrease after switching targets"
            )

            page.locator("#guard").click()
            before_drink = read_checkpoint(page)
            assert before_drink["game"]["player"]["hp"] < 100
            assert before_drink["game"]["inventory"].count("回春散") == 1
            assert page.locator("#drink").is_enabled()

            # Fail the authoritative checkpoint write. The serialized state
            # and visible in-memory state must remain at the prior committed turn.
            raw_before_failure = page.evaluate(
                "(key) => localStorage.getItem(key)", WORLD_KEY
            )
            page.evaluate("""(key) => {
              const original = Storage.prototype.setItem;
              Storage.prototype.setItem = function (name, value) {
                if (name === key) {
                  throw new DOMException('injected quota failure', 'QuotaExceededError');
                }
                return original.call(this, name, value);
              };
              window.__restoreWorldStorage = () => {
                Storage.prototype.setItem = original;
              };
            }""", WORLD_KEY)
            page.locator("#drink").click()
            assert "当前状态未改变" in page.locator("#toast").inner_text()
            assert page.evaluate(
                "(key) => localStorage.getItem(key)", WORLD_KEY
            ) == raw_before_failure
            page.evaluate("window.__restoreWorldStorage()")

            page.locator("#drink").click()
            after_drink = read_checkpoint(page)
            assert after_drink["game"]["inventory"].count("回春散") == 0
            assert after_drink["encounter"] != before_drink["encounter"]
            committed = {
                "hp": after_drink["game"]["player"]["hp"],
                "inventory": after_drink["game"]["inventory"],
                "encounter": after_drink["encounter"],
            }

            page.reload(wait_until="networkidle")
            restored = read_checkpoint(page)
            assert restored["game"]["player"]["hp"] == committed["hp"]
            assert restored["game"]["inventory"] == committed["inventory"]
            assert restored["encounter"] == committed["encounter"]

            # Retreat is a terminal transaction: it must replace the battle
            # envelope with a normal world checkpoint before the UI is cleared.
            page.locator("#flee").click()
            assert "已撤离战斗" in page.locator("#toast").inner_text()
            raw_after_flee = page.evaluate(
                "(key) => localStorage.getItem(key)", WORLD_KEY
            )
            normal = page.evaluate("""async (raw) => {
              const {decodeWorldCheckpoint} = await import('/src/world-checkpoint.js');
              const {decodeMultiEnemyWorldCheckpoint} =
                await import('/src/multi-enemy-world-checkpoint.js');
              return {
                world: !!decodeWorldCheckpoint(raw),
                battle: !!decodeMultiEnemyWorldCheckpoint(raw)
              };
            }""", raw_after_flee)
            assert normal == {"world": True, "battle": False}
            assert page.locator("#combat").is_hidden()
            page.reload(wait_until="networkidle")
            restored_after_flee = read_checkpoint(page)
            assert restored_after_flee and "encounter" not in restored_after_flee, (
                "retreated encounter reappeared after browser refresh"
            )
            assert page.locator("#combat").is_hidden()

            # Defeat is also terminal: seed a valid world checkpoint at 1 HP,
            # enter the approved original-demo encounter, and let Guard resolve
            # the enemy phase. The engine must return the player to the village
            # and persist a normal world checkpoint with no battle envelope.
            page.evaluate("""(key) => {
              const raw = localStorage.getItem(key);
              if (!raw) throw new Error('missing checkpoint before defeat fixture');
            }""", WORLD_KEY)
            page.evaluate("""async (key) => {
              const [{initialState}, {encodeWorldCheckpoint}] = await Promise.all([
                import('/src/engine.js'), import('/src/world-checkpoint.js')
              ]);
              const game = initialState();
              game.player.x = 18; game.player.y = 7; game.player.hp = 1;
              game.quest = 'active';
              const raw = encodeWorldCheckpoint({game, eventHistory:{}, bambooSession:null});
              if (!raw) throw new Error('could not encode defeat fixture');
              localStorage.setItem(key, raw);
            }""", WORLD_KEY)
            page.reload(wait_until="networkidle")
            page.keyboard.press("e")
            assert page.locator("#combat").is_visible()
            page.locator("#guard").click()
            assert "试炼失败，已返回村口" in page.locator("#toast").inner_text()
            defeated = read_checkpoint(page)
            assert defeated and "encounter" not in defeated
            assert defeated["game"]["player"]["hp"] == 50
            assert (defeated["game"]["player"]["x"], defeated["game"]["player"]["y"]) == (5, 8)
            assert defeated["game"]["journal"][0].startswith("多敌人试炼失败")

            # Victory must clear the encounter exactly once and preserve the
            # demo milestone in the canonical world checkpoint.
            page.evaluate("""async (key) => {
              const [{initialState}, {encodeWorldCheckpoint}] = await Promise.all([
                import('/src/engine.js'), import('/src/world-checkpoint.js')
              ]);
              const game = initialState();
              game.player.x = 18; game.player.y = 7; game.player.hp = 100;
              game.quest = 'active';
              const raw = encodeWorldCheckpoint({game, eventHistory:{}, bambooSession:null});
              if (!raw) throw new Error('could not encode victory fixture');
              localStorage.setItem(key, raw);
            }""", WORLD_KEY)
            page.reload(wait_until="networkidle")
            page.keyboard.press("e")
            assert page.locator("#combat").is_visible()
            attempts = 0
            while page.locator("#combat").is_visible() and attempts < 24:
                page.locator("#attack").click()
                attempts += 1
            assert page.locator("#combat").is_hidden(), "victory did not terminate the encounter"
            assert "试炼胜利，战斗检查点已结算" in page.locator("#toast").inner_text()
            victorious = read_checkpoint(page)
            assert victorious and "encounter" not in victorious
            assert victorious["game"]["flags"]["banditBeaten"] is True
            assert victorious["game"]["journal"][0].startswith("多敌人试炼胜利")
            assert attempts < 24, "victory loop exceeded the safety bound"
            page.reload(wait_until="networkidle")
            restored_victory = read_checkpoint(page)
            assert restored_victory and "encounter" not in restored_victory
            assert restored_victory["game"]["flags"]["banditBeaten"] is True

            # Re-enter and win the same original-demo trial once more. The
            # engine must retain the milestone without granting the first-win
            # reward path again; the journal distinguishes repeat victory.
            inventory_after_first_win = list(restored_victory["game"]["inventory"])
            page.keyboard.press("e")
            assert page.locator("#combat").is_visible()
            repeat_attempts = 0
            while page.locator("#combat").is_visible() and repeat_attempts < 24:
                page.locator("#attack").click()
                repeat_attempts += 1
            assert page.locator("#combat").is_hidden(), "repeat victory did not terminate"
            repeated = read_checkpoint(page)
            assert repeated and "encounter" not in repeated
            assert repeated["game"]["flags"]["banditBeaten"] is True
            assert repeated["game"]["inventory"] == inventory_after_first_win, (
                "repeat victory changed inventory; first-clear reward must not be granted twice"
            )
            assert repeated["game"]["journal"][0].startswith("再次试炼胜利，不重复发放任务奖励")
            assert repeat_attempts < 24
            page.reload(wait_until="networkidle")
            repeated_restored = read_checkpoint(page)
            assert repeated_restored and "encounter" not in repeated_restored
            assert repeated_restored["game"]["flags"]["banditBeaten"] is True
            assert repeated_restored["game"]["inventory"] == inventory_after_first_win

            assert not errors, f"browser JavaScript errors: {errors}"

            context.close()
            browser.close()
            print(
                "PASS: current-runtime multi-enemy target selection, attack, guard, "
                "potion rollback/commit, refresh restore, terminal retreat, defeat and victory settlement"
            )
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == "__main__":
    main()

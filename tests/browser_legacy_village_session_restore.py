#!/usr/bin/env python3
"""Exercise the legacy World Session restore bridge in Chromium after a real page reload.

The legacy Canvas save remains authoritative. This test invokes the read-only bridge
against the persisted browser checkpoint; it does not claim that app startup has
switched its authority to World Session.
"""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SAVE_KEY = "jianghu-q-save-v1"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=os.environ.get("BROWSER_EXECUTABLE") or None,
            )
            page = browser.new_page(viewport={"width": 1440, "height": 960})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("dialog", lambda dialog: dialog.accept())
            page.goto(f"http://127.0.0.1:{server.server_port}/index.html", wait_until="networkidle")

            # Reach the herb and persist a genuine Canvas pickup checkpoint.
            for _ in range(6):
                page.keyboard.press("d")
            for _ in range(2):
                page.keyboard.press("s")
            page.keyboard.press("e")
            assert "已采集清心草" in page.locator("#toast").inner_text()
            # Close the post-pickup dialogue before checkpointing; the restore bridge
            # intentionally rejects dialogue-active snapshots as non-resumable.
            page.keyboard.press("e")
            page.locator("#dialog").wait_for(state="hidden")
            # The pickup transaction persists while its dialogue is open. Dismissing
            # it changes in-memory state only, so explicitly save the resumable state.
            page.locator("#save").click()
            raw_before_reload = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert raw_before_reload, "Canvas pickup did not persist the legacy checkpoint"
            saved = json.loads(raw_before_reload)
            assert saved["game"]["dialog"] == ""
            assert saved["game"]["flags"]["herbTaken"] is True
            assert "清心草" in saved["game"]["inventory"]

            # A real document reload must leave the canonical checkpoint readable.
            page.reload(wait_until="networkidle")
            raw_after_reload = page.evaluate("(key) => localStorage.getItem(key)", SAVE_KEY)
            assert raw_after_reload == raw_before_reload, "reload changed the authoritative legacy checkpoint"

            # Invoke the pure restore bridge in the browser against the persisted checkpoint.
            result = page.evaluate("""async ({key}) => {
              const raw = localStorage.getItem(key);
              const {decodeDemoProgressCheckpoint} = await import('/src/demo-progress-checkpoint.js');
              const {restoreLegacyVillageSession} = await import('/src/legacy-village-pickup-command.js');
              const checkpoint = decodeDemoProgressCheckpoint(raw);
              if (!checkpoint) throw new Error('persisted demo checkpoint failed validation');
              const input = {
                state: checkpoint.game,
                eventHistory: checkpoint.eventHistory,
                techniqueProgression: checkpoint.techniqueProgression,
                regionStates: {}
              };
              const restored = restoreLegacyVillageSession(input);
              const conflict = restoreLegacyVillageSession({
                ...input,
                regionStates: { 'demo-village': { npcs: {}, pickups: { herb: { taken: false } } } }
              });
              return {
                outcome: restored.outcome,
                pickup: restored.session?.regionStates?.['demo-village']?.pickups?.herb?.taken,
                inventoryHasHerb: restored.session?.inventory?.includes('清心草'),
                conflictOutcome: conflict.outcome,
                conflictHasNoSession: conflict.session === null,
                legacyBytesUnchanged: localStorage.getItem(key) === raw
              };
            }""", {"key": SAVE_KEY})

            assert result["outcome"] == "restored", result
            assert result["pickup"] is True, result
            assert result["inventoryHasHerb"] is True, result
            assert result["conflictOutcome"] == "unsupported-state", result
            assert result["conflictHasNoSession"] is True, result
            assert result["legacyBytesUnchanged"] is True, result
            assert not errors, f"browser page errors: {errors}"
            browser.close()
            print("PASS: Chromium reload + persisted legacy checkpoint decode + World Session restore + conflict rejection + byte-preservation")
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == "__main__":
    main()

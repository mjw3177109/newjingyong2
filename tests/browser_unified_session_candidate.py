import json
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *_args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="domcontentloaded")

        result = page.evaluate("""async () => {
          const { createUnifiedSessionCandidate } = await import('/src/world-inventory-migration.js');
          const worldSnapshot = {
            world: { x: 3, y: 2, steps: 17 },
            interaction: { quest: 'item-found', message: 'demo milestone' }
          };
          const inventoryState = {
            player: { x: 3, y: 2, hp: 21 },
            quest: 'active',
            silver: 12,
            inventory: { items: { herb: 2 }, equipment: { weapon: null, armor: null } }
          };
          const candidate = createUnifiedSessionCandidate({
            worldSnapshot,
            inventoryState,
            mapWorldCoordinates: ({ x, y }) => ({ x, y })
          });
          if (candidate.status !== 'candidate-ready') {
            throw new Error('candidate not ready: ' + candidate.status);
          }
          localStorage.setItem('jianghu-session-candidate-browser-test-v1', JSON.stringify(candidate.envelope));
          return {
            status: candidate.status,
            questStage: candidate.envelope.worldProgress.questStage,
            schemaVersion: candidate.envelope.schemaVersion
          };
        }""")

        assert result == {
            "status": "candidate-ready",
            "questStage": "item-found",
            "schemaVersion": 1,
        }, result

        page.reload(wait_until="domcontentloaded")
        restored = page.evaluate("""() => {
          const raw = localStorage.getItem('jianghu-session-candidate-browser-test-v1');
          if (!raw) throw new Error('candidate missing after reload');
          return JSON.parse(raw);
        }""")
        assert restored["worldProgress"]["questStage"] == "item-found", restored
        assert restored["worldProgress"]["steps"] == 17, restored
        assert restored["inventoryState"]["player"]["hp"] == 21, restored

        conflict = page.evaluate("""async () => {
          const { createUnifiedSessionCandidate } = await import('/src/world-inventory-migration.js');
          const result = createUnifiedSessionCandidate({
            worldSnapshot: {
              world: { x: 3, y: 2, steps: 17 },
              interaction: { quest: 'item-found', message: 'demo milestone' }
            },
            inventoryState: {
              player: { x: 4, y: 2, hp: 21 },
              quest: 'active',
              silver: 12,
              inventory: { items: {}, equipment: { weapon: null, armor: null } }
            },
            mapWorldCoordinates: ({ x, y }) => ({ x, y })
          });
          return result.status;
        }""")
        assert conflict == "coordinate-conflict", conflict

        browser.close()
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)

print("PASS: candidate envelope survives Chromium reload; item-found sidecar and conflict guard verified")

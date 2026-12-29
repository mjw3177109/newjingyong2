from pathlib import Path
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
server = subprocess.Popen(
    [sys.executable, "-m", "http.server", "4173", "--bind", "127.0.0.1"],
    cwd=ROOT,
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
try:
    for _ in range(50):
        try:
            urllib.request.urlopen("http://127.0.0.1:4173/", timeout=1)
            break
        except Exception:
            time.sleep(0.2)
    else:
        raise RuntimeError("static server did not become ready")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto("http://127.0.0.1:4173/", wait_until="networkidle")
        assert "止血草 × 1" in page.locator("#inventory-items").inner_text()

        page.locator("#equip-iron").click()
        assert "铁木长剑" in page.locator("#equipment").inner_text()
        assert "攻击 +5" in page.locator("#bonuses").inner_text()
        page.locator("#equip-armor").click()
        assert "粗布护衣" in page.locator("#equipment").inner_text()
        assert "防御 +2" in page.locator("#bonuses").inner_text()

        # Walk around the original demo village obstacles to the keeper.
        for key in ["ArrowUp", "ArrowRight", "ArrowRight", "ArrowUp",
                    "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight",
                    "ArrowDown", "e"]:
            page.keyboard.press(key)
        assert "原创演示委托" in page.locator("#message").inner_text()

        # Reach the basket; its reward must enter the same inventory model.
        for key in ["ArrowRight", "ArrowDown", "ArrowDown", "ArrowDown"]:
            page.keyboard.press(key)
        assert "委托完成" in page.locator("#status").inner_text()
        assert page.locator("#herbs").inner_text() == "2"
        assert "止血草 × 2" in page.locator("#inventory-items").inner_text()

        page.locator("#save").click()
        saved = page.evaluate("localStorage.getItem('jianghu-demo-v1')")
        assert saved and '"version":2' in saved
        page.reload(wait_until="networkidle")
        # A validated checkpoint must restore automatically at startup, without a manual load click.
        assert "铁木长剑" in page.locator("#equipment").inner_text()
        assert "粗布护衣" in page.locator("#equipment").inner_text()
        assert page.locator("#herbs").inner_text() == "2"

        # Simulate combat damage through a valid v2 checkpoint, then consume a herb.
        page.evaluate("""() => {
          const save = JSON.parse(localStorage.getItem('jianghu-demo-v1'));
          save.state.player.hp = 15;
          localStorage.setItem('jianghu-demo-v1', JSON.stringify(save));
        }""")
        page.reload(wait_until="networkidle")
        assert page.locator("#use-herb").is_enabled()
        page.locator("#use-herb").click()
        assert page.locator("#hp").inner_text() == "25 / 30"
        assert page.locator("#herbs").inner_text() == "1"
        # Persist the post-consumption state before simulating a denied reset.
        # A failed removeItem must preserve the latest saved checkpoint, not the
        # earlier pre-consumption snapshot.
        page.locator("#save").click()

        # If browser storage refuses removeItem, reset must not claim durable
        # deletion. The old checkpoint remains and may be restored after refresh.
        page.evaluate("""() => {
          const original = Storage.prototype.removeItem;
          Storage.prototype.removeItem = function(key) {
            if (key === "jianghu-demo-v1") throw new DOMException("blocked", "SecurityError");
            return original.call(this, key);
          };
        }""")
        page.locator("#reset").click()
        assert page.evaluate("localStorage.getItem('jianghu-demo-v1')") is not None
        assert "浏览器禁止清除旧存档" in page.locator("#message").inner_text()
        page.reload(wait_until="networkidle")
        assert "铁木长剑" in page.locator("#equipment").inner_text()
        assert "粗布护衣" in page.locator("#equipment").inner_text()
        assert page.locator("#herbs").inner_text() == "1"
        assert page.locator("#hp").inner_text() == "25 / 30"

        # Reset is a destructive action for this local demo slot: it must clear the
        # persisted checkpoint as well as reset the in-memory UI state.
        page.locator("#reset").click()
        assert page.evaluate("localStorage.getItem('jianghu-demo-v1')") is None
        assert "武器：无" in page.locator("#equipment").inner_text()
        assert "防具：无" in page.locator("#equipment").inner_text()
        assert page.locator("#herbs").inner_text() == "1"
        assert "游戏已重置" in page.locator("#message").inner_text()

        # A browser refresh must not resurrect the checkpoint that was just reset.
        page.reload(wait_until="networkidle")
        assert "武器：无" in page.locator("#equipment").inner_text()
        assert "防具：无" in page.locator("#equipment").inner_text()
        assert page.locator("#herbs").inner_text() == "1"
        assert page.locator("#hp").inner_text() == "30 / 30"
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=5)

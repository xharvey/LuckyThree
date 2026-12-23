import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

PORT = 4179
URL = f"http://127.0.0.1:{PORT}/index.html"
SCREENSHOT_DIR = "screenshots"


def is_canvas_non_blank(page) -> bool:
    return page.evaluate("""() => {
      const c = document.getElementById('game-canvas');
      if (!c) return false;
      const ctx = c.getContext('2d');
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let nonZero = 0;
      const unique = new Set();
      for (let i = 0; i < data.length; i += 400) {
        const key = `${data[i]},${data[i+1]},${data[i+2]}`;
        unique.add(key);
        if (data[i] + data[i+1] + data[i+2] > 10) nonZero++;
      }
      return nonZero > 20 && unique.size > 5;
    }""")


def main():
    os.makedirs(SCREENSHOT_DIR, exist_ok=True)
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.8)

    console_errors = []
    page_errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 800})
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto(URL, wait_until="networkidle")
            page.wait_for_timeout(400)

            assert is_canvas_non_blank(page), "Canvas is blank on TITLE screen!"
            title_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert title_state["phase"] == "TITLE", f"Expected TITLE, got {title_state['phase']}"
            page.screenshot(path=f"{SCREENSHOT_DIR}/title.png")

            # Click start button
            page.click("#btn-start")
            page.wait_for_timeout(200)
            playing_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert playing_state["phase"] == "PLAYING", f"Expected PLAYING, got {playing_state['phase']}"
            start_x = playing_state["player"]["x"]

            # Hold right and attack for a moment
            page.keyboard.down("KeyD")
            page.keyboard.down("KeyJ")
            page.wait_for_timeout(600)
            page.keyboard.up("KeyJ")
            page.keyboard.up("KeyD")

            after_move = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert after_move["player"]["x"] > start_x, f"Player did not move: {start_x} -> {after_move['player']['x']}"

            # Switch to baojie and trigger skill
            page.keyboard.press("Digit2")
            page.keyboard.press("KeyK")
            page.wait_for_timeout(250)
            page.screenshot(path=f"{SCREENSHOT_DIR}/battle.png")

            # Verify pause & resume
            page.keyboard.press("KeyP")
            page.wait_for_timeout(150)
            paused_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert paused_state["phase"] == "PAUSED", f"Expected PAUSED, got {paused_state['phase']}"
            page.keyboard.press("KeyP")
            page.wait_for_timeout(150)
            resumed_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert resumed_state["phase"] == "PLAYING", f"Expected PLAYING after resume, got {resumed_state['phase']}"

            # Verify Wave 5 Night Boss encounter & screenshot
            boss_state = page.evaluate("window.__GAME_DEBUG__.setWave(5)")
            assert boss_state["bossActive"] is True, "Expected Boss to be active on wave 5"
            page.wait_for_timeout(300)
            page.screenshot(path=f"{SCREENSHOT_DIR}/boss.png")

            # Force game over & screenshot
            page.evaluate("window.__GAME_DEBUG__.forceGameOver()")
            page.wait_for_timeout(200)
            over_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert over_state["phase"] == "GAME_OVER", f"Expected GAME_OVER, got {over_state['phase']}"
            page.screenshot(path=f"{SCREENSHOT_DIR}/gameover.png")

            # Restart & verify clean reset
            page.click("#btn-restart-over")
            page.wait_for_timeout(200)
            restart_state = page.evaluate("window.__GAME_DEBUG__.getState()")
            assert restart_state["phase"] == "PLAYING", "Restart did not enter PLAYING"
            assert restart_state["score"] == 0, f"Score did not reset: {restart_state['score']}"
            assert restart_state["wave"] == 1, f"Wave did not reset: {restart_state['wave']}"

            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)

    assert not console_errors, f"Console errors found: {console_errors}"
    assert not page_errors, f"Page errors found: {page_errors}"
    print("SMOKE TEST PASSED: title/battle/gameover screenshots saved.")


if __name__ == "__main__":
    main()

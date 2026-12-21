#!/usr/bin/env python3
"""Real mouse clicks through CAR 13: a clean rescue, then a plunge.
Button rectangles come from the live registry; scene buttons are rotated
by the car's current tilt, exactly as a player's cursor meets them."""
import os, sys, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "file://" + os.path.join(ROOT, "game", "index.html")

CLICK_JS = """(id) => {
  const bs = CAR13.buttons();
  for (let i = bs.length - 1; i >= 0; i--) {
    const b = bs[i];
    if (b.id !== id) continue;
    let x = b.x + b.w / 2, y = b.y + b.h / 2;
    if (b.scene) {
      const a = CAR13.G.tilt * Math.PI / 180, dx = x - 640, dy = y - 400;
      x = 640 + dx * Math.cos(a) - dy * Math.sin(a);
      y = 400 + dx * Math.sin(a) + dy * Math.cos(a);
    }
    return {x, y};
  }
  return null;
}"""

def click(pg, bid):
    pg.wait_for_timeout(120)
    p = pg.evaluate(CLICK_JS, bid)
    assert p, f"button not on screen: {bid} state=" + json.dumps(state(pg))
    pg.mouse.click(p["x"], p["y"])
    pg.wait_for_timeout(120)

def state(pg):
    return pg.evaluate("""() => { const s = CAR13.G.s; return {
      screen: CAR13.G.screen, overlay: CAR13.G.overlay, cables: s.cables,
      locks: s.locks, eli: s.eli, ending: s.ending, items: s.items,
      time: Math.round(s.timeLeft), wrong: s.wrongCodes }; }""")

def main():
    exe = os.path.expanduser("~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome")
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=exe, args=["--no-sandbox", "--disable-dev-shm-usage"])
        pg = b.new_page(viewport={"width": 1280, "height": 800})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(BASE); pg.wait_for_timeout(800)

        # ---- clean run: read everything, rescue Eli, lobby
        click(pg, "enter")
        click(pg, "hot-suitcase")     # wrench
        click(pg, "hot-uv")
        click(pg, "hot-crown"); click(pg, "hot-bell"); click(pg, "hot-carpet")
        click(pg, "hot-dial")
        for stop, d in [(0, 4), (1, 8), (2, 1)]:
            click(pg, f"stop-{stop}"); click(pg, f"dial-{d}")
        click(pg, "test-latch")
        assert state(pg)["overlay"] == "decision1", state(pg)
        click(pg, "dec-trace")
        click(pg, "hot-suitcase")     # pry: yellow 1
        click(pg, "hot-mirror")       # UV: green 9
        click(pg, "hot-panel")
        for d in (4, 7, 1, 9):
            click(pg, f"key-{d}")
        click(pg, "key-enter")
        assert state(pg)["overlay"] == "decision2", state(pg)
        click(pg, "dec-stabilize")
        click(pg, "hot-eli"); click(pg, "rescue")
        assert state(pg)["eli"] == "free", state(pg)
        click(pg, "hot-gate")
        click(pg, "key-left"); click(pg, "key-right"); click(pg, "lever-lobby")
        pg.wait_for_function("CAR13.G.screen === 'ending'", timeout=30000)
        s = state(pg)
        print("WIN RUN:", json.dumps(s))
        assert s["screen"] == "ending" and s["ending"] == "lobby" and s["cables"] == 3 and s["wrong"] == 0, s
        pg.screenshot(path=os.path.join(ROOT, "screenshots", "x-lobby-clean.png"))

        # ---- losing run: guess three times
        click(pg, "end-menu"); click(pg, "enter")
        for i in range(3):
            click(pg, "hot-dial")
            click(pg, "stop-0"); click(pg, f"dial-{i + 1}")
            click(pg, "test-latch")
            pg.wait_for_timeout(500)   # let the tilt spring settle
            print(f"guess {i+1}:", json.dumps(state(pg)))
        s = state(pg)
        print("LOSE RUN:", json.dumps(s))
        assert s["ending"] == "plunge" and s["cables"] == 0, s
        pg.screenshot(path=os.path.join(ROOT, "screenshots", "x-plunge.png"))

        # ---- wide window layout
        pg2 = b.new_page(viewport={"width": 1920, "height": 1080})
        pg2.goto(BASE + "?shift=3"); pg2.wait_for_timeout(900)
        pg2.screenshot(path=os.path.join(ROOT, "screenshots", "x-1920-shift3.png"))
        print("1920 shift3:", json.dumps(state(pg2)))
        b.close()
    print("ERRORS:", errors if errors else "none")
    print("PLAYTHROUGH PASS")

if __name__ == "__main__":
    main()

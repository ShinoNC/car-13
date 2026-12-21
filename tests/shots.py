#!/usr/bin/env python3
"""Capture CAR 13 staging states at 1280x800 (and extras) via Chromium."""
import sys, os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
os.makedirs(OUT, exist_ok=True)
BASE = "file://" + os.path.join(ROOT, "game", "index.html")

NAMES = {1: "1-car-13", 2: "2-brass-dial", 3: "3-one-cable-fatal",
         4: "4-one-cable-miracle", 5: "x-shifts", 6: "x-keypad", 7: "x-lock3-gate", 8: "x-uv-marker-dialogue"}

def main():
    # usage: shots.py [shot ...] [--suffix -v4] [--jpg]
    args = sys.argv[1:]
    suffix = ""
    if "--suffix" in args:
        i = args.index("--suffix"); suffix = args[i + 1]; del args[i:i + 2]
    jpg = "--jpg" in args
    args = [a for a in args if a != "--jpg"]
    shots = [int(a) for a in args] or [1, 2, 3, 4, 5, 6]
    errors = []
    with sync_playwright() as p:
        exe = os.path.expanduser("~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome")
        b = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None,
                              args=["--no-sandbox", "--disable-dev-shm-usage"])
        pg = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        pg.on("console", lambda m: errors.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        for n in shots:
            pg.goto(f"{BASE}?shot={n}")
            pg.wait_for_timeout(900)
            state = pg.evaluate("""() => { const s = CAR13.G.s; return {
                screen: CAR13.G.screen, overlay: CAR13.G.overlay, cables: s.cables,
                locks: s.locks, eli: s.eli, ending: s.ending, time: Math.round(s.timeLeft),
                tilt: CAR13.G.tilt, items: s.items }; }""")
            path = os.path.join(OUT, NAMES[n] + suffix + (".jpg" if jpg else ".png"))
            if jpg:
                pg.screenshot(path=path, type="jpeg", quality=93)
            else:
                pg.screenshot(path=path)
            print(n, NAMES[n], json.dumps(state), os.path.getsize(path))
        b.close()
    print("ERRORS:", errors if errors else "none")

if __name__ == "__main__":
    main()

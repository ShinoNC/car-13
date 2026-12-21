# CAR 13

**Three locks. Three cables. One elevator slipping fast.**

A one-room Art Deco escape game in the browser. A wrong code snaps a cable and tilts the cabin for real. Read every clue in the room, free the pinned mechanic Eli Vance, and choose what a cable is worth.

- **Play:** https://car-13.pages.dev/
- **Game:** [`game/`](game/) — static HTML/CSS/JS, no network, no build step. Open `game/index.html`.
- **Code:** `game/js/logic.js` (pure rules), `game/js/art.js` (the cabin, painted in code), `game/js/audio.js` (synthesised sound), `game/js/main.js` (screens, HUD, input).
- **Assets:** [`assets/`](assets/) — five asset sheets rendered from the live game code. There are no image files in the game; every asset is drawn on canvas.
- **Screenshots:** [`screenshots/`](screenshots/)
- **Tests:** [`tests/`](tests/) — logic selftest, contrast measurement, playthrough and screenshot staging.

3 locks · 3 cables · 2 decision cards · 4 endings · 12 shifts + a daily car.

Full description: [`game/README.md`](game/README.md)

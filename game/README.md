# CAR 13

**Three locks. Three cables. One elevator slipping fast.**

An Art Deco hotel elevator is stuck between floors with its night
mechanic, Eli Vance, pinned under a fallen gate grille. The brake has
four minutes. The car has three cables. And the law of the room is
painted in crimson over the gate:

> **WRONG CODE SNAPS A CABLE**

Every code is written somewhere in the cabin. Nothing needs guessing —
but testing a guess costs a cable, tilts the car permanently
(0° → −3.5° → +6.5°), and brings the pit seven floors closer.

## The room

One cabin, one frame, everything in sight: a scissor iron gate with the
brick shaft dropping away behind it (lit floor doors above, counterweight,
red pit lamp below), a cracked mirror, a rotary brass dial safe, a
mahogany control board with floor indicator and keypad, a staff phone box
on a live rail, an intercom the night desk is actually listening to, a
stranger's suitcase, an anchor carpet — and Eli.

## The three locks

1. **The brass dial.** The plate reads CROWN › BELL › ANCHOR, ◄ ► ◄.
   The crest over the gate, the plate under the service bell and the
   number woven into the carpet are the combination. TEST LATCH is not
   a free guess. Reward: the breaker key.
   - *Decision:* **overload the fuse** (−1 cable, the hidden yellow-card or UV-mirror digit burns
     into view; digits already in plain sight never count) or **manual trace** (+20 seconds — Eli seats the loose
     governor lead while he talks you down the coloured loom).
2. **Four colours.** Blue service plate, the red lit floor, the yellow
   room card pried out of the suitcase with the wrench, and the green
   digit a mechanic wrote with a UV marker pen, visible only under the UV torch in
   the cracked mirror. Reward: the gate keycard.
   - *Decision:* **pry the phone box** for the gold master passcard
     (−1 cable — **fatal on one cable**, and the game says so) or
     **stabilize the brake** (+45 seconds).
3. **The dual-key gate.** Breaker key left, keycard right, then the
   lever: LOBBY 01, or ROOF 13 if the master passcard is in your pocket.

## Eli

Eli is not set dressing. He talks you through his own car, the night desk
talks through the intercom, and lifting the grille off his leg costs real
brake seconds (35 on the first shift, more when the grille is heavier).
Pull the lever without him and the ending, the score and the desk all
remember it.

## Four endings

- **THE PLUNGE** — no cables, or no brake.
- **LOBBY 01** — marble, lamplight, and a very quiet bell.
- **ONE-CABLE MIRACLE** — out on a single strand of steel.
- **ROOF 13** — the floor that is not on the dial.

Endings, best shift scores and the previous car are kept in
localStorage. The report grades you, lists what each cable paid for, and
dares you to chase the endings you have not found.

## Twelve shifts + the daily car

The night roster is twelve seeded shifts — rain in the shaft, the wedding
car, Eli's last shift — plus a daily car that repaints at midnight. This
is not a palette swap: each shift seeds new dial and keypad codes, and
the cabin is repainted from those exact numbers (crown, bell, carpet,
blue plate, lit floor, suitcase card, UV mirror), with its own brake
time, grille weight, brake bonus and fuse digit. The renderer only ever
reads the logic state, so a number on the wall is always the number the
lock accepts.

## How to play

Click the room. The next thing worth noticing breathes gently; hover
names every fitting. HINT asks Eli. CLUES opens your notebook. Digits
type codes, Esc closes panels, M mutes. All sound — cable hum, dial
ticks, the snap, the gate folding, the bell — is synthesised in WebAudio;
there are no samples.

## Structure

- `js/logic.js` — pure rules: shifts, locks, cables, decisions, rescue,
  endings, scoring, hints. No DOM; fully tested from Node.
- `js/art.js` — the cabin painted in code: one-point perspective planes,
  shaft throat, scissor gate that folds for real, Eli, suitcase, dial,
  mirror, control board, cable diagram. Cached offscreen per run state.
- `js/audio.js` — synthesised effects and shaft ambience.
- `js/main.js` — state, input (tilt-aware hit testing), HUD, overlays,
  title, endings, staging states reached through the real rules.

The room lays out to the viewport (wider windows show more shaft, never
letterbox bars), renders at device pixel ratio, and ships with Cinzel and
Josefin Sans (OFL) so the brass plates look the same everywhere.

## Verification

- `tests/selftest.js` — 98 checks: codes, snaps, tilt, both decisions
  both ways, fatal pry, rescue rules, all four endings, twelve shifts
  deterministic/distinct/solvable, daily car, time budgets.
- `tests/contrast.js` — WCAG ratios for 45 text elements, smallest first.
- `tests/playthrough.py` — real Chromium mouse clicks through a clean
  rescue (3/3 cables, 0 wrong codes) and a three-guess plunge, plus a
  1920×1080 layout check.
- `tests/shots.py` — the four submission states, each reached by playing
  the rules, not by painting a mock-up.

'use strict';
/* CAR 13 — pure game logic. No DOM, no canvas: every code, cable and
   ending can be exercised from Node (tests/selftest.js). The renderer
   only ever reads the state this file produces, so a number painted in
   the cabin is always the number the lock will accept. */

const Car13Logic = (() => {

  // ---- deterministic PRNG (mulberry32) -----------------------------------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function distinctDigits(rand, n) {
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const out = [];
    while (out.length < n) {
      const i = Math.floor(rand() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }

  /* Twelve night shifts plus a daily car. Every field here is honoured by
     the run: brake seconds, what freeing Eli costs, what stabilising the
     brake buys back, and which keypad digit an overloaded fuse reveals. */
  const SHIFTS = [
    { name: 'THE 7:13 CAR',      note: 'Eli Vance, pinned. Four minutes of brake.', time: 240, rescue: 35, brake: 45, fuseDigit: 0 },
    { name: 'RAIN IN THE SHAFT', note: 'Water on the rails. The brake fades early.', time: 225, rescue: 35, brake: 40, fuseDigit: 1 },
    { name: 'THE WEDDING CAR',   note: 'Confetti in the gate. A heavier grille fell.', time: 240, rescue: 50, brake: 45, fuseDigit: 2 },
    { name: 'BLACKOUT FLOOR',    note: 'One sconce dead. Eli knows the dark by touch.', time: 255, rescue: 30, brake: 35, fuseDigit: 3 },
    { name: 'THE COUNTERWEIGHT', note: 'A loose counterweight rides the next rail.', time: 215, rescue: 35, brake: 50, fuseDigit: 0 },
    { name: 'MIDNIGHT INSPECTION', note: 'The inspector changed every plate at noon.', time: 240, rescue: 40, brake: 45, fuseDigit: 1 },
    { name: 'COLD GREASE',       note: 'January in the shaft. Everything turns slow.', time: 265, rescue: 55, brake: 40, fuseDigit: 2 },
    { name: 'THE OPERA RUSH',    note: 'Thirteen floors of people waiting. Hurry.', time: 205, rescue: 30, brake: 45, fuseDigit: 3 },
    { name: 'A SPARE FUSE',      note: 'Someone left the fuse box generous tonight.', time: 240, rescue: 35, brake: 60, fuseDigit: 0 },
    { name: 'THE LONG DROP',     note: 'Stuck high. The fall below is all of it.', time: 220, rescue: 45, brake: 45, fuseDigit: 1 },
    { name: 'ELI’S LAST SHIFT',  note: 'Retirement at dawn. He refuses to miss it.', time: 250, rescue: 25, brake: 45, fuseDigit: 2 },
    { name: 'CAR 13, AGAIN',     note: 'Same car. New plates. No second luck.', time: 195, rescue: 40, brake: 35, fuseDigit: 3 },
  ];

  /* Build a shift: id 1..12, or 'daily' with a YYYY-MM-DD string.
     Shift 1 is the canonical car (dial 4-8-1, keypad 4-7-1-9); the rest
     are seeded, and the cabin is repainted from these exact digits. */
  function makeShift(id, dateStr) {
    let base, seed, label;
    if (id === 'daily') {
      const d = String(dateStr || '2026-12-21');
      seed = 0;
      for (let i = 0; i < d.length; i++) seed = (seed * 31 + d.charCodeAt(i)) >>> 0;
      const r0 = rng(seed ^ 0x9e3779b9);
      base = { name: 'THE DAILY CAR', note: 'New plates every midnight — ' + d + '.',
               time: 210 + Math.floor(r0() * 5) * 15, rescue: 30 + Math.floor(r0() * 4) * 5,
               brake: 40 + Math.floor(r0() * 3) * 5, fuseDigit: Math.floor(r0() * 4) };
      label = 'DAILY';
    } else {
      const n = Math.max(1, Math.min(12, id | 0));
      base = SHIFTS[n - 1];
      seed = (0xC4130000 + n * 7919) >>> 0;
      label = 'SHIFT ' + String(n).padStart(2, '0');
      id = n;
    }
    let dial, keypad;
    if (id === 1) { dial = [4, 8, 1]; keypad = [4, 7, 1, 9]; }
    else {
      const r = rng(seed);
      dial = distinctDigits(r, 3);
      keypad = distinctDigits(r, 4);
    }
    return Object.assign({}, base, {
      id, label, seed,
      dial,                       // [crown, bell, anchor]  ◄ ► ◄
      keypad,                     // [blue dot, lit floor, suitcase card, UV mirror]
      litFloor: keypad[1],        // the floor the car hangs at
    });
  }

  const TILT = { 3: 0, 2: -3.5, 1: 6.5, 0: 11 };

  function newRun(shift) {
    return {
      shift,
      cables: 3,
      timeLeft: shift.time,
      elapsed: 0,
      locks: [false, false, false],
      items: { wrench: false, uv: false, breakerKey: false, keycard: false, master: false },
      consumed: { breakerKey: false, keycard: false, master: false }, // keys leave the hand for good; tools stay
      seen: { crown: false, bell: false, anchor: false, blue: false, floor: false, card: false, mirror: false },
      suitcaseOpen: false,
      uvOnMirror: false,
      fuseRevealed: -1,           // keypad index burned into view, or -1
      decisions: [],              // 'overload' | 'trace' | 'pry' | 'stabilize'
      eli: 'pinned',              // 'pinned' | 'free' | 'left'
      wrongCodes: 0,
      snaps: [],                  // causes, in order — printed on the report
      keysIn: { left: false, right: false },
      ending: null,               // 'plunge' | 'lobby' | 'miracle' | 'roof'
      endingCause: '',
      hintsUsed: 0,
    };
  }

  function snap(s, cause) {
    s.cables = Math.max(0, s.cables - 1);
    s.snaps.push(cause);
    if (s.cables === 0) finish(s, 'plunge', cause);
    return s.cables;
  }

  function finish(s, ending, cause) {
    if (s.ending) return s.ending;
    s.ending = ending;
    s.endingCause = cause || '';
    if (ending !== 'plunge' && s.eli === 'pinned') s.eli = 'left';
    return ending;
  }

  /* Lock 1 — the rotary brass dial. Testing a wrong combination is not a
     free guess: the latch solenoid kicks the governor and a cable goes. */
  function testDial(s, combo) {
    if (s.locks[0] || s.ending) return { ok: false, reason: 'done' };
    const want = s.shift.dial;
    if (combo.length === 3 && combo.every((d, i) => d === want[i])) {
      s.locks[0] = true;
      s.items.breakerKey = true;
      return { ok: true };
    }
    s.wrongCodes++;
    snap(s, 'WRONG DIAL ' + combo.join('-'));
    return { ok: false, snapped: true };
  }

  /* Only two keypad digits are ever truly hidden: the yellow card inside
     the locked case and the UV writing in the mirror. The blue plate and
     lit floor are painted in plain sight, so a fuse never "reveals" them. */
  function fuseTarget(s) {
    const hidden = [];
    if (!s.seen.card) hidden.push(2);
    if (!s.seen.mirror) hidden.push(3);
    if (!hidden.length) return -1;
    return hidden.includes(s.shift.fuseDigit) ? s.shift.fuseDigit
      : hidden.includes(3) ? 3 : hidden[0];
  }

  /* Decision 1, offered the moment the breaker key is in hand. */
  function decision1(s, choice) {
    if (!s.locks[0] || s.decisions.length > 0 || s.ending) return { ok: false };
    if (choice === 'overload' && fuseTarget(s) < 0) return { ok: false, reason: 'nothing-hidden' };
    s.decisions.push(choice);
    if (choice === 'overload') {
      s.fuseRevealed = fuseTarget(s);
      if (s.fuseRevealed === 2) s.seen.card = true; else s.seen.mirror = true;
      snap(s, 'OVERLOADED FUSE');
      return { ok: true, revealed: s.fuseRevealed, snapped: true };
    }
    // Manual trace: Eli seats the loose governor lead while he talks you
    // down the loom, buying the brake twenty seconds and confirming the
    // two panel digits. Safe, and exactly +20.
    s.timeLeft += 20;
    s.seen.blue = true; s.seen.floor = true;
    return { ok: true, traced: true, added: 20 };
  }

  /* Lock 2 — the four-digit keypad. */
  function enterKeypad(s, digits) {
    if (s.locks[1] || s.ending) return { ok: false, reason: 'done' };
    if (!s.locks[0]) return { ok: false, reason: 'no-power' };
    const want = s.shift.keypad;
    if (digits.length === 4 && digits.every((d, i) => d === want[i])) {
      s.locks[1] = true;
      s.items.keycard = true;
      return { ok: true };
    }
    s.wrongCodes++;
    snap(s, 'WRONG CODE ' + digits.join(''));
    return { ok: false, snapped: true };
  }

  /* Decision 2 — the phone box hides the master passcard, and prying it
     off its live rail always costs a cable. On one cable that is fatal,
     and the game says so before you touch it. */
  function decision2(s, choice) {
    if (!s.locks[1] || s.decisions.length > 1 || s.ending) return { ok: false };
    s.decisions.push(choice);
    if (choice === 'pry') {
      s.items.master = true;
      snap(s, 'PRIED THE PHONE BOX');
      return { ok: true, master: true, snapped: true };
    }
    s.timeLeft += s.shift.brake;
    return { ok: true, added: s.shift.brake };
  }

  /* Eli Vance, the night mechanic, pinned by the fallen grille. Freeing
     him needs the wrench and real seconds off the brake. */
  function rescueEli(s) {
    if (s.eli !== 'pinned' || s.ending) return { ok: false, reason: 'done' };
    if (!s.items.wrench) return { ok: false, reason: 'no-wrench' };
    if (s.timeLeft <= s.shift.rescue) return { ok: false, reason: 'no-time' };
    s.timeLeft -= s.shift.rescue;
    s.eli = 'free';
    return { ok: true, cost: s.shift.rescue };
  }

  function insertKey(s, side) {
    // A seated key is spent: it leaves the inventory and stays in the gate.
    if (side === 'left' && s.items.breakerKey) {
      s.keysIn.left = true; s.items.breakerKey = false; s.consumed.breakerKey = true;
    }
    if (side === 'right' && s.items.keycard) {
      s.keysIn.right = true; s.items.keycard = false; s.consumed.keycard = true;
    }
    return s.keysIn.left && s.keysIn.right;
  }

  /* Lock 3 — both keys turned, then the lever. The roof needs the master
     passcard in the slot; the lobby on a single cable is the miracle. */
  function pullLever(s, dest) {
    if (s.ending) return { ok: false, reason: 'done' };
    if (!(s.keysIn.left && s.keysIn.right)) return { ok: false, reason: 'keys' };
    if (dest === 'roof' && !s.items.master) return { ok: false, reason: 'no-master' };
    s.locks[2] = true;
    if (dest === 'roof') { s.items.master = false; s.consumed.master = true; }
    if (dest === 'roof') finish(s, 'roof', 'MASTER PASSCARD');
    else if (s.cables === 1) finish(s, 'miracle', 'ONE CABLE');
    else finish(s, 'lobby', 'LOBBY 01');
    return { ok: true, ending: s.ending };
  }

  function expire(s) {
    if (!s.ending) { s.timeLeft = 0; finish(s, 'plunge', 'THE BRAKE GAVE OUT'); }
    return s.ending;
  }

  const ENDINGS = {
    plunge:  { title: 'THE PLUNGE',        sub: 'Car 13 keeps its number.' },
    lobby:   { title: 'LOBBY 01',          sub: 'Marble, lamplight, and a very quiet bell.' },
    miracle: { title: 'ONE-CABLE MIRACLE', sub: 'One strand of steel did the work of three.' },
    roof:    { title: 'ROOF 13',           sub: 'The master passcard opens the floor that is not on the dial.' },
  };

  function score(s) {
    if (!s.ending || s.ending === 'plunge') {
      return { points: s.locks.filter(Boolean).length * 150, grade: '—' };
    }
    let p = 1000;
    p += s.cables * 350;
    p += Math.round(s.timeLeft) * 4;
    p += s.eli === 'free' ? 600 : 0;
    p += s.ending === 'roof' ? 500 : s.ending === 'miracle' ? 400 : 0;
    p -= s.wrongCodes * 120;
    p -= s.hintsUsed * 40;
    const grade = p >= 2900 ? 'S' : p >= 2500 ? 'A' : p >= 2050 ? 'B' : p >= 1600 ? 'C' : 'D';
    return { points: Math.max(0, p), grade };
  }

  /* One honest hint for wherever the player actually is. */
  function hint(s) {
    if (!s.items.wrench) return 'A wrench is sitting on the suitcase. Take it — Eli is pinned, and the case is locked.';
    if (!s.items.uv) return 'Eli’s UV torch is glowing violet by his boot. Violet UV light shows what the sconces hide.';
    if (!s.locks[0]) return 'The dial plate reads CROWN, BELL, ANCHOR. Count the crown, the bell, the carpet — then turn ◄ ► ◄.';
    if (!s.suitcaseOpen) return 'Pry the suitcase with the wrench. The yellow tag is only half the story.';
    if (!s.uvOnMirror) return 'Shine the UV torch into the cracked mirror.';
    if (!s.locks[1]) return 'Four colours, four digits: blue dot, the lit floor, the yellow card, the violet UV mirror.';
    if (s.eli === 'pinned') return 'The gate will open. Eli will not walk out of it unless you lift that grille.';
    if (!s.locks[2]) return 'Breaker key left, gate keycard right. Then choose where Car 13 goes.';
    return 'Breathe.';
  }

  return { SHIFTS, TILT, ENDINGS, makeShift, newRun, snap, testDial, decision1, fuseTarget,
           enterKeypad, decision2, rescueEli, insertKey, pullLever, expire,
           score, hint };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Car13Logic;

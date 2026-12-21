'use strict';
/* CAR 13 — three locks, three cables, one elevator slipping fast.
   A one-room escape game: read the car, never guess a code, and decide
   what a cable is worth. Eli Vance is pinned under the gate grille and
   the night desk is listening on the intercom; both of them remember
   what you chose. Twelve seeded shifts and a daily car repaint every
   plate in the cabin from the same numbers the locks accept. */

(() => {
  const L = Car13Logic, A = Car13Art, AU = Car13Audio, P = A.P;
  const canvas = document.getElementById('car13');
  const c = canvas.getContext('2d');

  // ---- viewport: the room is laid out to the window, never letterboxed --
  let W = 1280, H = 800, OX = 0, SCALE = 1;
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    H = 800;
    W = Math.round(Math.max(1060, Math.min(1720, 800 * vw / vh)));
    OX = (W - 1280) / 2;
    SCALE = Math.min(vw / W, vh / H);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * SCALE * dpr);
    canvas.height = Math.round(H * SCALE * dpr);
    canvas.style.width = Math.round(W * SCALE) + 'px';
    canvas.style.height = Math.round(H * SCALE) + 'px';
    c.setTransform(SCALE * dpr, 0, 0, SCALE * dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- save ---------------------------------------------------------------
  const SAVE_KEY = 'car13-v1';
  let save = { endings: {}, shifts: {}, attempts: 0, last: null, prev: null, muted: false };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* fresh car */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  function recordEnding(s) {
    const sc = L.score(s);
    save.prev = save.last;
    save.last = { ending: s.ending, shift: s.shift.label, cables: s.cables,
                  timeLeft: Math.round(s.timeLeft), eli: s.eli, cause: s.endingCause,
                  points: sc.points, grade: sc.grade };
    save.endings[s.ending] = (save.endings[s.ending] || 0) + 1;
    if (s.ending !== 'plunge') {
      const k = String(s.shift.id);
      if (!save.shifts[k] || sc.points > save.shifts[k]) save.shifts[k] = sc.points;
    }
    persist();
  }

  // ---- game state ----------------------------------------------------------
  const G = {
    screen: 'title', overlay: null, s: null, t: 0,
    dial: [0, 0, 0], dialStop: 0, keyEntry: [],
    msg: { who: 'ELI VANCE · MECHANIC', text: 'Easy. Easy. Nobody touch a code they don’t know.' },
    sparks: [], shake: 0, flash: 0, tilt: 0, tiltVel: 0,
    gateOpen: 0, leverPulled: null, endAt: 0, frozen: false,
    hoverLabel: '', intercomStage: 0, started: false, keyRejectUntil: 0, toast: null,
  };

  function say(who, text) { G.msg = { who, text }; }
  const ELI = 'ELI VANCE · MECHANIC', DESK = 'INTERCOM · NIGHT DESK', YOU = 'YOU';

  function startRun(id, quiet) {
    const date = new Date().toISOString().slice(0, 10);
    G.s = L.newRun(L.makeShift(id, date));
    G.dial = [0, 0, 0]; G.dialStop = 0; G.keyEntry = [];
    G.overlay = null; G.sparks = []; G.shake = 0; G.flash = 0;
    G.tilt = 0; G.tiltVel = 0; G.gateOpen = 0; G.leverPulled = null;
    G.intercomStage = 0; G.started = true;
    if (!quiet) { save.attempts++; persist(); }
    say(ELI, 'Grille came down on my leg when the governor kicked. Three locks between us and the lobby — and Car 13 punishes guessing.');
  }
  startRun(1, true);
  G.started = false;

  /* Sparks leave a real source in a cone, fast ones rare, then gravity
     in update() bends every one of them down. o.dir is the cone axis
     (PI/2 = straight down, out of the ceiling), o.spread its half-angle;
     with no options it is a small all-round pop for latches and keys. */
  function burst(x, y, n, power, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = o.dir == null ? Math.random() * Math.PI * 2
        : o.dir + (Math.random() + Math.random() - 1) * (o.spread || 1);
      const v = (45 + Math.pow(Math.random(), 1.7) * 380) * (power || 1);
      G.sparks.push({ x: x + (Math.random() - .5) * (o.jitter || 6),
                      y: y + (Math.random() - .5) * 5,
                      vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.dir == null ? 90 : 0),
                      life: .6 + Math.random() * .9, w: .65 + Math.random() * .7 });
    }
  }
  /* Staging only: run each spark forward by its OWN age under the same
     gravity update() uses, so a frozen frame shows falling arcs at every
     stage of the shower instead of one ring of equal-aged particles. */
  function ageSparks(lo, hi, from) {
    G.sparks.slice(from || 0).forEach((p, i) => {
      const h = ((i * 2654435761) >>> 8) % 1000 / 1000;
      const age = lo + h * (hi - lo);
      p.x += p.vx * age * .88;
      p.y += p.vy * age + 380 * age * age;
      p.vy += 760 * age; p.vx *= .82;
      p.life = Math.max(.18, p.life - age * 1.15);
    });
  }

  function onSnap(cause) {
    const s = G.s;
    G.shake = 22; G.flash = 1;
    G.tiltVel += (s.cables === 2 ? -2.4 : 3.4);
    // the cable parts above the roof: the shower comes through the ceiling
    // hatch over the gate, and the fitting that was touched arcs once, small
    burst(640, 114, 95, 1.05, { dir: Math.PI / 2, spread: .85, jitter: 90 });
    const arc = { dial: [375, 388], keypad: [910, 204], fuse: [375, 388],
                  phone: [1141, 238] }[cause];
    if (arc) burst(arc[0], arc[1], 26, .6, { dir: Math.PI / 2, spread: 1.5 });
    AU.fx.snap();
    if (s.ending === 'plunge') { beginEnding(); return; }
    say(ELI, s.cables === 2
      ? 'THERE goes one. Feel that lean? Two cables, and the car already hates us. Read the room — don’t guess.'
      : 'Last cable holding us. Do the next thing slowly — the floor is listening, seven floors down.');
  }

  function beginEnding() {
    const s = G.s;
    if (G.screen === 'ending') return;
    recordEnding(s);
    G.overlay = null;
    if (s.ending === 'plunge') {
      AU.fx.plunge(); G.shake = 30; G.flash = 1;
      burst(640, 112, 130, 1.25, { dir: Math.PI / 2, spread: 1, jitter: 130 });
      say(DESK, 'Car 13? Car 13, answer the intercom. …Oh, no.');
      G.screen = 'ending';
    } else {
      AU.fx.gate();
      G.endAt = G.t + 1.5;               // watch the iron fold first
      G.screen = 'opening';
      say(DESK, s.ending === 'roof' ? 'That floor is not on my board. Who gave you a master passcard?'
        : 'I see the gate. I see you. ' + (s.eli === 'free' ? 'And Eli — thank God, Eli too.' : '…Where is Eli?'));
    }
  }

  // ---- input ---------------------------------------------------------------
  let buttons = [], mouse = { x: -99, y: -99 };
  function addBtn(x, y, w, h, id, fn, scene) { buttons.push({ x, y, w, h, id, fn, scene: !!scene }); }
  function mouseScene() {
    const cx = 640 + OX, cy = 400, a = -G.tilt * Math.PI / 180;
    const dx = mouse.x - cx, dy = mouse.y - cy;
    return { x: 640 + dx * Math.cos(a) - dy * Math.sin(a),
             y: 400 + dx * Math.sin(a) + dy * Math.cos(a) };
  }
  function inside(b, p) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }
  function hovering(x, y, w, h, scene) {
    return inside({ x, y, w, h }, scene ? mouseScene() : mouse);
  }
  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / SCALE, y: (e.clientY - r.top) / SCALE };
  }
  canvas.addEventListener('pointermove', e => { mouse = toLocal(e); });
  canvas.addEventListener('pointerdown', e => {
    mouse = toLocal(e);
    AU.ensure(); AU.ambient();
    const ms = mouseScene();
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (inside(b, b.scene ? ms : mouse)) { b.fn(); return; }
    }
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (G.overlay) G.overlay = null;
      else if (G.screen === 'play') G.overlay = 'menu';
    }
    if (G.overlay === 'keypad' && /^[0-9]$/.test(e.key)) pressKey(+e.key);
    if (G.overlay === 'keypad' && e.key === 'Backspace') G.keyEntry.pop();
    if (G.overlay === 'keypad' && e.key === 'Enter') submitKeypad();
    if (G.overlay === 'dial' && /^[0-9]$/.test(e.key)) setDial(+e.key);
    if ((e.key === 'm' || e.key === 'M') && !G.overlay) toggleSound();
  });

  function toggleSound() {
    save.muted = AU.toggle(); persist();
  }
  if (save.muted && !AU.muted) AU.toggle();

  // ---- shared UI pieces ------------------------------------------------------
  function button(x, y, w, h, label, id, fn, o) {
    o = o || {};
    const hov = !o.disabled && hovering(x, y, w, h);
    A.rr(c, x + 3, y + 5, w, h, 10); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill();
    A.rr(c, x, y + (hov ? -2 : 0), w, h, 10);
    const kinds = {
      brass:   [[0, '#F6DE9C'], [.45, '#D4A853'], [1, '#9A742E']],
      red:     [[0, '#C93A46'], [.5, '#9E2430'], [1, '#64121D']],
      teal:    [[0, '#26525A'], [.5, '#17383E'], [1, '#0E242A']],
      ghost:   [[0, 'rgba(16,38,44,.95)'], [1, 'rgba(8,22,26,.95)']],
      green:   [[0, '#2FA36B'], [1, '#14532F']],
    };
    c.fillStyle = o.disabled ? '#22303A'
      : A.lg(c, x, y, x, y + h, kinds[o.kind || 'teal']);
    c.fill();
    c.strokeStyle = hov ? '#FFE9AE' : (o.kind === 'brass' ? '#5C4214' : 'rgba(212,168,83,.85)');
    c.lineWidth = hov ? 2.6 : 1.8; c.stroke();
    if (hov) {
      c.fillStyle = 'rgba(255,240,200,.14)';
      A.rr(c, x, y - 2, w, h * .52, 10); c.fill();
    }
    A.text(c, label, x + w / 2 + (o.icon ? 12 : 0), y + h / 2 + (hov ? -2 : 0) + 1,
           o.size || 18, o.disabled ? '#9FB4BC' : (o.kind === 'brass' ? '#2E2004' : '#FFFFFF'),
           { weight: 800, spacing: o.spacing == null ? 1.6 : o.spacing, font: o.serif ? A.SERIF : A.SANS,
             shadow: o.kind === 'brass' ? 0 : 5 });
    if (o.icon) o.icon(x + 26, y + h / 2 + (hov ? -2 : 0));
    if (!o.disabled) addBtn(x, y, w, h, id, fn);
    return hov;
  }

  function closeX(x, y) {
    const hov = hovering(x - 18, y - 18, 36, 36);
    c.beginPath(); c.arc(x, y, 17, 0, 7);
    c.fillStyle = hov ? '#9E2430' : '#12262C'; c.fill();
    c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 6.5, y - 6.5); c.lineTo(x + 6.5, y + 6.5);
    c.moveTo(x + 6.5, y - 6.5); c.lineTo(x - 6.5, y + 6.5);
    c.stroke();
    addBtn(x - 18, y - 18, 36, 36, 'close', () => { G.overlay = null; AU.fx.tick(); });
  }

  function panelTitle(x, y, w, kicker, title, color) {
    A.text(c, kicker, x + w / 2, y, 13, color || '#F2D58A', { weight: 800, spacing: 4 });
    A.text(c, title, x + w / 2, y + 34, 36, '#FFFFFF', { font: A.SERIF, weight: 800, spacing: 2, shadow: 8 });
    c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + w / 2 - 120, y + 58); c.lineTo(x + w / 2 - 16, y + 58);
    c.moveTo(x + w / 2 + 16, y + 58); c.lineTo(x + w / 2 + 120, y + 58);
    c.stroke();
    c.fillStyle = P.brass;
    A.poly(c, [[x + w / 2, y + 51], [x + w / 2 + 8, y + 58], [x + w / 2, y + 65], [x + w / 2 - 8, y + 58]]);
    c.fill();
  }

  const fmt = sec => {
    sec = Math.max(0, Math.ceil(sec));
    return String((sec / 60) | 0).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  };

  function drawHUD() {
    const s = G.s;
    c.fillStyle = A.lg(c, 0, 0, 0, 86, [[0, '#143036'], [.7, '#0C1E22'], [1, '#08161A']]);
    c.fillRect(0, 0, W, 86);
    c.fillStyle = A.lg(c, 0, 82, 0, 88, [[0, '#F2D58A'], [.5, '#B98F3E'], [1, '#6B4E1B']]);
    c.fillRect(0, 83, W, 3.4);
    // wordmark
    A.crown(c, 38, 34, 34, P.brass);
    A.text(c, 'CAR 13', 66, 36, 37, '#FFFFFF', { font: A.SERIF, weight: 800, spacing: 2, align: 'left', shadow: 6 });
    A.text(c, s.shift.label + ' · ' + s.shift.name, 68, 66, 12.5, '#F2D58A',
           { weight: 800, spacing: 1.8, align: 'left' });
    const div = x => {
      c.strokeStyle = 'rgba(212,168,83,.35)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x, 14); c.lineTo(x, 72); c.stroke();
    };
    const mid = OX;   // stats ride with the room on wide windows
    div(292 + mid * .4);
    // cables: three ropes, snapped ones red and frayed
    let x = 312 + mid * .4;
    A.text(c, 'CABLES', x, 18, 12.5, '#C9D8D2', { weight: 800, spacing: 2.6, align: 'left' });
    for (let i = 0; i < 3; i++) {
      const whole = s.cables === 3 || (s.cables === 2 && i < 2) || (s.cables === 1 && i === 1);
      const px = x + 12 + i * 24;
      c.lineCap = 'round';
      if (whole) {
        c.strokeStyle = s.cables === 1 ? '#FFD34D' : '#C7D6DC'; c.lineWidth = 4.4;
        c.beginPath(); c.moveTo(px, 30); c.lineTo(px, 68); c.stroke();
        c.strokeStyle = 'rgba(20,34,40,.8)'; c.lineWidth = 1.6;
        for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(px - 3, 32 + k * 6.4); c.lineTo(px + 3, 36 + k * 6.4); c.stroke(); }
      } else {
        c.strokeStyle = '#FF6A5E'; c.lineWidth = 3.6;
        c.beginPath(); c.moveTo(px, 30); c.quadraticCurveTo(px + 7, 42, px + 2, 48); c.stroke();
        for (let k = 0; k < 4; k++) {
          c.lineWidth = 2;
          c.beginPath(); c.moveTo(px + 2, 48); c.lineTo(px - 6 + k * 5, 58 + (k % 2) * 4); c.stroke();
        }
      }
    }
    A.text(c, s.cables + '/3', x + 88, 50, 38, s.cables <= 1 ? '#FF8A7E' : '#FFFFFF',
           { font: A.SERIF, weight: 800, align: 'left', shadow: 6 });
    // brake clock
    x = 478 + mid * .55; div(x - 20);
    A.text(c, 'BRAKE', x, 18, 12.5, '#C9D8D2', { weight: 800, spacing: 2.6, align: 'left' });
    const low = s.timeLeft < 45 && !s.ending;
    if (low) {
      A.pill(c, x - 8, 28, 118, 46, 'rgba(158,36,48,' + (.55 + Math.sin(G.t * 6) * .3) + ')', '#FF8A7E');
    }
    A.text(c, fmt(s.timeLeft), x, 52, 40, low ? '#FFFFFF' : '#F6DE9C',
           { font: A.SERIF, weight: 800, align: 'left', shadow: 6 });
    // brake bar
    const frac = A.clamp(s.timeLeft / (s.shift.time + s.shift.brake), 0, 1);
    A.rr(c, x, 76, 104, 5, 2.5); c.fillStyle = 'rgba(255,255,255,.16)'; c.fill();
    A.rr(c, x, 76, 104 * frac, 5, 2.5);
    c.fillStyle = low ? '#FF5A52' : '#D4A853'; c.fill();
    // locks
    x = 640 + mid * .7; div(x - 20);
    A.text(c, 'LOCKS', x, 18, 12.5, '#C9D8D2', { weight: 800, spacing: 2.6, align: 'left' });
    s.locks.forEach((done, i) => A.lockBadge(c, x + 18 + i * 42, 50, i + 1, done));
    A.text(c, s.locks.filter(Boolean).length + '/3', x + 128, 50, 30, '#FFFFFF',
           { font: A.SERIF, weight: 800, align: 'left' });
    // Eli
    x = 824 + mid * .85; div(x - 20);
    A.text(c, 'ELI', x, 18, 12.5, '#C9D8D2', { weight: 800, spacing: 2.6, align: 'left' });
    c.save();
    c.beginPath(); c.arc(x + 20, 50, 21, 0, 7); c.clip();
    c.fillStyle = '#17383E'; c.fillRect(x - 2, 28, 46, 46);
    c.translate(x + 20, 56); c.scale(.52, .52); c.translate(-(x + 20), -56);
    A.eliHead(c, x + 20, 50, G.t, s.eli === 'pinned' ? 'hurt' : 'free');
    c.restore();
    c.beginPath(); c.arc(x + 20, 50, 21, 0, 7);
    c.strokeStyle = s.eli === 'pinned' ? '#FF8A7E' : '#5FE0A0'; c.lineWidth = 2.4; c.stroke();
    A.text(c, s.eli === 'pinned' ? 'PINNED' : s.eli === 'free' ? 'FREE' : 'LEFT', x + 50, 42, 19,
           s.eli === 'pinned' ? '#FF8A7E' : '#5FE0A0', { weight: 800, spacing: 1.4, align: 'left' });
    A.text(c, s.eli === 'pinned' ? 'leg under the grille' : s.eli === 'free' ? 'splinted · coming with you' : 'still in the car',
           x + 50, 63, 12.5, '#C9D8D2', { weight: 700, align: 'left' });
    // cable diagram, pinned to the right edge
    const dw = 218, dx = W - dw - 14;
    A.cableDiagram(c, s, dx, 6, dw, 74, G.t);
    const tilt = L.TILT[s.cables];
    A.pill(c, dx + 8, 54, 92, 21, 'rgba(6,16,19,.94)', tilt ? '#FF8A7E' : 'rgba(212,168,83,.7)');
    A.text(c, 'TILT ' + (tilt > 0 ? '+' : '') + tilt.toFixed(1) + '°', dx + 54, 65, 13.5,
           tilt ? '#FFB3A8' : '#F4E8CF', { weight: 800, spacing: 1 });
    A.pill(c, dx + dw - 96, 54, 88, 21, 'rgba(6,16,19,.94)', 'rgba(212,168,83,.7)');
    A.text(c, 'FLOOR ' + s.shift.litFloor + '½', dx + dw - 52, 65, 13.5, '#F4E8CF', { weight: 800, spacing: 1 });
  }

  function objective() {
    const s = G.s;
    if (s.ending) return 'CAR 13 HAS DECIDED';
    if (!s.items.wrench || !s.items.uv) return 'TAKE THE WRENCH · UV TORCH';
    if (!s.locks[0]) return 'LOCK 1 · CROWN · BELL · ANCHOR';
    if (!s.locks[1]) return 'LOCK 2 · BLUE, RED, YELLOW, UV';
    if (s.eli === 'pinned') return 'LOCK 3 · ELI IS STILL PINNED';
    return 'LOCK 3 · BOTH KEYS · LEVER';
  }

  function drawBanner() {
    const cx = W / 2;
    // objective chip, left
    A.pill(c, 16, 96, 336, 32, 'rgba(6,16,19,.93)', 'rgba(212,168,83,.8)');
    c.beginPath(); c.arc(38, 112, 6, 0, 7);
    c.fillStyle = G.s.cables <= 1 ? '#FF5A52' : '#5FE0A0'; c.fill();
    A.text(c, objective(), 54, 113, 14.5, '#FFFFFF', { weight: 800, spacing: 1.2, align: 'left' });
    // the law of the room, in crimson, where a judge cannot miss it
    const bw = 404;
    A.rr(c, cx - bw / 2 + 3, 99, bw, 36, 8); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill();
    A.rr(c, cx - bw / 2, 95, bw, 36, 8);
    c.fillStyle = A.lg(c, 0, 95, 0, 131, [[0, '#B8323E'], [.55, '#8E1D29'], [1, '#64121D']]);
    c.fill(); c.strokeStyle = '#F2D58A'; c.lineWidth = 2; c.stroke();
    A.text(c, 'WRONG CODE SNAPS A CABLE', cx, 114, 21, '#FFFFFF',
           { weight: 800, spacing: 2.4, shadow: 6 });
    // hover label, right
    if (G.hoverLabel) {
      const w = G.hoverLabel.length * 9.6 + 34;
      A.pill(c, W - w - 16, 96, w, 32, 'rgba(6,16,19,.94)', '#F2D58A');
      A.text(c, G.hoverLabel, W - w / 2 - 16, 113, 14.5, '#F6DE9C', { weight: 800, spacing: 1.6 });
    }
  }

  const ITEMS = [
    { key: 'wrench', label: 'WRENCH', draw: (x, y) => A.iconWrench(c, x, y, 58, -0.7),
      info: 'Eli’s wrench. It pries suitcases and lifts iron off legs.' },
    { key: 'uv', label: 'UV TORCH', draw: (x, y) => A.iconUV(c, x, y, 56, true),
      info: 'A violet UV torch, same colour as the mirror dot. UV marker-pen ink shows up under it.' },
    { key: 'breakerKey', label: 'BREAKER', draw: (x, y) => A.iconKey(c, x, y, 58),
      info: 'Heavy brass, still warm. The left side of the gate.' },
    { key: 'keycard', label: 'GATE CARD', draw: (x, y) => A.iconCard(c, x, y, 58, false),
      info: 'The keypad spat it out. The right side of the gate.' },
    { key: 'master', label: 'MASTER', draw: (x, y) => A.iconCard(c, x, y, 58, true),
      info: 'Gold. It opens the floor that is not on the dial.' },
  ];

  function drawBottom() {
    const s = G.s, y = 696;
    c.fillStyle = A.lg(c, 0, y, 0, 800, [[0, '#10262C'], [.25, '#0C1E22'], [1, '#060F13']]);
    c.fillRect(0, y, W, 104);
    c.fillStyle = A.lg(c, 0, y - 2, 0, y + 3, [[0, '#F2D58A'], [.5, '#B98F3E'], [1, '#6B4E1B']]);
    c.fillRect(0, y - 1, W, 3.4);
    A.text(c, 'IN YOUR HANDS', 20, y + 15, 11.5, '#C9D8D2', { weight: 800, spacing: 2.6, align: 'left' });
    ITEMS.forEach((it, i) => {
      const x = 18 + i * 76, yy = y + 26, has = s.items[it.key];
      const hov = has && hovering(x, yy, 68, 68);
      A.rr(c, x, yy, 68, 68, 10);
      c.fillStyle = has
        ? A.lg(c, x, yy, x, yy + 68, [[0, '#1E434B'], [1, '#0E242A']])
        : 'rgba(255,255,255,.045)';
      c.fill();
      c.strokeStyle = hov ? '#FFE9AE' : has ? 'rgba(212,168,83,.9)' : 'rgba(180,205,200,.22)';
      c.lineWidth = hov ? 2.6 : 1.7; c.stroke();
      if (has) {
        c.fillStyle = A.rg(c, x + 34, yy + 30, 0, 40, [[0, 'rgba(255,228,180,.22)'], [1, 'rgba(255,228,180,0)']]);
        c.beginPath(); c.arc(x + 34, yy + 30, 40, 0, 7); c.fill();
        it.draw(x + 34, yy + 29);
        A.text(c, it.label, x + 34, yy + 59, 10, '#FFFFFF', { weight: 800, spacing: .6 });
        addBtn(x, yy, 68, 68, 'item-' + it.key, () => { say(YOU, it.info); AU.fx.tick(); });
      } else if (s.consumed && s.consumed[it.key]) {
        // spent for good: the key is in the gate, not in your hand
        c.save(); c.globalAlpha = .32; it.draw(x + 34, yy + 27); c.restore();
        c.strokeStyle = '#5FE0A0'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x + 22, yy + 30); c.lineTo(x + 30, yy + 39); c.lineTo(x + 48, yy + 18); c.stroke();
        A.text(c, 'IN GATE', x + 34, yy + 59, 10.5, '#8FFFC4', { weight: 800, spacing: 1 });
      } else {
        c.strokeStyle = 'rgba(180,205,200,.18)'; c.lineWidth = 1.4;
        c.beginPath(); c.arc(x + 34, yy + 34, 13, 0, 7); c.stroke();
      }
    });
    // notebook slot
    const nx = 18 + 5 * 76;
    const nhov = hovering(nx, y + 26, 68, 68);
    A.rr(c, nx, y + 26, 68, 68, 10);
    c.fillStyle = A.lg(c, nx, y + 26, nx, y + 94, [[0, '#3A2A16'], [1, '#1E1509']]); c.fill();
    c.strokeStyle = nhov ? '#FFE9AE' : 'rgba(212,168,83,.9)'; c.lineWidth = nhov ? 2.6 : 1.7; c.stroke();
    c.save(); c.translate(nx + 34, y + 55); c.rotate(-.07);
    A.rr(c, -17, -22, 36, 46, 4); c.fillStyle = '#EFE3C4'; c.fill();
    c.fillStyle = '#7E1B26'; c.fillRect(-17, -22, 7, 46);
    c.strokeStyle = 'rgba(90,74,50,.7)'; c.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-5, -13 + i * 8); c.lineTo(14 - (i % 2) * 6, -13 + i * 8); c.stroke(); }
    c.restore();
    A.text(c, 'CLUES', nx + 34, y + 85, 10.5, '#FFFFFF', { weight: 800, spacing: 1.4 });
    if (G.screen === 'play') addBtn(nx, y + 26, 68, 68, 'clues', () => { G.overlay = 'clues'; AU.fx.tick(); });

    // dialogue: Eli, the desk, or your own head
    const dx = 492, dw = W - dx - 238;
    A.rr(c, dx, y + 12, dw, 82, 12);
    c.fillStyle = 'rgba(4,12,15,.92)'; c.fill();
    c.strokeStyle = 'rgba(212,168,83,.55)'; c.lineWidth = 1.6; c.stroke();
    const whoColor = G.msg.who === ELI ? '#F6DE9C' : G.msg.who === DESK ? '#8FD8FF' : '#C9D8D2';
    c.beginPath(); c.arc(dx + 20, y + 30, 5.4, 0, 7); c.fillStyle = whoColor; c.fill();
    A.text(c, G.msg.who, dx + 34, y + 31, 13, whoColor, { weight: 800, spacing: 2.2, align: 'left' });
    A.wrap(c, G.msg.text, dx + 20, y + 55, dw - 40, 21, 16.5, '#FFFFFF',
           { weight: 600, align: 'left' });
    // right-hand controls
    const bx = W - 220;
    if (G.screen === 'play' || G.screen === 'opening') {
      button(bx, y + 12, 98, 38, 'HINT', 'hint', () => {
        G.s.hintsUsed++; say(ELI, L.hint(G.s)); AU.fx.phone();
      }, { kind: 'teal', size: 15 });
      button(bx + 106, y + 12, 98, 38, 'MENU', 'menu', () => { G.overlay = 'menu'; AU.fx.tick(); },
             { kind: 'ghost', size: 15 });
      button(bx, y + 56, 98, 38, 'SHIFTS', 'shifts', () => { G.overlay = 'shifts'; AU.fx.tick(); },
             { kind: 'ghost', size: 15 });
      button(bx + 106, y + 56, 98, 38, AU.muted ? 'SOUND OFF' : 'SOUND ON', 'sound',
             () => { toggleSound(); }, { kind: 'ghost', size: 13.5 });
    } else if (G.screen === 'title') {
      button(bx, y + 12, 204, 38, 'HOW TO PLAY', 'title-how', () => { G.overlay = 'menu'; AU.fx.tick(); },
             { kind: 'ghost', size: 14.5 });
      button(bx, y + 56, 98, 38, 'SHIFTS', 'title-shifts', () => { G.overlay = 'shifts'; AU.fx.tick(); },
             { kind: 'teal', size: 15 });
      button(bx + 106, y + 56, 98, 38, AU.muted ? 'SOUND OFF' : 'SOUND ON', 'sound',
             () => { toggleSound(); }, { kind: 'ghost', size: 13.5 });
    } else {
      A.text(c, '12 SHIFTS · DAILY CAR', bx + 102, y + 34, 14, '#F2D58A', { weight: 800, spacing: 1.6 });
      A.text(c, '4 ENDINGS · 1 MECHANIC', bx + 102, y + 58, 14, '#FFFFFF', { weight: 800, spacing: 1.6 });
      A.text(c, 'NO GUESSING', bx + 102, y + 80, 12.5, '#FFB3A8', { weight: 800, spacing: 2.4 });
    }
  }

  // ---- touching the room -----------------------------------------------------
  function hotspotAction(id) {
    const s = G.s;
    switch (id) {
      case 'crown':
        s.seen.crown = true; AU.fx.tick();
        say(YOU, 'The hotel crest over the gate: a crown, and under it a ' + s.shift.dial[0] +
            ' in white enamel. First stop of the dial, turned left.');
        break;
      case 'bell':
        s.seen.bell = true; AU.fx.bell();
        say(ELI, 'That bell has rung for ninety years. Plate under it says ' + s.shift.dial[1] +
            '. Second stop — and that one turns right.');
        break;
      case 'carpet':
        s.seen.anchor = true; AU.fx.tick();
        say(YOU, 'Anchor medallion, worn pale by shoes. Woven into the red ring around it: ' +
            s.shift.dial[2] + '. Third stop, left again.');
        break;
      case 'mirror':
        if (s.items.uv && !s.uvOnMirror) {
          s.uvOnMirror = true; s.seen.mirror = true; AU.fx.uv();
          burst(340, 260, 14, .35);
          say(ELI, 'Ha. My UV marker pen, ten years on. Violet dot, ' + s.shift.keypad[3] +
              ' — I wrote it so I’d never have to guess in the dark.');
        } else if (s.uvOnMirror) {
          s.seen.mirror = true;
          say(YOU, 'Violet UV light, cracked silver, and a circled ' + s.shift.keypad[3] + ' signed E.V.');
        } else {
          say(YOU, 'Cracked from the grille’s fall. Something was written on the silvering once — the sconces won’t show it.');
        }
        break;
      case 'uv':
        if (!s.items.uv) {
          s.items.uv = true; AU.fx.pickup();
          say(ELI, 'My UV torch. Point it at the mirror when the keypad starts asking questions.');
        }
        break;
      case 'suitcase':
        if (!s.items.wrench) {
          s.items.wrench = true; AU.fx.pickup();
          say(ELI, 'My wrench, on a stranger’s suitcase. Take it. It opens cases — and it lifts iron.');
        } else if (!s.suitcaseOpen) {
          s.suitcaseOpen = true; s.seen.card = true; AU.fx.pry();
          burst(950, 590, 20, .5);
          say(YOU, 'The lock gives with a sound like a knuckle. Yellow room card inside: ' +
              s.shift.keypad[2] + ', thirteenth floor, nobody checked in.');
        } else {
          s.seen.card = true;
          say(YOU, 'A folded shirt, a hotel sticker, and the yellow ' + s.shift.keypad[2] + '.');
        }
        break;
      case 'dial':
        if (s.locks[0]) say(YOU, 'The breaker cabinet hangs open, four coloured wires breathing in the dark: blue, red, yellow, violet.');
        else { G.overlay = 'dial'; AU.fx.clunk(); }
        break;
      case 'panel':
        s.seen.blue = true; s.seen.floor = true;
        if (!s.locks[0]) {
          AU.fx.deny();
          say(ELI, 'Keypad’s dead until the breaker dial turns. Blue plate says ' + s.shift.keypad[0] +
              ', and we’re hung at ' + s.shift.keypad[1] + ' and a half. Remember both.');
        } else if (s.locks[1]) {
          say(YOU, 'The keypad glows green and satisfied. It will not be asked twice.');
        } else { G.overlay = 'keypad'; AU.fx.beep(4); }
        break;
      case 'phone':
        AU.fx.phone();
        say(s.items.master ? YOU : ELI, s.items.master
          ? 'Scorched glass and a torn live rail. The gold card is in your pocket; the cable it cost is not coming back.'
          : 'Staff phone. See the gold glint behind the glass? Master passcard, wired to the live rail. Prying it out will cost a cable — ask me after the keypad.');
        break;
      case 'intercom': {
        AU.fx.phone();
        const lines = [
          'Night desk. I have you between floors and the engineer is forty minutes out. The brake is not.',
          'I can hear the cables from here. Whatever you are reading in there, read it twice.',
          'Eli Vance has worked this car for thirty-one years. Bring him down with you.',
          'Lobby is lit. Kettle is on. All I need is a car that arrives instead of falls.',
        ];
        say(DESK, lines[Math.min(lines.length - 1, G.intercomStage++)]);
        break;
      }
      case 'eli':
        G.overlay = 'eli'; AU.fx.tick();
        break;
      case 'gate':
      case 'lever':
        if (!s.locks[0] || !s.locks[1]) {
          AU.fx.clunk();
          say(ELI, 'Dual-key gate. Breaker key on the left, keycard on the right, then the lever. We are ' +
              (2 - s.locks.slice(0, 2).filter(Boolean).length) + ' lock' +
              (s.locks[0] ? '' : 's') + ' short of that conversation.');
        } else { G.overlay = 'gate'; AU.fx.clunk(); }
        break;
    }
  }

  function drawHotspots() {
    if (G.screen !== 'play' || G.overlay) { G.hoverLabel = ''; return; }
    const s = G.s;
    // big forgiving areas first, exact fittings last so they win the click
    const order = ['eli', 'gate', 'carpet', 'intercom', 'phone', 'suitcase',
                   'mirror', 'panel', 'lever', 'dial', 'crown', 'bell', 'uv'];
    G.hoverLabel = '';
    // the thing the room wants you to notice next, breathing gently
    let next = null;
    if (!s.items.wrench) next = 'suitcase';
    else if (!s.items.uv) next = 'uv';
    else if (!s.locks[0]) next = (s.seen.crown && s.seen.bell && s.seen.anchor) ? 'dial'
      : !s.seen.crown ? 'crown' : !s.seen.bell ? 'bell' : 'carpet';
    else if (!s.locks[1]) next = !s.suitcaseOpen ? 'suitcase' : !s.uvOnMirror ? 'mirror' : 'panel';
    else if (s.eli === 'pinned') next = 'eli';
    else next = 'gate';
    order.forEach(id => {
      if (id === 'uv' && s.items.uv) return;
      const h = A.HOTSPOTS[id];
      const hov = hovering(h.x, h.y, h.w, h.h, true);
      if (hov) G.hoverLabel = h.label;
      if (id === next || hov) {
        const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
        const pulse = hov ? 1 : .62 + Math.sin(G.t * 3.2) * .38;
        c.save();
        c.strokeStyle = 'rgba(246,222,156,' + (.95 * pulse) + ')';
        c.lineWidth = hov ? 3.4 : 2.6;
        c.shadowColor = 'rgba(255,220,150,.9)'; c.shadowBlur = hov ? 18 : 10;
        const r = 15 + (hov ? 3 : Math.sin(G.t * 3.2) * 3);
        // corner ticks, not a box around the art
        const x0 = h.x + 4, y0 = h.y + 4, x1 = h.x + h.w - 4, y1 = h.y + h.h - 4, L2 = 22;
        if (hov) {
          [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(p => {
            c.beginPath();
            c.moveTo(p[0] + p[2] * L2, p[1]); c.lineTo(p[0], p[1]); c.lineTo(p[0], p[1] + p[3] * L2);
            c.stroke();
          });
        }
        c.beginPath(); c.arc(cx, id === 'eli' ? 452 : cy, r, 0, 7); c.stroke();
        c.beginPath(); c.arc(cx, id === 'eli' ? 452 : cy, 4.4, 0, 7);
        c.fillStyle = 'rgba(255,240,200,' + pulse + ')'; c.fill();
        c.restore();
      }
      addBtn(h.x, h.y, h.w, h.h, 'hot-' + id, () => hotspotAction(id), true);
    });
    canvas.style.cursor = G.hoverLabel ? 'pointer' : 'default';
  }

  // ---- lock overlays ---------------------------------------------------------
  function dimRoom(a) {
    c.fillStyle = 'rgba(3,9,12,' + (a == null ? .38 : a) + ')';
    c.fillRect(0, 86, W, 610);
  }

  function clueCard(x, y, w, h, icon, name, where, digit, seen, color) {
    A.rr(c, x, y, w, h, 11);
    c.fillStyle = seen ? A.lg(c, x, y, x, y + h, [[0, '#1E434B'], [1, '#0E242A']]) : 'rgba(255,255,255,.05)';
    c.fill();
    c.strokeStyle = seen ? (color || 'rgba(212,168,83,.9)') : 'rgba(180,205,200,.3)';
    c.lineWidth = 2; c.stroke();
    icon(x + w / 2, y + 25);
    A.text(c, name, x + w / 2, y + 53, 13.5, '#FFFFFF', { weight: 800, spacing: 1.6 });
    A.text(c, where, x + w / 2, y + 70, 11.5, '#C9D8D2', { weight: 700 });
    if (seen) {
      c.beginPath(); c.arc(x + w / 2, y + h - 21, 17.5, 0, 7);
      c.fillStyle = '#08161A'; c.fill();
      c.strokeStyle = color || P.brass; c.lineWidth = 2.2; c.stroke();
      A.text(c, String(digit), x + w / 2, y + h - 20, 26, '#FFFFFF', { font: A.SERIF, weight: 800 });
    } else {
      A.text(c, 'NOT READ YET', x + w / 2, y + h - 21, 11, '#FFB3A8', { weight: 800, spacing: 1.4 });
    }
  }

  function setDial(d) {
    G.dial[G.dialStop] = ((d % 10) + 10) % 10;
    AU.fx.tick();
  }

  function overlayDial() {
    const s = G.s;
    dimRoom();
    const x = 44, y = 104, w = 586, h = 578;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 30, w, 'LOCK 1 OF 3 · BREAKER CABINET', 'THE BRASS DIAL');
    closeX(x + w - 30, y + 30);
    const cx = x + 196, cy = y + 252, r = 132;
    A.dialFace(c, cx, cy, r, G.dial[G.dialStop]);
    // click the numbers on the ring itself
    for (let d = 0; d < 10; d++) {
      const a = -Math.PI / 2 + ((d - G.dial[G.dialStop]) / 10) * Math.PI * 2;
      const px = cx + Math.cos(a) * r * .66, py = cy + Math.sin(a) * r * .66;
      addBtn(px - 19, py - 19, 38, 38, 'dial-' + d, () => setDial(d));
    }
    button(cx - 128, cy + 148, 58, 46, '◄', 'dial-down', () => setDial(G.dial[G.dialStop] - 1), { size: 20 });
    button(cx + 70, cy + 148, 58, 46, '►', 'dial-up', () => setDial(G.dial[G.dialStop] + 1), { size: 20 });
    A.text(c, 'TURN', cx, cy + 172, 12.5, '#C9D8D2', { weight: 800, spacing: 2.6 });
    // three stops, with the directions cast into the plate
    const stops = [
      { dir: '◄', name: 'CROWN', icon: (px, py) => A.crown(c, px, py, 30, P.brass) },
      { dir: '►', name: 'BELL', icon: (px, py) => A.bellIcon(c, px, py, 32) },
      { dir: '◄', name: 'ANCHOR', icon: (px, py) => A.anchor(c, px, py, 46, P.brass) },
    ];
    A.text(c, 'YOUR SETTING', x + 452, y + 118, 12.5, '#C9D8D2', { weight: 800, spacing: 2.4 });
    stops.forEach((st, i) => {
      const sx = x + 362, sy = y + 134 + i * 92, sw = 182, sh = 80;
      const sel = G.dialStop === i;
      A.rr(c, sx, sy, sw, sh, 12);
      c.fillStyle = sel ? A.lg(c, sx, sy, sx, sy + sh, [[0, '#26525A'], [1, '#122E35']]) : 'rgba(255,255,255,.05)';
      c.fill();
      c.strokeStyle = sel ? '#FFE9AE' : 'rgba(212,168,83,.55)';
      c.lineWidth = sel ? 3 : 1.8; c.stroke();
      st.icon(sx + 34, sy + 40);
      A.text(c, st.name, sx + 64, sy + 26, 14, '#FFFFFF', { weight: 800, spacing: 1.6, align: 'left' });
      A.text(c, i === 1 ? 'turn right' : 'turn left', sx + 64, sy + 48, 12.5, '#C9D8D2', { weight: 700, align: 'left' });
      A.text(c, st.dir, sx + 118, sy + 42, 19, '#F6DE9C', { weight: 800 });
      c.beginPath(); c.arc(sx + 154, sy + 40, 22, 0, 7);
      c.fillStyle = '#08161A'; c.fill();
      c.strokeStyle = sel ? '#FFE9AE' : P.brass; c.lineWidth = 2.4; c.stroke();
      A.text(c, String(G.dial[i]), sx + 154, sy + 41, 31, '#FFFFFF', { font: A.SERIF, weight: 800 });
      addBtn(sx, sy, sw, sh, 'stop-' + i, () => { G.dialStop = i; AU.fx.tick(); });
    });
    // what you have actually read in the room
    const cards = [
      [(px, py) => A.crown(c, px, py, 38, P.brass), 'CROWN', 'crest over the gate', s.shift.dial[0], s.seen.crown],
      [(px, py) => A.bellIcon(c, px, py, 40), 'BELL', 'plate under the bell', s.shift.dial[1], s.seen.bell],
      [(px, py) => A.anchor(c, px, py, 48, P.brass), 'ANCHOR', 'woven in the carpet', s.shift.dial[2], s.seen.anchor],
    ];
    cards.forEach((cd, i) => clueCard(x + 30 + i * 132, y + 452, 122, 112, cd[0], cd[1], cd[2], cd[3], cd[4]));
    const unread = cards.filter(cd => !cd[4]).length;
    button(x + 436, y + 452, 122, 74, 'TEST LATCH', 'test-latch', testLatch, { kind: 'red', size: 16.5, spacing: 1 });
    A.wrap(c, unread ? unread + ' plate' + (unread > 1 ? 's' : '') + ' unread. Testing blind snaps a cable.'
                     : 'All three plates read. Test it.',
           x + 497, y + 544, 128, 17, 12.5, unread ? '#FFB3A8' : '#8FFFC4', { weight: 800 });
  }

  function testLatch() {
    const s = G.s, res = L.testDial(s, G.dial.slice());
    if (res.ok) {
      AU.fx.latch(); burst(374, 452, 26, .5);
      G.overlay = 'decision1';
      say(ELI, 'Breaker key. Warm as toast. Now — the fuse box can burn one keypad digit into view, or I can trace the loom by hand. One of those costs a cable.');
    } else if (res.snapped) {
      G.overlay = null;
      onSnap('dial');
    }
  }

  function pressKey(d) {
    if (G.keyEntry.length < 4) { G.keyEntry.push(d); AU.fx.beep(d); }
  }
  function submitKeypad() {
    const s = G.s;
    if (G.keyEntry.length !== 4) { AU.fx.deny(); return; }
    const tried = G.keyEntry.slice();
    const res = L.enterKeypad(s, tried);
    if (res.ok) G.keyEntry = [];
    if (res.ok) {
      AU.fx.latch(); burst(910, 400, 30, .55);
      G.overlay = 'decision2';
      say(ELI, 'Gate card. Two locks down. And now you’re looking at the phone box, aren’t you. Everyone looks at the phone box.');
    } else if (res.snapped) {
      // The panel stays up long enough to read the verdict: the code you
      // typed, in red, with what it cost. Then the room takes over.
      G.keyRejectUntil = Date.now() + 1250;
      onSnap('keypad');
    }
  }

  function overlayKeypad() {
    const s = G.s;
    dimRoom();
    const w = 600, h = 578, x = W - w - 44, y = 104;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 30, w, 'LOCK 2 OF 3 · CONTROL BOARD', 'FOUR COLOURS');
    closeX(x + w - 30, y + 30);
    const dot = col => (px, py) => {
      c.beginPath(); c.arc(px, py, 15, 0, 7);
      c.fillStyle = A.rg(c, px - 5, py - 5, 0, 20, [[0, '#FFFFFF'], [.35, col], [1, '#0C1E22']]);
      c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.stroke();
    };
    const cards = [
      [dot('#2E7FD6'), 'BLUE', 'service plate', s.shift.keypad[0], s.seen.blue || s.fuseRevealed === 0, '#5FB4FF'],
      [dot('#E0444F'), 'RED', 'the lit floor', s.shift.keypad[1], s.seen.floor || s.fuseRevealed === 1, '#FF8A7E'],
      [dot('#F2C33D'), 'YELLOW', 'card in the case', s.shift.keypad[2], s.seen.card || s.fuseRevealed === 2, '#FFD34D'],
      [dot('#9B6BFF'), 'UV', 'violet, in the mirror', s.shift.keypad[3], s.seen.mirror || s.fuseRevealed === 3, '#B98CFF'],
    ];
    cards.forEach((cd, i) => {
      clueCard(x + 28 + i * 140, y + 92, 130, 116, cd[0], cd[1], cd[2], cd[3], cd[4], cd[5]);
      if (s.fuseRevealed === i) {
        A.pill(c, x + 44 + i * 140, y + 196, 98, 20, '#64121D', '#FF8A7E');
        A.text(c, 'BURNT IN', x + 93 + i * 140, y + 207, 11, '#FFB3A8', { weight: 800, spacing: 1.6 });
      }
    });
    // display
    const dx = x + 150, dy = y + 232, dw = 300;
    const rejected = G.keyRejectUntil > Date.now();
    A.rr(c, dx + (rejected ? Math.sin(G.t * 55) * 5 : 0), dy, dw, 66, 11);
    c.fillStyle = rejected ? '#3A0710' : '#04141A'; c.fill();
    c.strokeStyle = rejected ? '#FF5A52' : 'rgba(120,220,210,.65)';
    c.lineWidth = rejected ? 3.4 : 2.2; c.stroke();
    for (let i = 0; i < 4; i++) {
      const px = dx + 48 + i * 70;
      const col = ['#5FB4FF', '#FF8A7E', '#FFD34D', '#B98CFF'][i];
      c.beginPath(); c.arc(px, dy + 13, 5.4, 0, 7); c.fillStyle = col; c.fill();
      c.save(); c.shadowColor = '#4FE3D2'; c.shadowBlur = 14;
      A.text(c, G.keyEntry[i] == null ? '–' : String(G.keyEntry[i]), px, dy + 42, 40,
             rejected ? '#FFB3A8' : G.keyEntry[i] == null ? '#3E6A70' : '#AFFFF2', { font: A.SERIF, weight: 800 });
      c.restore();
    }
    // keys
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⏎'];
    keys.forEach((k, i) => {
      const col = i % 3, row = (i / 3) | 0;
      const kx = x + 150 + col * 104, ky = y + 308 + row * 58;
      if (k === '⏎') {
        button(kx, ky, 92, 52, 'ENTER', 'key-enter', submitKeypad,
               { kind: 'red', size: 16, disabled: G.keyEntry.length !== 4 });
      } else if (k === 'C') {
        button(kx, ky, 92, 52, 'CLEAR', 'key-clear', () => { G.keyEntry = []; AU.fx.tick(); },
               { kind: 'ghost', size: 15 });
      } else {
        const hov = hovering(kx, ky, 92, 52);
        A.rr(c, kx + 3, ky + 5, 92, 52, 10); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill();
        A.rr(c, kx, ky + (hov ? -2 : 0), 92, 52, 10);
        c.fillStyle = A.lg(c, kx, ky, kx, ky + 52, [[0, '#F2E4C2'], [.5, '#C9B28A'], [1, '#8F7752']]);
        c.fill();
        c.strokeStyle = hov ? '#FFE9AE' : 'rgba(40,28,10,.85)'; c.lineWidth = hov ? 3 : 1.8; c.stroke();
        A.text(c, String(k), kx + 46, ky + 27 + (hov ? -2 : 0), 30, '#2E2004', { font: A.SERIF, weight: 800 });
        addBtn(kx, ky, 92, 52, 'key-' + k, () => pressKey(k));
      }
    });
    if (rejected) {
      A.pill(c, x + w / 2 - 252, y + h - 48, 504, 38, '#64121D', '#FF5A52');
      A.text(c, '✕ WRONG CODE ' + G.keyEntry.join('') + ' · A CABLE SNAPPED · ' + s.cables + '/3 LEFT',
             x + w / 2, y + h - 28, 16, '#FFFFFF', { weight: 800, spacing: 1.2 });
      return;
    }
    const unread = cards.filter(cd => !cd[4]).length;
    A.text(c, unread ? unread + ' COLOUR' + (unread > 1 ? 'S' : '') + ' UNREAD · A WRONG CODE SNAPS A CABLE'
                     : 'EVERY COLOUR READ · THE CAR IS LISTENING',
           x + w / 2, y + h - 18, 13.5, unread ? '#FFB3A8' : '#8FFFC4', { weight: 800, spacing: 1.6 });
  }

  function choiceCard(x, y, w, h, o) {
    if (o.disabled) { c.save(); c.globalAlpha = .55; }
    const hov = !o.disabled && hovering(x, y, w, h);
    A.rr(c, x + 4, y + 7, w, h, 14); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill();
    A.rr(c, x, y + (hov ? -3 : 0), w, h, 14);
    c.fillStyle = A.lg(c, x, y, x, y + h, o.danger
      ? [[0, '#3E1420'], [1, '#1E0A10']] : [[0, '#1E434B'], [1, '#0E242A']]);
    c.fill();
    c.strokeStyle = hov ? '#FFE9AE' : o.danger ? '#FF8A7E' : 'rgba(212,168,83,.9)';
    c.lineWidth = hov ? 3.4 : 2.2; c.stroke();
    const yy = y + (hov ? -3 : 0);
    if (o.icon) o.icon(x + w / 2, yy + 56);
    A.wrap(c, o.title, x + w / 2, yy + 112, w - 36, 26, 22, '#FFFFFF',
           { font: A.SERIF, weight: 800, spacing: 1 });
    A.wrap(c, o.body, x + w / 2, yy + 168, w - 44, 20, 14.5, '#DCE9E4', { weight: 600 });
    // cost, big and impossible to misread
    A.pill(c, x + w / 2 - 126, yy + h - 58, 252, 40,
           o.danger ? '#64121D' : '#0A2E22', o.danger ? '#FF8A7E' : '#5FE0A0');
    A.text(c, o.cost, x + w / 2, yy + h - 37, 18, o.danger ? '#FFB3A8' : '#8FFFC4',
           { weight: 800, spacing: 1.4 });
    if (o.fatal) {
      c.save(); c.translate(x + w - 58, yy + 34); c.rotate(.14);
      A.rr(c, -58, -19, 116, 38, 7);
      c.fillStyle = '#B8323E'; c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.6; c.stroke();
      A.text(c, 'FATAL', 0, 1, 24, '#FFFFFF', { weight: 800, spacing: 4 });
      c.restore();
    }
    if (!o.disabled) addBtn(x, y, w, h, o.id, o.fn);
    if (o.disabled) c.restore();
  }

  function decisionPanel(kicker, title, sub) {
    dimRoom(.3);
    const w = 716, h = 436, x = W / 2 - w / 2, y = 142;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 32, w, kicker, title, '#FFB3A8');
    A.text(c, sub, x + w / 2, y + 104, 16, '#DCE9E4', { weight: 700 });
    return { x, y, w, h };
  }

  function overlayDecision1() {
    const s = G.s;
    const p = decisionPanel('BREAKER KEY IN HAND · ' + s.cables + ' CABLE' + (s.cables > 1 ? 'S' : '') + ' LEFT',
      'BURN IT, OR TRACE IT?', 'Eli: “The fuse box is generous and stupid. I am slow and alive. Choose.”');
    const target = L.fuseTarget(s);
    const colName = target >= 0 ? ['BLUE', 'RED', 'YELLOW', 'UV'][target] : 'NO HIDDEN';
    choiceCard(p.x + 30, p.y + 124, 318, 278, {
      id: 'dec-overload', danger: true, fatal: s.cables === 1 && target >= 0, disabled: target < 0,
      icon: (px, py) => {
        c.fillStyle = A.rg(c, px, py, 0, 66, [[0, 'rgba(255,140,70,.8)'], [1, 'rgba(255,140,70,0)']]);
        c.beginPath(); c.arc(px, py, 66, 0, 7); c.fill();
        A.rr(c, px - 46, py - 15, 92, 30, 15);
        c.fillStyle = 'rgba(190,230,235,.3)'; c.fill();
        c.strokeStyle = '#FFB3A8'; c.lineWidth = 2.4; c.stroke();
        c.strokeStyle = '#FFD34D'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px - 44, py);
        for (let k = 0; k <= 8; k++) c.lineTo(px - 44 + k * 11, py + (k % 2 ? -8 : 8));
        c.stroke();
      },
      title: 'OVERLOAD THE FUSE',
      body: target >= 0 ? 'Short the ' + colName.toLowerCase() + ' fuse: the hidden ' + (target === 3 ? 'UV mirror' : 'yellow card') + ' digit burns into view. The governor takes a cable.' : 'Both hidden digits are already read. There is nothing left for the fuse to burn.',
      cost: target < 0 ? 'NOTHING HIDDEN' : s.cables === 1 ? '−1 CABLE · THE LAST ONE' : '−1 CABLE · HIDDEN DIGIT',
      fn: () => {
        const r = L.decision1(s, 'overload');
        G.overlay = null;
        if (r.ok) onSnap('fuse');
        if (!s.ending) say(ELI, 'There. ' + colName + ' is burnt in and we are lighter by a cable. I hope the digit was handsome.');
      },
    });
    choiceCard(p.x + 368, p.y + 124, 318, 278, {
      id: 'dec-trace',
      icon: (px, py) => {
        ['#5FB4FF', '#FF5A52', '#FFD34D', '#B98CFF'].forEach((col, i) => {
          c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(px - 62, py - 26 + i * 17);
          c.bezierCurveTo(px - 20, py - 40 + i * 22, px + 18, py - 6 + i * 12, px + 62, py - 26 + i * 17);
          c.stroke();
          c.beginPath(); c.arc(px + 62, py - 26 + i * 17, 6.4, 0, 7); c.fillStyle = col; c.fill();
        });
      },
      title: 'MANUAL TRACE',
      body: 'Eli seats the loose governor lead by touch. Blue and red confirmed, brake steadied.',
      cost: '+20 SECONDS · SAFE',
      fn: () => {
        L.decision1(s, 'trace'); G.overlay = null; AU.fx.latch(); G.toast = { text: '+20s BRAKE', until: G.t + 2.2, good: true };
        say(ELI, 'Blue ' + s.shift.keypad[0] + ', red ' + s.shift.keypad[1] +
            '. Yellow is in the suitcase, the violet UV digit is in my mirror. See? Alive and everything.');
      },
    });
  }

  function overlayDecision2() {
    const s = G.s;
    const p = decisionPanel('GATE CARD IN HAND · ' + s.cables + ' CABLE' + (s.cables > 1 ? 'S' : '') + ' LEFT',
      'THE PHONE BOX', s.cables === 1
        ? 'Eli: “One cable, and that rail is live. Pry it and we are a story the desk tells.”'
        : 'Eli: “Gold card, live rail, floor thirteen. Or we buy the brake some manners.”');
    choiceCard(p.x + 30, p.y + 124, 318, 278, {
      id: 'dec-pry', danger: true, fatal: s.cables === 1,
      icon: (px, py) => {
        c.fillStyle = A.rg(c, px, py, 0, 76, [[0, 'rgba(255,220,140,.55)'], [1, 'rgba(255,220,140,0)']]);
        c.beginPath(); c.arc(px, py, 76, 0, 7); c.fill();
        A.iconCard(c, px, py, 118, true);
      },
      title: 'PRY THE PHONE BOX',
      body: 'Master passcard out of the live rail. Roof 13 becomes real — the rail takes a cable.',
      cost: s.cables === 1 ? '−1 CABLE · FATAL' : '−1 CABLE · MASTER 13',
      fn: () => {
        const r = L.decision2(s, 'pry');
        G.overlay = null;
        if (r.ok) { AU.fx.pry(); onSnap('phone'); }
        if (!s.ending) say(ELI, 'Gold card. Floor thirteen, if we live long enough to be snobs about it.');
      },
    });
    choiceCard(p.x + 368, p.y + 124, 318, 278, {
      id: 'dec-stabilize',
      icon: (px, py) => {
        c.beginPath(); c.arc(px, py, 40, 0, 7);
        c.fillStyle = A.rg(c, px - 10, py - 12, 0, 52, [[0, '#FFE9AE'], [.6, '#C99B44'], [1, '#6B4E1B']]);
        c.fill(); c.strokeStyle = '#3A2A08'; c.lineWidth = 2.4; c.stroke();
        c.beginPath(); c.arc(px, py, 31, 0, 7); c.fillStyle = '#0C1E22'; c.fill();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2;
          c.strokeStyle = '#F2D58A'; c.lineWidth = i % 3 ? 1.8 : 3.2;
          c.beginPath();
          c.moveTo(px + Math.cos(a) * 24, py + Math.sin(a) * 24);
          c.lineTo(px + Math.cos(a) * 29, py + Math.sin(a) * 29);
          c.stroke();
        }
        c.strokeStyle = '#5FE0A0'; c.lineWidth = 4.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + 8, py - 22); c.stroke();
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.2;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px - 17, py + 6); c.stroke();
        c.beginPath(); c.arc(px, py, 4.6, 0, 7); c.fillStyle = '#F2D58A'; c.fill();
      },
      title: 'STABILIZE THE BRAKE',
      body: 'Seat the brake shoes by hand. No gold card. No falling either.',
      cost: '+' + s.shift.brake + ' SECONDS · SAFE',
      fn: () => {
        L.decision2(s, 'stabilize'); G.overlay = null; AU.fx.clunk(); AU.fx.latch();
        say(ELI, 'Brake’s seated. ' + s.shift.brake + ' more seconds of being people instead of physics. Now — the gate. And me.');
      },
    });
  }

  function overlayEli() {
    const s = G.s;
    dimRoom(.26);
    const w = 560, h = 470, x = W - w - 46, y = 126;
    A.panel(c, x, y, w, h);
    closeX(x + w - 30, y + 30);
    // portrait
    c.save();
    A.rr(c, x + 30, y + 34, 168, 196, 14); c.clip();
    c.fillStyle = A.lg(c, x, y, x, y + 230, [[0, '#2B565E'], [1, '#10262C']]);
    c.fillRect(x + 30, y + 34, 168, 196);
    c.fillStyle = A.rg(c, x + 80, y + 70, 0, 150, [[0, 'rgba(255,222,175,.5)'], [1, 'rgba(255,222,175,0)']]);
    c.beginPath(); c.arc(x + 80, y + 70, 150, 0, 7); c.fill();
    // shoulders in plaid and denim
    c.beginPath();
    c.moveTo(x + 30, y + 230); c.bezierCurveTo(x + 40, y + 178, x + 76, y + 164, x + 114, y + 164);
    c.bezierCurveTo(x + 156, y + 164, x + 190, y + 182, x + 198, y + 230);
    c.closePath();
    c.fillStyle = A.lg(c, x + 30, y + 160, x + 198, y + 230, [[0, '#96603E'], [.6, '#6E3E28'], [1, '#3A2013']]);
    c.fill();
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = i % 3 ? 'rgba(40,18,10,.4)' : 'rgba(240,205,160,.4)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x + 38 + i * 19, y + 160); c.lineTo(x + 34 + i * 19, y + 232); c.stroke();
    }
    c.fillStyle = '#2C4256';
    A.poly(c, [[x + 78, y + 230], [x + 84, y + 186], [x + 144, y + 186], [x + 150, y + 230]]); c.fill();
    c.save();
    c.translate(x + 114, y + 122); c.scale(1.55, 1.55); c.translate(-(x + 114), -(y + 122));
    A.eliHead(c, x + 114, y + 122, G.t, s.eli === 'pinned' ? 'hurt' : 'free');
    c.restore();
    c.restore();
    A.rr(c, x + 30, y + 34, 168, 196, 14);
    c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 2.4; c.stroke();
    A.text(c, 'NIGHT MECHANIC', x + 222, y + 52, 12.5, '#F2D58A', { weight: 800, spacing: 3, align: 'left' });
    A.text(c, 'ELI VANCE', x + 220, y + 88, 38, '#FFFFFF', { font: A.SERIF, weight: 800, align: 'left', shadow: 8 });
    A.pill(c, x + 222, y + 110, 190, 30, s.eli === 'pinned' ? '#64121D' : '#0A2E22',
           s.eli === 'pinned' ? '#FF8A7E' : '#5FE0A0');
    A.text(c, s.eli === 'pinned' ? 'LEG PINNED · CONSCIOUS' : 'SPLINTED · MOBILE', x + 317, y + 126, 13,
           s.eli === 'pinned' ? '#FFB3A8' : '#8FFFC4', { weight: 800, spacing: 1.2 });
    A.wrap(c, s.eli === 'pinned'
      ? '“Thirty-one years I’ve kept this car honest. Tonight it dropped its own grille on me. Wrench under the frame, lift on three, and I walk out of here. It will cost the brake ' + s.shift.rescue + ' seconds. I won’t pretend otherwise.”'
      : '“Splint’s ugly and perfect. When that gate folds, I’m right behind you — and the desk owes us both the good kettle.”',
      x + 222, y + 166, 308, 21, 15.5, '#FFFFFF', { weight: 600, align: 'left' });
    // intercom strip
    A.rr(c, x + 30, y + 252, w - 60, 58, 11);
    c.fillStyle = 'rgba(4,12,15,.92)'; c.fill();
    c.strokeStyle = 'rgba(95,180,255,.55)'; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(x + 56, y + 281, 7, 0, 7);
    c.fillStyle = 'rgba(255,90,82,' + (.65 + Math.sin(G.t * 3.4) * .35) + ')'; c.fill();
    A.text(c, 'INTERCOM · NIGHT DESK', x + 76, y + 272, 12, '#8FD8FF', { weight: 800, spacing: 2.2, align: 'left' });
    A.text(c, s.eli === 'pinned' ? '“We can hear him breathing. Please keep it that way.”'
                                 : '“Eli? Eli, I heard that laugh. Come down.”',
           x + 76, y + 294, 15, '#FFFFFF', { weight: 600, align: 'left' });
    if (s.eli === 'pinned') {
      const can = s.items.wrench && s.timeLeft > s.shift.rescue;
      button(x + 30, y + 330, 322, 62,
             s.items.wrench ? 'LIFT THE GRILLE · −' + s.shift.rescue + 's' : 'NEEDS THE WRENCH',
             'rescue', () => {
               const r = L.rescueEli(s);
               if (r.ok) {
                 AU.fx.rescue(); G.shake = 7; burst(410, 640, 24, .5);
                 G.overlay = null;
                 say(ELI, 'THREE. …Oh, that’s better. That’s a leg again. Splint it with the crate slat and I’m yours. Gate, now.');
               }
             }, { kind: 'brass', size: 17, disabled: !can });
      button(x + 368, y + 330, 162, 62, 'NOT YET', 'eli-later', () => {
        G.overlay = null;
        say(ELI, 'Not yet, then. I’ll be here. The grille and I have an understanding.');
      }, { kind: 'ghost', size: 16 });
      A.text(c, 'LEAVING HIM IS AN ENDING TOO. IT IS NOT THE GOOD ONE.', x + w / 2, y + 426, 13,
             '#FFB3A8', { weight: 800, spacing: 1.6 });
    } else {
      button(x + 150, y + 336, 260, 58, 'BACK TO THE LOCKS', 'eli-back',
             () => { G.overlay = null; }, { kind: 'brass', size: 16 });
    }
  }

  function overlayGate() {
    const s = G.s;
    dimRoom(.26);
    const w = 584, h = 548, x = W - w - 36, y = 116;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 30, w, 'LOCK 3 OF 3 · DUAL-KEY SCISSOR GATE', 'BOTH KEYS');
    closeX(x + w - 30, y + 30);
    // the two cylinders
    [[x + 150, 'left', 'BREAKER KEY', s.keysIn.left], [x + 434, 'right', 'GATE KEYCARD', s.keysIn.right]].forEach(k => {
      const [px, side, label, inn] = k;
      A.brassPlate(c, px - 72, y + 96, 144, 178, 14);
      if (side === 'left') {
        c.beginPath(); c.arc(px, y + 168, 38, 0, 7);
        c.fillStyle = A.rg(c, px - 10, y + 156, 0, 48, [[0, '#FFE9AE'], [.6, '#B98F3E'], [1, '#4A340E']]);
        c.fill(); c.strokeStyle = '#3A2A08'; c.lineWidth = 2.6; c.stroke();
        if (inn) A.iconKey(c, px, y + 168, 104);
        else {
          c.beginPath(); c.arc(px, y + 158, 12, 0, 7); c.fillStyle = '#140E02'; c.fill();
          c.fillStyle = '#140E02';
          A.poly(c, [[px - 8, y + 164], [px + 8, y + 164], [px + 5, y + 196], [px - 5, y + 196]]); c.fill();
        }
      } else {
        A.rr(c, px - 9, y + 122, 18, 104, 9); c.fillStyle = '#140E02'; c.fill();
        if (inn) A.iconCard(c, px, y + 140, 104, s.items.master);
      }
      c.beginPath(); c.arc(px, y + 240, 11, 0, 7);
      c.fillStyle = inn ? '#5FE0A0' : '#5E1410'; c.fill();
      c.strokeStyle = '#2E2004'; c.lineWidth = 2; c.stroke();
      A.text(c, label, px, y + 262, 12.5, '#2E2004', { weight: 800, spacing: 1.4 });
      if (!inn) {
        button(px - 72, y + 286, 144, 44, side === 'left' ? 'TURN KEY' : 'SLIDE CARD', 'key-' + side, () => {
          L.insertKey(s, side); AU.fx.latch();
          say(ELI, side === 'left' ? 'Breaker’s in. Hear that? The gate remembers being a door.'
                                   : 'Card’s in. One lever between us and a floor with a kettle.');
        }, { kind: 'teal', size: 15 });
      } else {
        A.text(c, '✓ IN GATE · SPENT', px, y + 308, 13.5, '#8FFFC4', { weight: 800, spacing: 1.2 });
      }
    });
    const ready = s.keysIn.left && s.keysIn.right;
    if (s.eli === 'pinned') {
      A.rr(c, x + 36, y + 344, w - 72, 52, 11);
      c.fillStyle = 'rgba(100,18,29,.85)'; c.fill();
      c.strokeStyle = '#FF8A7E'; c.lineWidth = 2; c.stroke();
      A.text(c, 'ELI IS STILL PINNED UNDER THE GRILLE', x + w / 2, y + 364, 16, '#FFFFFF',
             { weight: 800, spacing: 1.4 });
      A.text(c, 'pull the lever now and the car leaves him in it', x + w / 2, y + 386, 13.5, '#FFB3A8', { weight: 700 });
    } else {
      A.text(c, 'ELI IS SPLINTED, SEATED BY THE RAIL, READY TO MOVE', x + w / 2, y + 370, 15, '#8FFFC4',
             { weight: 800, spacing: 1.6 });
    }
    const pull = dest => () => {
      const r = L.pullLever(s, dest);
      if (r.ok) { G.leverPulled = dest; AU.fx.lever(); beginEnding(); }
    };
    button(x + 36, y + 416, 248, 84, 'LOBBY 01', 'lever-lobby', pull('lobby'),
           { kind: 'brass', size: 24, serif: true, disabled: !ready });
    A.text(c, s.cables === 1 ? 'on one cable' : 'marble · lamplight · kettle', x + 160, y + 484, 12.5,
           ready ? '#4A340E' : '#9FB4BC', { weight: 800 });
    button(x + 300, y + 416, 248, 84, 'ROOF 13', 'lever-roof', pull('roof'),
           { kind: 'red', size: 24, serif: true, disabled: !ready || !s.items.master });
    A.text(c, s.items.master ? 'master passcard accepted' : 'needs the master passcard',
           x + 424, y + 484, 12.5, s.items.master ? '#FFB3A8' : '#9FB4BC', { weight: 800 });
    if (!ready) A.text(c, 'BOTH KEYS FIRST', x + w / 2, y + 526, 13, '#C9D8D2', { weight: 800, spacing: 2.4 });
  }

  function overlayClues() {
    const s = G.s;
    dimRoom(.4);
    const w = 760, h = 520, x = W / 2 - w / 2, y = 124;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 30, w, s.shift.label + ' · ' + s.shift.name, 'WHAT THE CAR HAS TOLD YOU');
    closeX(x + w - 30, y + 30);
    A.text(c, 'LOCK 1 · THE DIAL PLATE', x + 40, y + 104, 13.5, '#F2D58A', { weight: 800, spacing: 2.4, align: 'left' });
    const dialCards = [
      [(px, py) => A.crown(c, px, py, 38, P.brass), 'CROWN ◄', 'crest over the gate', s.shift.dial[0], s.seen.crown],
      [(px, py) => A.bellIcon(c, px, py, 40), 'BELL ►', 'plate under the bell', s.shift.dial[1], s.seen.bell],
      [(px, py) => A.anchor(c, px, py, 48, P.brass), 'ANCHOR ◄', 'woven in the carpet', s.shift.dial[2], s.seen.anchor],
    ];
    dialCards.forEach((cd, i) => clueCard(x + 40 + i * 150, y + 122, 138, 122, cd[0], cd[1], cd[2], cd[3], cd[4]));
    A.text(c, s.locks[0] ? '✓ BREAKER KEY' : 'a wrong test\nsnaps a cable', x + 616, y + 178, 16,
           s.locks[0] ? '#8FFFC4' : '#FFB3A8', { weight: 800, spacing: 1.2 });
    A.text(c, 'LOCK 2 · FOUR COLOURS', x + 40, y + 286, 13.5, '#F2D58A', { weight: 800, spacing: 2.4, align: 'left' });
    const dot = col => (px, py) => {
      c.beginPath(); c.arc(px, py, 15, 0, 7);
      c.fillStyle = A.rg(c, px - 5, py - 5, 0, 20, [[0, '#FFFFFF'], [.35, col], [1, '#0C1E22']]);
      c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.stroke();
    };
    const keyCards = [
      [dot('#2E7FD6'), 'BLUE', 'service plate', s.shift.keypad[0], s.seen.blue || s.fuseRevealed === 0, '#5FB4FF'],
      [dot('#E0444F'), 'RED', 'the lit floor', s.shift.keypad[1], s.seen.floor || s.fuseRevealed === 1, '#FF8A7E'],
      [dot('#F2C33D'), 'YELLOW', 'card in the case', s.shift.keypad[2], s.seen.card || s.fuseRevealed === 2, '#FFD34D'],
      [dot('#9B6BFF'), 'UV', 'violet, in the mirror', s.shift.keypad[3], s.seen.mirror || s.fuseRevealed === 3, '#B98CFF'],
    ];
    keyCards.forEach((cd, i) => clueCard(x + 40 + i * 150, y + 304, 138, 122, cd[0], cd[1], cd[2], cd[3], cd[4], cd[5]));
    A.text(c, s.locks[1] ? '✓ GATE CARD' : 'wrench the case\ntorch the mirror', x + 688, y + 360, 14,
           s.locks[1] ? '#8FFFC4' : '#C9D8D2', { weight: 800 });
    A.text(c, 'EVERY NUMBER IS PAINTED SOMEWHERE IN THIS CAR. NOTHING NEEDS GUESSING.',
           x + w / 2, y + h - 34, 14, '#F6DE9C', { weight: 800, spacing: 1.6 });
  }

  function endingsRow(x, y, w, highlight) {
    const keys = ['plunge', 'lobby', 'miracle', 'roof'];
    const cw = (w - 30) / 4;
    keys.forEach((k, i) => {
      const px = x + i * (cw + 10), got = !!save.endings[k];
      A.rr(c, px, y, cw, 86, 11);
      c.fillStyle = highlight === k ? 'rgba(38,82,90,.95)' : got ? 'rgba(30,67,75,.8)' : 'rgba(255,255,255,.045)';
      c.fill();
      c.strokeStyle = highlight === k ? '#FFE9AE' : got ? 'rgba(212,168,83,.9)' : 'rgba(180,205,200,.25)';
      c.lineWidth = highlight === k ? 3 : 1.8; c.stroke();
      const cx = px + cw / 2;
      if (k === 'plunge') {
        c.strokeStyle = got ? '#FF8A7E' : '#5E727B'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx - 16, y + 12); c.quadraticCurveTo(cx - 6, y + 26, cx - 14, y + 34); c.stroke();
        c.beginPath(); c.moveTo(cx + 16, y + 12); c.quadraticCurveTo(cx + 6, y + 26, cx + 14, y + 34); c.stroke();
        A.text(c, '▼', cx, y + 34, 22, got ? '#FF8A7E' : '#5E727B', { weight: 800 });
      } else if (k === 'lobby') A.crown(c, cx, y + 26, 38, got ? P.brass : '#5E727B');
      else if (k === 'miracle') {
        c.strokeStyle = got ? '#FFD34D' : '#5E727B'; c.lineWidth = 4.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx, y + 8); c.lineTo(cx, y + 34); c.stroke();
        A.rr(c, cx - 20, y + 34, 40, 14, 4);
        c.fillStyle = got ? '#2B565E' : '#22303A'; c.fill();
        c.strokeStyle = got ? P.brass : '#5E727B'; c.lineWidth = 2; c.stroke();
      } else {
        c.beginPath(); c.arc(cx + 12, y + 18, 11, 0, 7);
        c.fillStyle = got ? '#EDF2FA' : '#5E727B'; c.fill();
        A.text(c, '13', cx - 14, y + 34, 24, got ? '#F6DE9C' : '#5E727B', { font: A.SERIF, weight: 800 });
      }
      A.wrap(c, got || highlight === k ? L.ENDINGS[k].title : '???', cx, y + 62, cw - 12, 15, 12,
             got ? '#FFFFFF' : '#9FB4BC', { weight: 800, spacing: .6 });
      if (save.endings[k]) A.text(c, '×' + save.endings[k], px + cw - 16, y + 14, 12, '#F2D58A', { weight: 800 });
    });
  }

  function overlayShifts() {
    dimRoom(.55);
    const w = Math.min(1120, W - 60), h = 592, x = W / 2 - w / 2, y = 98;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 28, w, 'THE NIGHT ROSTER · EVERY PLATE REPAINTED', 'TWELVE SHIFTS + THE DAILY CAR');
    closeX(x + w - 30, y + 30);
    const cols = 4, cw = (w - 72 - 36) / cols, ch = 104;
    for (let i = 1; i <= 12; i++) {
      const sh = L.makeShift(i);
      const px = x + 36 + ((i - 1) % cols) * (cw + 12);
      const py = y + 92 + (((i - 1) / cols) | 0) * (ch + 12);
      const hov = hovering(px, py, cw, ch), best = save.shifts[String(i)];
      const cur = G.s.shift.id === i;
      A.rr(c, px, py + (hov ? -3 : 0), cw, ch, 12);
      c.fillStyle = A.lg(c, px, py, px, py + ch, cur ? [[0, '#26525A'], [1, '#122E35']] : [[0, '#17383E'], [1, '#0C1E22']]);
      c.fill();
      c.strokeStyle = hov ? '#FFE9AE' : best ? '#5FE0A0' : 'rgba(212,168,83,.6)';
      c.lineWidth = hov ? 3 : 1.8; c.stroke();
      const yy = py + (hov ? -3 : 0);
      A.text(c, String(i).padStart(2, '0'), px + 30, yy + 32, 34, best ? '#8FFFC4' : '#F6DE9C',
             { font: A.SERIF, weight: 800 });
      A.text(c, sh.name, px + 62, yy + 24, 14.5, '#FFFFFF', { weight: 800, spacing: .8, align: 'left' });
      A.text(c, 'brake ' + fmt(sh.time) + ' · grille ' + sh.rescue + 's · floor ' + sh.litFloor + '½',
             px + 62, yy + 45, 12, '#C9D8D2', { weight: 700, align: 'left' });
      A.wrap(c, sh.note, px + 16, yy + 70, cw - 32, 16, 12, '#DCE9E4', { weight: 600, align: 'left' });
      if (best) A.text(c, '✓ ' + best, px + cw - 14, yy + 18, 13, '#8FFFC4', { weight: 800, align: 'right' });
      addBtn(px, py, cw, ch, 'shift-' + i, () => {
        startRun(i); G.screen = 'play'; AU.fx.clunk();
        say(ELI, sh.name + '. New plates everywhere, same old car. Read it like you’ve never seen it.');
      });
    }
    const dy = y + 92 + 3 * (ch + 12) + 4;
    const daily = L.makeShift('daily', new Date().toISOString().slice(0, 10));
    button(x + 36, dy, 430, 58, 'THE DAILY CAR · BRAKE ' + fmt(daily.time) + ' · FLOOR ' + daily.litFloor + '½',
           'shift-daily', () => {
             startRun('daily'); G.screen = 'play'; AU.fx.bell();
             say(DESK, 'Today’s car, today’s plates. Tomorrow it forgets you completely.');
           }, { kind: 'brass', size: 16 });
    A.text(c, 'ENDINGS FOUND ' + Object.keys(save.endings).length + ' / 4', x + 500, dy + 12, 13,
           '#F2D58A', { weight: 800, spacing: 2.2, align: 'left' });
    endingsRow(x + 500, dy + 24, w - 536, null);
  }

  function overlayMenu() {
    dimRoom(.5);
    const w = 520, h = 540, x = W / 2 - w / 2, y = 116;
    A.panel(c, x, y, w, h);
    panelTitle(x, y + 32, w, 'CAR 13 · BETWEEN FLOORS', 'MENU');
    closeX(x + w - 30, y + 30);
    const rows = [
      ['READ', 'Every code is painted in the car. Click the crown, bell, carpet, plates, case and mirror.'],
      ['NEVER GUESS', 'Testing a wrong dial or keypad code snaps a cable. Three cables. Then the pit.'],
      ['CHOOSE', 'A fuse can burn a digit in. A phone box hides the master card. Both are paid for in cable.'],
      ['ELI', 'The mechanic is pinned. Freeing him costs brake seconds. Leaving him is also an ending.'],
      ['THE BRAKE', 'When the clock dies, the shoes let go. Stabilize, or be quick, or be a story.'],
    ];
    rows.forEach((r, i) => {
      const yy = y + 104 + i * 62;
      A.text(c, r[0], x + 44, yy, 15, '#F6DE9C', { weight: 800, spacing: 1.8, align: 'left' });
      A.wrap(c, r[1], x + 44, yy + 22, w - 88, 19, 14.5, '#FFFFFF', { weight: 600, align: 'left' });
    });
    button(x + 40, y + 428, 200, 54, 'BACK TO THE CAR', 'menu-back', () => { G.overlay = null; },
           { kind: 'brass', size: 15 });
    button(x + 256, y + 428, 110, 54, 'SHIFTS', 'menu-shifts', () => { G.overlay = 'shifts'; }, { size: 15 });
    button(x + 380, y + 428, 100, 54, 'RESTART', 'menu-restart', () => {
      startRun(G.s.shift.id); G.screen = 'play'; AU.fx.clunk();
    }, { kind: 'ghost', size: 14 });
    A.text(c, 'ESC closes · digits type codes · M mutes', x + w / 2, y + 512, 12.5, '#C9D8D2', { weight: 700 });
  }

  // ---- title, over the living car ---------------------------------------------
  function drawTitle() {
    const cx = W / 2;
    /* Compact plaque over the ceiling only: the crown crest, the bell, the
       floor gauge and all three lock labels stay in plain sight below it.
       The law and the scale sit in the side ceilings, never over the gate. */
    const pw = 438, px = cx - pw / 2, py = 86;
    A.rr(c, px, py, pw, 76, 16);
    c.fillStyle = A.lg(c, 0, py, 0, py + 76, [[0, 'rgba(10,28,33,.94)'], [1, 'rgba(6,16,19,.94)']]);
    c.fill();
    c.strokeStyle = 'rgba(212,168,83,.95)'; c.lineWidth = 2.4; c.stroke();
    A.rr(c, px + 5, py + 5, pw - 10, 66, 12);
    c.strokeStyle = 'rgba(212,168,83,.35)'; c.lineWidth = 1.2; c.stroke();
    [-92, 0, 92].forEach((dx, i) => {
      c.strokeStyle = i === 2 ? '#FF6A5E' : '#C7D6DC'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx + dx, py - 6);
      if (i === 2) c.quadraticCurveTo(cx + dx + 8, py + 4, cx + dx + 2, py + 12);
      else c.lineTo(cx + dx, py + 13);
      c.stroke();
    });
    c.save();
    c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 9; c.shadowOffsetY = 3;
    const grad = A.lg(c, 0, py + 10, 0, py + 62,
      [[0, '#FFF3D2'], [.38, '#F2D58A'], [.62, '#D4A853'], [.82, '#A87E34'], [1, '#F6DE9C']]);
    c.font = '800 48px ' + A.SERIF;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    try { c.letterSpacing = '5px'; } catch (e) { /* fine */ }
    c.lineWidth = 6; c.strokeStyle = 'rgba(40,26,4,.95)'; c.lineJoin = 'round';
    c.strokeText('CAR 13', cx, py + 30);
    c.fillStyle = grad;
    c.fillText('CAR 13', cx, py + 30);
    c.restore();
    A.text(c, 'Three locks. Three cables. One elevator slipping fast.', cx, py + 63, 14,
           '#FFFFFF', { weight: 700, spacing: .3, shadow: 5 });
    // the law, left ceiling — clear of the intercom below it
    const bw = 382;
    A.rr(c, 18, 98, bw, 44, 9);
    c.fillStyle = A.lg(c, 0, 98, 0, 142, [[0, '#C93A46'], [.55, '#8E1D29'], [1, '#64121D']]);
    c.fill(); c.strokeStyle = '#F2D58A'; c.lineWidth = 2.4; c.stroke();
    A.text(c, 'WRONG CODE SNAPS A CABLE', 18 + bw / 2, 121, 19, '#FFFFFF',
           { weight: 800, spacing: 1.2, shadow: 6 });
    // the scale, right ceiling
    A.rr(c, W - 400, 98, 382, 44, 9);
    c.fillStyle = 'rgba(6,16,19,.95)'; c.fill();
    c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 1.8; c.stroke();
    A.text(c, '12 SHIFTS + DAILY  ·  4 ENDINGS', W - 209, 121, 16.5,
           '#FFFFFF', { weight: 800, spacing: 1.2 });
    const pulse = .5 + Math.sin(G.t * 3.4) * .5;
    c.save();
    c.shadowColor = 'rgba(255,220,150,' + (.45 + pulse * .45) + ')';
    c.shadowBlur = 16 + pulse * 16;
    // compact, and clear of the carpet: the anchor medallion ends at 642,
    // so the button sits on the carpet tail below it, never over the clue
    button(cx - 126, 658, 252, 38, 'ENTER CAR', 'enter', () => {
      startRun(1); G.screen = 'play'; AU.fx.clunk(); AU.fx.bell();
      G.shake = 8; burst(640, 116, 30, .7, { dir: Math.PI / 2, spread: .8, jitter: 80 });
    }, { kind: 'brass', size: 21, serif: true, spacing: 4 });
    c.restore();
    if (save.last) {
      A.pill(c, 16, 150, 330, 34, 'rgba(6,16,19,.93)', 'rgba(212,168,83,.8)');
      A.text(c, 'LAST CAR · ' + L.ENDINGS[save.last.ending].title + ' · ELI ' +
             (save.last.eli === 'free' ? 'OUT' : save.last.eli === 'left' ? 'LEFT' : 'PINNED'),
             181, 168, 13.5, '#F6DE9C', { weight: 800, spacing: 1.2 });
    }
  }

  // ---- ending ------------------------------------------------------------------
  function drawEnding() {
    const s = G.s, e = L.ENDINGS[s.ending], sc = L.score(s);
    const win = s.ending !== 'plunge';
    const w = 512, h = 592, x = W - w - 30, y = 98;
    A.panel(c, x, y, w, h, { edge: win ? 'rgba(212,168,83,.95)' : '#FF8A7E' });
    A.text(c, win ? 'ESCAPED · ' + s.shift.label : 'THE PIT · ' + s.shift.label, x + w / 2, y + 34, 13.5,
           win ? '#8FFFC4' : '#FFB3A8', { weight: 800, spacing: 4 });
    A.wrap(c, e.title, x + w / 2, y + 76, w - 50, 42, 40, '#FFFFFF',
           { font: A.SERIF, weight: 800, spacing: 1.4, shadow: 9 });
    A.wrap(c, e.sub, x + w / 2, y + 122, w - 80, 20, 15, '#DCE9E4', { weight: 600 });
    // grade medallion
    const gx = x + 84, gy = y + 196;
    c.beginPath(); c.arc(gx, gy, 52, 0, 7);
    c.fillStyle = A.rg(c, gx - 14, gy - 16, 0, 68, win
      ? [[0, '#FFE9AE'], [.55, '#D4A853'], [1, '#6B4E1B']]
      : [[0, '#5E727B'], [1, '#22303A']]);
    c.fill(); c.strokeStyle = win ? '#3A2A08' : '#10181D'; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.arc(gx, gy, 42, 0, 7);
    c.strokeStyle = 'rgba(58,40,10,.6)'; c.lineWidth = 1.6; c.stroke();
    A.text(c, sc.grade, gx, gy + 3, 58, win ? '#2E2004' : '#C9D8D2', { font: A.SERIF, weight: 800 });
    A.text(c, 'GRADE', gx, gy + 68, 11.5, '#C9D8D2', { weight: 800, spacing: 3 });
    A.text(c, sc.points.toLocaleString('en-US'), x + 162, y + 186, 46, '#FFFFFF',
           { font: A.SERIF, weight: 800, align: 'left', shadow: 7 });
    A.text(c, 'POINTS · ' + s.shift.name, x + 164, y + 220, 12.5, '#F2D58A',
           { weight: 800, spacing: 1.8, align: 'left' });
    A.pill(c, x + 162, y + 236, 300, 34, s.eli === 'free' ? '#0A2E22' : '#64121D',
           s.eli === 'free' ? '#5FE0A0' : '#FF8A7E');
    A.text(c, s.eli === 'free' ? '✓ ELI VANCE — OUT WITH YOU'
             : win ? 'ELI VANCE — LEFT IN THE CAR' : 'ELI VANCE — STILL PINNED',
           x + 312, y + 254, 15, s.eli === 'free' ? '#8FFFC4' : '#FFB3A8', { weight: 800, spacing: 1.2 });
    // the report the night desk files
    const rows = [
      ['CABLES REMAINING', s.cables + ' / 3', s.cables <= 1 ? '#FFB3A8' : '#FFFFFF'],
      ['BRAKE LEFT', fmt(s.timeLeft), '#FFFFFF'],
      ['LOCKS OPENED', s.locks.filter(Boolean).length + ' / 3', '#FFFFFF'],
      ['WRONG CODES', String(s.wrongCodes), s.wrongCodes ? '#FFB3A8' : '#8FFFC4'],
      ['CAR TILT', (L.TILT[s.cables] > 0 ? '+' : '') + L.TILT[s.cables].toFixed(1) + '°', '#FFFFFF'],
      ['CHOICES', s.decisions.length ? s.decisions.map(d => ({
        overload: 'FUSE', trace: 'TRACE', pry: 'PHONE', stabilize: 'BRAKE' }[d])).join(' · ') : 'NONE', '#F6DE9C'],
    ];
    rows.forEach((r, i) => {
      const col = i % 2, row = (i / 2) | 0;
      const px = x + 34 + col * 232, py = y + 292 + row * 52;
      A.rr(c, px, py, 216, 44, 9);
      c.fillStyle = 'rgba(255,255,255,.055)'; c.fill();
      c.strokeStyle = 'rgba(180,205,200,.22)'; c.lineWidth = 1.2; c.stroke();
      A.text(c, r[0], px + 14, py + 14, 10.5, '#C9D8D2', { weight: 800, spacing: 1.6, align: 'left' });
      A.text(c, r[1], px + 14, py + 33, 19, r[2], { weight: 800, spacing: .8, align: 'left' });
    });
    if (s.snaps.length) {
      A.text(c, 'WHAT THE CABLES PAID FOR', x + 34, y + 462, 11.5, '#FFB3A8',
             { weight: 800, spacing: 2.2, align: 'left' });
      A.text(c, s.snaps.join('   ·   '), x + 34, y + 482, 13.5, '#FFFFFF', { weight: 700, align: 'left' });
    } else {
      A.text(c, 'NOT ONE CABLE SPENT. ELI IS TELLING THE DESK ALREADY.', x + 34, y + 472, 13.5,
             '#8FFFC4', { weight: 800, spacing: 1, align: 'left' });
    }
    endingsRow(x + 34, y + 498, w - 68, s.ending);
    // actions live under the panel, in the room
    const by = 648;
    button(36, by, 220, 56, win ? 'NEXT SHIFT' : 'RIDE AGAIN', 'end-again', () => {
      const id = win && typeof s.shift.id === 'number' ? Math.min(12, s.shift.id + 1) : s.shift.id;
      startRun(id); G.screen = 'play'; AU.fx.clunk();
    }, { kind: 'brass', size: 18, serif: true, spacing: 2 });
    button(270, by, 150, 56, 'SHIFTS', 'end-shifts', () => { G.overlay = 'shifts'; }, { size: 16 });
    button(434, by, 130, 56, 'MENU', 'end-menu', () => {
      startRun(1, true); G.screen = 'title'; G.started = false;
    }, { kind: 'ghost', size: 16 });
    if (save.prev) {
      A.pill(c, 30, 606, 540, 34, 'rgba(6,16,19,.94)', 'rgba(255,138,126,.8)');
      A.text(c, 'PREVIOUS CAR · ' + L.ENDINGS[save.prev.ending].title + ' · ' +
             (save.prev.cause || save.prev.shift) + ' · ' + save.prev.cables + '/3 CABLES',
             300, 624, 12.5, '#FFB3A8', { weight: 800, spacing: 1.1 });
    }
    // headline in the room, for the screenshot and the player both
    if (win) {
      c.save();
      c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
      A.text(c, 'ESCAPED', 330, 150, 64, '#FFFFFF', { font: A.SERIF, weight: 800, spacing: 5, stroke: 8 });
      c.restore();
      A.pill(c, 216, 186, 228, 36, 'rgba(6,16,19,.94)', '#F2D58A');
      A.text(c, 'THE GATE IS OPEN', 330, 205, 16, '#F6DE9C', { weight: 800, spacing: 2.4 });
    } else {
      c.save();
      c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
      A.text(c, 'THE PLUNGE', 330, 150, 58, '#FF8A7E', { font: A.SERIF, weight: 800, spacing: 4, stroke: 8 });
      c.restore();
    }
  }

  // ---- frame -------------------------------------------------------------------
  function update(dt) {
    const s = G.s;
    G.t += dt;
    // brake clock: runs in the room and in the locks, rests in menus
    if (G.screen === 'play' && !s.ending && G.overlay !== 'menu' && G.overlay !== 'shifts') {
      s.timeLeft -= dt; s.elapsed += dt;
      if (s.timeLeft <= 60 && s.timeLeft + dt > 60) {
        AU.fx.alarm();
        say(DESK, 'Sixty seconds of brake, Car 13. I am standing in the lobby looking up.');
      }
      if (s.timeLeft <= 0) { L.expire(s); beginEnding(); }
    }
    // tilt springs to whatever the cables allow, and complains on the way
    const target = G.screen === 'title' ? Math.sin(G.t * .7) * .55 : L.TILT[s.cables];
    G.tiltVel += (target - G.tilt) * dt * 7.5;
    G.tiltVel *= Math.pow(.12, dt);
    G.tilt += G.tiltVel * dt * 3.2;
    if (G.keyRejectUntil && Date.now() >= G.keyRejectUntil) {
      G.keyRejectUntil = 0; G.keyEntry = [];
      if (G.overlay === 'keypad') G.overlay = null;
    }
    G.shake = Math.max(0, G.shake - dt * 46);
    G.flash = Math.max(0, G.flash - dt * 2.4);
    G.sparks.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 760 * dt;
      p.vx *= Math.pow(.4, dt); p.life -= dt * 1.15;
    });
    G.sparks = G.sparks.filter(p => p.life > 0);
    if (G.screen === 'title' && Math.random() < dt * .5)
      burst(640 + (Math.random() - .5) * 160, 114, 9, .55, { dir: Math.PI / 2, spread: .7 });
    if (G.screen === 'opening') {
      G.gateOpen = Math.min(1, G.gateOpen + dt * .72);
      if (G.t >= G.endAt) { G.screen = 'ending'; AU.fx.chord(); }
    }
    if (G.screen === 'ending' && s.ending !== 'plunge') G.gateOpen = Math.min(1, G.gateOpen + dt * .72);
  }

  /* The car is thousands of painted paths and almost none of them move:
     it is cached offscreen and repainted only when the run state changes
     (a lock, a cable, the gate). Tilt, sparks, pulses and HUD stay live. */
  let cabinCache = null, cabinKey = '', shaftCache = null, shaftKey = '';
  function drawCabinCached(s) {
    const key = JSON.stringify([s.shift.id, s.shift.dial, s.shift.keypad, s.cables, s.locks,
      s.items, s.consumed, s.suitcaseOpen, s.uvOnMirror, s.fuseRevealed, s.eli, s.keysIn,
      Math.round(G.gateOpen * 25), s.ending, G.dial[G.dialStop], G.keyEntry, G.leverPulled]);
    if (key !== cabinKey) {
      cabinKey = key;
      cabinCache = cabinCache || document.createElement('canvas');
      cabinCache.width = 2880; cabinCache.height = 1600;
      const g = cabinCache.getContext('2d');
      g.setTransform(2, 0, 0, 2, 140, 0);
      A.cabin(g, s, {
        t: 3.7, gateOpen: G.gateOpen,
        dest: s.ending === 'roof' ? 'roof' : (G.gateOpen > 0 ? 'lobby' : null),
        dialValue: G.dial[G.dialStop], keyEntry: G.keyEntry,
        leverPulled: G.leverPulled,
        mood: s.ending && s.ending !== 'plunge' && s.eli === 'free' ? 'out' : null,
      });
    }
    c.drawImage(cabinCache, -70, 0, 1440, 800);
  }
  function drawShaftCached() {
    const key = W + 'x' + H;
    if (key !== shaftKey) {
      shaftKey = key;
      shaftCache = shaftCache || document.createElement('canvas');
      shaftCache.width = W * 2; shaftCache.height = H * 2;
      const g = shaftCache.getContext('2d');
      g.setTransform(2, 0, 0, 2, 0, 0);
      A.shaftBackdrop(g, W, H, 3.7);
    }
    c.drawImage(shaftCache, 0, 0, W, H);
  }

  function draw() {
    buttons = [];
    const s = G.s;
    drawShaftCached();
    c.save();
    if (G.shake > .2) {
      c.translate((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake * .8);
    }
    c.translate(640 + OX, 400);
    c.rotate(G.tilt * Math.PI / 180);
    c.translate(-640, -400);
    drawCabinCached(s);
    // live dust over the cached room, so the air still moves
    c.fillStyle = 'rgba(255,232,196,.55)';
    for (let i = 0; i < 26; i++) {
      const px = 140 + A.jit(i, 11) * 1000 + Math.sin(G.t * .5 + i) * 12;
      const py = 110 + ((A.jit(i, 12) * 560 + G.t * (7 + A.jit(i, 13) * 12)) % 560);
      c.globalAlpha = .1 + A.jit(i, 14) * .35;
      c.beginPath(); c.arc(px, py, .9 + A.jit(i, 15) * 1.6, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (s.cables <= 1 && !s.ending) {
      const p = .5 + Math.sin(G.t * 5.2) * .5;
      c.fillStyle = 'rgba(200,30,26,' + (.03 + p * .07) + ')';
      c.fillRect(-60, 20, 1400, 760);
    }
    A.drawSparks(c, G.sparks);
    drawHotspots();
    c.restore();
    if (G.flash > 0) {
      c.fillStyle = 'rgba(255,64,52,' + G.flash * .22 + ')';
      c.fillRect(0, 0, W, H);
    }
    if (G.toast && G.t < G.toast.until) {
      const a = Math.min(1, (G.toast.until - G.t) / .4);
      c.save(); c.globalAlpha = a;
      A.pill(c, W / 2 - 130, 96, 260, 44, '#0A2E22', '#5FE0A0');
      A.text(c, G.toast.text, W / 2, 119, 20, '#8FFFC4', { weight: 800, spacing: 2 });
      c.restore();
    }
    if (s.ending === 'plunge' && G.screen === 'ending') {
      c.fillStyle = A.lg(c, 0, 0, 0, H, [[0, 'rgba(2,5,8,.25)'], [1, 'rgba(2,5,8,.72)']]);
      c.fillRect(0, 86, W, 610);
      // speed lines past the shaft
      c.strokeStyle = 'rgba(190,225,235,.35)'; c.lineWidth = 2.4; c.lineCap = 'round';
      for (let i = 0; i < 34; i++) {
        const px = A.jit(i, 3) * W, py = 90 + ((A.jit(i, 5) * 620 + G.t * 900) % 620);
        c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + 46 + A.jit(i, 7) * 70); c.stroke();
      }
    }
    drawHUD();
    if (G.screen === 'play' && !G.overlay) drawBanner();
    if (G.screen === 'title') drawTitle();
    if (G.screen === 'ending') drawEnding();
    drawBottom();
    if (G.overlay === 'dial') overlayDial();
    else if (G.overlay === 'keypad') overlayKeypad();
    else if (G.overlay === 'decision1') overlayDecision1();
    else if (G.overlay === 'decision2') overlayDecision2();
    else if (G.overlay === 'eli') overlayEli();
    else if (G.overlay === 'gate') overlayGate();
    else if (G.overlay === 'clues') overlayClues();
    else if (G.overlay === 'shifts') overlayShifts();
    else if (G.overlay === 'menu') overlayMenu();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (!G.frozen) update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  // ---- staging: real states, reached through the real rules -------------------
  function playThrough(steps) {
    startRun(1, true);
    G.screen = 'play';
    const s = G.s;
    steps(s);
    G.tilt = L.TILT[s.cables];
    return s;
  }
  function stage(n) {
    G.frozen = true; G.t = 3.7;
    if (n === 1) {
      startRun(1, true); G.screen = 'title'; G.started = false;
      G.tilt = .5;
      burst(640, 114, 38, .7, { dir: Math.PI / 2, spread: .85, jitter: 140 });
      ageSparks(.2, .75);
      say(ELI, 'Easy. Easy. Nobody touch a code they don’t know — this car takes it out of the cables.');
    } else if (n === 2) {
      const s = playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        s.seen.crown = s.seen.bell = s.seen.anchor = true;
        s.seen.blue = s.seen.floor = true;
        s.timeLeft = 213;
      });
      G.dial = s.shift.dial.slice(); G.dialStop = 2;
      G.overlay = 'dial';
      say(ELI, 'Crown, bell, anchor — you read all three. Left, right, left. Now test it like you mean it.');
    } else if (n === 3) {
      const s = playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        Object.keys(s.seen).forEach(k => s.seen[k] = true);
        L.testDial(s, [4, 8, 7]);                    // one guess, one cable
        L.testDial(s, s.shift.dial.slice());
        s.seen.mirror = false;
        L.decision1(s, 'overload');                  // burns the hidden UV digit
        s.suitcaseOpen = true; s.uvOnMirror = true;
        L.enterKeypad(s, s.shift.keypad.slice());
        s.timeLeft = 96;
      });
      G.overlay = 'decision2';
      // still raining through the ceiling hatch and its side seams —
      // nothing arcs on the phone box itself until somebody pries it
      burst(640, 110, 100, 1.25, { dir: Math.PI / 2, spread: 1.35, jitter: 200 });
      burst(205, 104, 20, .9, { dir: Math.PI / 2, spread: 1.1, jitter: 60 });
      burst(1075, 104, 20, .9, { dir: Math.PI / 2, spread: 1.1, jitter: 60 });
      ageSparks(.05, .6);
      say(ELI, 'Gate card’s in your hand. Choose like the brake is counting — because it is.');
    } else if (n === 4) {
      // a real previous car, lost through the real rules
      const prev = L.newRun(L.makeShift(1));
      prev.items.wrench = true;
      L.testDial(prev, [1, 2, 3]); L.testDial(prev, [4, 8, 7]); L.testDial(prev, [9, 9, 9]);
      save.endings = {}; save.last = null; save.prev = null;
      recordEnding(prev);
      const s = playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        Object.keys(s.seen).forEach(k => s.seen[k] = true);
        L.testDial(s, [4, 8, 7]);
        L.testDial(s, s.shift.dial.slice());
        s.seen.mirror = false;
        L.decision1(s, 'overload');
        s.suitcaseOpen = true; s.uvOnMirror = true;
        L.enterKeypad(s, s.shift.keypad.slice());
        s.timeLeft = 132;
        L.decision2(s, 'stabilize');
        L.rescueEli(s);
        L.insertKey(s, 'left'); L.insertKey(s, 'right');
        s.timeLeft = 78;
        L.pullLever(s, 'lobby');
      });
      G.leverPulled = 'lobby';
      G.gateOpen = 1;
      recordEnding(s);
      G.screen = 'ending';
      say(DESK, 'I see the gate. I see you. And Eli — thank God, Eli too. One cable. I am writing that down.');
    } else if (n === 5) {
      playThrough(s => { s.items.wrench = true; s.items.uv = true; s.timeLeft = 198; });
      G.overlay = 'shifts';
    } else if (n === 7) {
      const s = playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        Object.keys(s.seen).forEach(k => s.seen[k] = true);
        L.testDial(s, [4, 8, 7]);
        L.testDial(s, s.shift.dial.slice());
        s.seen.mirror = false;
        L.decision1(s, 'overload');
        s.suitcaseOpen = true; s.uvOnMirror = true;
        L.enterKeypad(s, s.shift.keypad.slice());
        s.timeLeft = 150;
        L.decision2(s, 'stabilize');
        L.rescueEli(s);
        L.insertKey(s, 'left'); L.insertKey(s, 'right');
        s.timeLeft = 104;
      });
      G.overlay = 'gate';
      say(ELI, 'Both keys in, splint and all. Lobby on one cable — or nothing. Pull it.');
    } else if (n === 6) {
      const s = playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        Object.keys(s.seen).forEach(k => s.seen[k] = true);
        L.testDial(s, s.shift.dial.slice());
        L.decision1(s, 'trace');
        s.suitcaseOpen = true; s.uvOnMirror = true;
        s.timeLeft = 164;
      });
      G.keyEntry = [s.shift.keypad[0], s.shift.keypad[1]];
      G.overlay = 'keypad';
      say(ELI, 'Blue, red, yellow, violet UV. You read every one of them off my car.');
    } else if (n === 8) {
      // the mirror moment, through the real hotspot: UV digit lit, Eli's
      // marker-pen line in the dialogue bar, next-step marker on the keypad
      playThrough(s => {
        s.items.wrench = true; s.items.uv = true;
        s.seen.crown = s.seen.bell = s.seen.anchor = true;
        s.seen.blue = s.seen.floor = true;
        L.testDial(s, s.shift.dial.slice());
        L.decision1(s, 'trace');
        s.suitcaseOpen = true; s.seen.card = true;
        s.timeLeft = 188;
      });
      G.t = 4.2;
      hotspotAction('mirror');
    }
  }

  const q = new URLSearchParams(location.search);
  if (q.get('shot')) stage(+q.get('shot'));
  if (q.get('shift')) { startRun(+q.get('shift') || 1, true); G.screen = 'play'; }

  window.CAR13 = { G, L, startRun, stage, buttons: () => buttons, hotspotAction,
                   testLatch, submitKeypad, save: () => save };
  requestAnimationFrame(frame);
})();

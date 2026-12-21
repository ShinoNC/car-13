'use strict';
/* CAR 13 — the cabin, painted in code. One-point perspective, five depth
   layers (shaft dark → brick shaft → scissor gate → teal-and-mahogany car
   → Eli and the suitcase in the foreground), a fixed warm light from the
   ceiling dome, and every clue digit read straight out of the run state:
   repaint the shift and the crown, bell, carpet, dots and mirror change
   with it. Nothing here is a picture of the game; it is the game. */

const Car13Art = (() => {

  const P = {
    ink: '#08161A', teal0: '#0F2529', teal1: '#17383E', teal2: '#1F4A50', teal3: '#2B6066',
    brass: '#D4A853', brassHi: '#F2D58A', brassLo: '#8A6427', cream: '#F4E8CF',
    crimson: '#9E2430', crimsonHi: '#E0444F', uv: '#B98CFF', wood: '#5A3220',
    woodHi: '#7C4A2C', woodLo: '#331C10', paper: '#EFE3C4', white: '#FFFFFF',
    muted: '#C9D8D2', red: '#FF5A52', green: '#5FE0A0', blue: '#5FB4FF', yellow: '#FFD34D',
  };
  const SERIF = 'Cinzel, Georgia, serif';
  const SANS = '"Josefin Sans", "Segoe UI", Arial, sans-serif';

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // deterministic jitter so texture never shimmers between frames
  const jit = (i, s) => { const x = Math.sin(i * 127.1 + (s || 0) * 311.7) * 43758.5453; return x - Math.floor(x); };

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function poly(c, pts) {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
  }
  function lg(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }
  function rg(c, x, y, r0, r1, stops) {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }
  /* Bilinear plane: lets a wall be decorated in flat u/v and land in
     perspective. Corners are TL, TR, BR, BL. */
  function plane(tl, tr, br, bl) {
    return (u, v) => {
      const top = [lerp(tl[0], tr[0], u), lerp(tl[1], tr[1], u)];
      const bot = [lerp(bl[0], br[0], u), lerp(bl[1], br[1], u)];
      return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)];
    };
  }
  function quad(c, m, u0, v0, u1, v1) { poly(c, [m(u0, v0), m(u1, v0), m(u1, v1), m(u0, v1)]); }

  function text(c, str, x, y, size, color, o) {
    o = o || {};
    c.save();
    c.font = (o.weight || 700) + ' ' + size + 'px ' + (o.font || SANS);
    c.textAlign = o.align || 'center';
    c.textBaseline = o.baseline || 'middle';
    try { c.letterSpacing = (o.spacing || 0) + 'px'; } catch (e) { /* older canvas */ }
    if (o.shadow) { c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = o.shadow; c.shadowOffsetY = 2; }
    if (o.stroke) { c.lineWidth = o.stroke; c.strokeStyle = o.strokeColor || 'rgba(4,10,12,.9)'; c.lineJoin = 'round'; c.strokeText(str, x, y); }
    c.fillStyle = color;
    c.fillText(str, x, y);
    c.restore();
  }
  function wrap(c, str, x, y, maxW, lh, size, color, o) {
    o = o || {};
    c.save();
    c.font = (o.weight || 600) + ' ' + size + 'px ' + (o.font || SANS);
    const words = String(str).split(' ');
    const lines = []; let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    c.restore();
    lines.forEach((l, i) => text(c, l, x, y + i * lh, size, color, o));
    return lines.length;
  }

  function contactShadow(c, x, y, rx, ry, a) {
    c.save();
    c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rg(c, 0, 0, 0, rx, [[0, 'rgba(2,6,8,' + (a || .55) + ')'], [0.65, 'rgba(2,6,8,' + (a || .55) * .55 + ')'], [1, 'rgba(2,6,8,0)']]);
    c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill();
    c.restore();
  }

  /* Brushed brass with a hot band — used for every fitting in the car. */
  function brassGrad(c, x, y, w, h, vertical) {
    return vertical
      ? lg(c, x, y, x, y + h, [[0, '#F6DE9C'], [.22, '#D4A853'], [.5, '#A87E34'], [.72, '#E8C470'], [1, '#7A581F']])
      : lg(c, x, y, x + w, y, [[0, '#7A581F'], [.18, '#C99B44'], [.38, '#F6DE9C'], [.58, '#D4A853'], [.82, '#96702B'], [1, '#6B4E1B']]);
  }
  function brassPlate(c, x, y, w, h, r) {
    rr(c, x + 2, y + 3, w, h, r || 6); c.fillStyle = 'rgba(2,6,8,.5)'; c.fill();
    rr(c, x, y, w, h, r || 6); c.fillStyle = brassGrad(c, x, y, w, h, true); c.fill();
    c.strokeStyle = 'rgba(58,40,10,.9)'; c.lineWidth = 1.4; c.stroke();
    rr(c, x + 3, y + 3, w - 6, h - 6, (r || 6) - 2);
    c.strokeStyle = 'rgba(255,240,190,.55)'; c.lineWidth = 1; c.stroke();
    [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(p => {
      c.beginPath(); c.arc(p[0], p[1], 2.6, 0, 7);
      c.fillStyle = rg(c, p[0] - 1, p[1] - 1, 0, 3.4, [[0, '#FFF0BE'], [1, '#6B4E1B']]); c.fill();
    });
  }

  /* Mahogany: long grain, cathedral figure, a lacquer sheen. */
  function wood(c, x, y, w, h, seed, vertical) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = vertical
      ? lg(c, x, y, x + w, y, [[0, '#3A2011'], [.25, '#5E3520'], [.52, '#74452A'], [.78, '#4E2A17'], [1, '#2E180C']])
      : lg(c, x, y, x, y + h, [[0, '#6B3E24'], [.4, '#53301B'], [1, '#331C0F']]);
    c.fillRect(x, y, w, h);
    const n = Math.max(6, ((vertical ? w : h) / 7) | 0);
    for (let i = 0; i < n; i++) {
      const t = (i + jit(i, seed)) / n;
      c.strokeStyle = i % 3 ? 'rgba(28,13,5,.38)' : 'rgba(160,102,60,.30)';
      c.lineWidth = i % 4 === 0 ? 1.7 : 0.9;
      c.beginPath();
      for (let k = 0; k <= 12; k++) {
        const s = k / 12, wob = Math.sin(s * 7 + i * 2.3 + seed) * 3 + Math.sin(s * 23 + i) * 1.1;
        const px = vertical ? x + t * w + wob : x + s * w;
        const py = vertical ? y + s * h : y + t * h + wob;
        k ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
    }
    c.fillStyle = lg(c, x, y, x + w * .7, y + h, [[0, 'rgba(255,214,150,.13)'], [.5, 'rgba(255,214,150,0)'], [1, 'rgba(0,0,0,.18)']]);
    c.fillRect(x, y, w, h);
    c.restore();
  }

  /* Teal deco wallpaper: overlapping fan scallops, low contrast. */
  function wallpaper(c, x, y, w, h, base) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = base; c.fillRect(x, y, w, h);
    const r = 26;
    for (let row = 0; row < h / (r * .62) + 2; row++) {
      for (let col = -1; col < w / r + 2; col++) {
        const cx = x + col * r + (row % 2 ? r / 2 : 0), cy = y + row * r * .62;
        c.strokeStyle = 'rgba(212,168,83,.13)'; c.lineWidth = 1.1;
        c.beginPath(); c.arc(cx, cy, r * .52, Math.PI, 0); c.stroke();
        c.strokeStyle = 'rgba(120,200,196,.09)';
        c.beginPath(); c.arc(cx, cy, r * .34, Math.PI, 0); c.stroke();
        c.beginPath();
        for (let k = -2; k <= 2; k++) {
          c.moveTo(cx, cy);
          c.lineTo(cx + Math.sin(k * .42) * r * .5, cy - Math.cos(k * .42) * r * .5);
        }
        c.strokeStyle = 'rgba(212,168,83,.07)'; c.stroke();
      }
    }
    c.restore();
  }

  function decoCorner(c, x, y, s, flipX, flipY, color) {
    c.save(); c.translate(x, y); c.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    c.strokeStyle = color || 'rgba(212,168,83,.85)'; c.lineWidth = 2;
    [0, 7, 14].forEach((d, i) => {
      c.beginPath();
      c.moveTo(d, s - d * 1.6); c.lineTo(d, d + 10); c.lineTo(d + 10, d); c.lineTo(s - d * 1.6, d);
      c.globalAlpha = 1 - i * .28; c.stroke();
    });
    c.globalAlpha = 1;
    c.fillStyle = color || P.brass;
    poly(c, [[16, 16], [24, 24], [16, 32], [8, 24]]); c.fill();
    c.restore();
  }

  /* A UI panel that belongs in the car: dark teal lacquer, brass rule,
     deco corners. Text on it is measured against #0C1E22. */
  function panel(c, x, y, w, h, o) {
    o = o || {};
    rr(c, x + 6, y + 10, w, h, 14); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill();
    rr(c, x, y, w, h, 14);
    c.fillStyle = lg(c, x, y, x, y + h, [[0, o.top || '#143036'], [.12, '#0C1E22'], [1, '#08161A']]);
    c.fill();
    c.strokeStyle = o.edge || 'rgba(212,168,83,.9)'; c.lineWidth = 2; c.stroke();
    rr(c, x + 5, y + 5, w - 10, h - 10, 10);
    c.strokeStyle = 'rgba(212,168,83,.28)'; c.lineWidth = 1; c.stroke();
    if (o.corners !== false) {
      decoCorner(c, x + 9, y + 9, 34, false, false);
      decoCorner(c, x + w - 9, y + 9, 34, true, false);
      decoCorner(c, x + 9, y + h - 9, 34, false, true);
      decoCorner(c, x + w - 9, y + h - 9, 34, true, true);
    }
  }

  function pill(c, x, y, w, h, fill, edge) {
    rr(c, x, y, w, h, h / 2);
    c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke(); }
  }

  // ---- small emblems, drawn once and reused at any size -----------------
  function crown(c, x, y, s, color) {
    c.save(); c.translate(x, y); c.scale(s / 40, s / 40);
    c.fillStyle = color || P.brass;
    poly(c, [[-19, 12], [-19, -8], [-9, 1], [0, -15], [9, 1], [19, -8], [19, 12]]); c.fill();
    c.fillRect(-19, 14, 38, 5);
    [[-19, -12], [0, -19], [19, -12]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 3.6, 0, 7); c.fill(); });
    c.fillStyle = 'rgba(20,12,2,.75)';
    [[-10, 6], [0, 3], [10, 6]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 2.6, 0, 7); c.fill(); });
    c.restore();
  }
  function anchor(c, x, y, s, color, weight) {
    c.save(); c.translate(x, y); c.scale(s / 40, s / 40);
    c.strokeStyle = color || P.brass; c.lineWidth = 5.6 * (weight || 1); c.lineCap = 'round';
    c.beginPath(); c.arc(0, -15, 5.5, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 17); c.stroke();
    c.beginPath(); c.moveTo(-12, -4); c.lineTo(12, -4); c.stroke();
    c.beginPath(); c.arc(0, 2, 16, .25 * Math.PI, .75 * Math.PI); c.stroke();
    c.fillStyle = color || P.brass;
    poly(c, [[-19, 6], [-10, 8], [-15, 16]]); c.fill();
    poly(c, [[19, 6], [10, 8], [15, 16]]); c.fill();
    c.restore();
  }
  function bellIcon(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s / 44, s / 44);
    c.fillStyle = lg(c, -18, 0, 18, 0, [[0, '#7A581F'], [.3, '#F6DE9C'], [.55, '#D4A853'], [1, '#6B4E1B']]);
    c.beginPath();
    c.moveTo(-4, -20); c.quadraticCurveTo(0, -24, 4, -20);
    c.quadraticCurveTo(6, -10, 9, -2); c.quadraticCurveTo(15, 8, 19, 12);
    c.lineTo(-19, 12); c.quadraticCurveTo(-15, 8, -9, -2);
    c.quadraticCurveTo(-6, -10, -4, -20); c.fill();
    c.strokeStyle = 'rgba(58,40,10,.8)'; c.lineWidth = 1.4; c.stroke();
    c.beginPath(); c.ellipse(0, 13, 19, 4, 0, 0, 7); c.fillStyle = '#5C4214'; c.fill();
    c.beginPath(); c.arc(0, 17, 5, 0, 7);
    c.fillStyle = rg(c, -2, 15, 0, 7, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    c.strokeStyle = 'rgba(255,240,190,.75)'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, -12); c.quadraticCurveTo(-11, 0, -14, 8); c.stroke();
    c.restore();
  }

  // ---- inventory icons ---------------------------------------------------
  function iconWrench(c, x, y, s, angle) {
    c.save(); c.translate(x, y); c.rotate(angle == null ? -0.7 : angle); c.scale(s / 60, s / 60);
    const steel = lg(c, -8, 0, 8, 0, [[0, '#5B666C'], [.35, '#D7E2E6'], [.6, '#93A3AA'], [1, '#454F55']]);
    c.fillStyle = steel;
    // one even-odd path, so the jaw and ring are true holes over any ground
    c.beginPath();
    c.rect(-5, -5, 10, 26.5);
    c.moveTo(12, -17); c.arc(0, -17, 12, 0, 7);
    c.moveTo(8.5, 30); c.arc(0, 30, 8.5, 0, 7);
    c.moveTo(-1, -31); c.lineTo(16, -27); c.lineTo(7, -14); c.lineTo(-3, -16); c.closePath();
    c.moveTo(4.6, 30); c.arc(0, 30, 4.6, 0, 7);
    c.fill('evenodd');
    c.strokeStyle = 'rgba(20,28,32,.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-5, -4); c.lineTo(-5, 21); c.moveTo(5, -4); c.lineTo(5, 21); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-1.5, -3); c.lineTo(-1.5, 19); c.stroke();
    c.restore();
  }
  function iconUV(c, x, y, s, lit) {
    c.save(); c.translate(x, y); c.rotate(0.5); c.scale(s / 60, s / 60);
    if (lit) {
      c.fillStyle = rg(c, 0, -30, 0, 46, [[0, 'rgba(155,107,255,.65)'], [1, 'rgba(155,107,255,0)']]);
      c.beginPath(); c.arc(0, -30, 46, 0, 7); c.fill();
    }
    c.fillStyle = lg(c, -8, 0, 8, 0, [[0, '#222B30'], [.35, '#5A6A72'], [.6, '#39454C'], [1, '#161D21']]);
    rr(c, -7, -14, 14, 42, 4); c.fill();
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-7, -4 + i * 6, 14, 2); }
    poly(c, [[-11, -14], [11, -14], [8, -26], [-8, -26]]); c.fillStyle = '#2C383E'; c.fill();
    c.beginPath(); c.ellipse(0, -26, 9, 4, 0, 0, 7);
    c.fillStyle = lit ? rg(c, 0, -26, 0, 10, [[0, '#F3EAFF'], [.5, '#B98CFF'], [1, '#5B2EA6']]) : '#2A1B4A';
    c.fill();
    c.fillStyle = P.crimsonHi; rr(c, -3, -10, 6, 5, 2); c.fill();
    c.restore();
  }
  function iconKey(c, x, y, s) {
    c.save(); c.translate(x, y); c.rotate(0.65); c.scale(s / 62, s / 62);
    c.strokeStyle = brassGrad(c, -14, -30, 28, 62, true); c.lineWidth = 6;
    c.beginPath(); c.arc(0, -18, 11, 0, 7); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(0, -18, 5.5, 0, 7); c.stroke();
    c.fillStyle = brassGrad(c, -4, 0, 8, 40, false);
    c.fillRect(-3.4, -8, 6.8, 38);
    c.fillRect(3, 16, 10, 5); c.fillRect(3, 25, 13, 5);
    c.beginPath(); c.arc(0, -4, 6, 0, 7); c.fill();
    c.restore();
  }
  function iconCard(c, x, y, s, master) {
    c.save(); c.translate(x, y); c.rotate(-0.12); c.scale(s / 62, s / 62);
    rr(c, -24, -16 + 3, 48, 32, 4); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill();
    rr(c, -24, -16, 48, 32, 4);
    c.fillStyle = master
      ? lg(c, -24, -16, 24, 16, [[0, '#7A581F'], [.35, '#F6DE9C'], [.6, '#D4A853'], [1, '#8A6427']])
      : lg(c, -24, -16, 24, 16, [[0, '#1E5C64'], [.5, '#2E7E86'], [1, '#14424A']]);
    c.fill();
    c.strokeStyle = master ? '#5C4214' : 'rgba(150,230,220,.7)'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = master ? '#3A2A08' : '#0A2226'; c.fillRect(-24, -10, 48, 6);
    if (master) crown(c, -13, 6, 17, '#5C4214'); else anchor(c, -13, 5, 18, '#BDF0E6');
    text(c, master ? '13' : 'GATE', 10, 6, master ? 17 : 10, master ? '#3A2A08' : '#E6FFFA',
         { font: SERIF, weight: 800, spacing: 1 });
    c.restore();
  }

  // ---- the shaft ---------------------------------------------------------
  /* Behind everything: when the car tilts, this is what shows at the edges. */
  function shaftBackdrop(c, W, H, t) {
    c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#101A1E'], [.45, '#0A1216'], [1, '#04080A']]);
    c.fillRect(0, 0, W, H);
    // sooty brick, courses converging slightly toward the middle distance
    for (let row = 0; row < 34; row++) {
      const y = row * 26 - 8, off = row % 2 ? 34 : 0;
      for (let x = -70 + off; x < W + 70; x += 68) {
        const j = jit(row * 31 + x, 7);
        c.fillStyle = 'rgb(' + (34 + j * 16 | 0) + ',' + (30 + j * 10 | 0) + ',' + (30 + j * 8 | 0) + ')';
        c.fillRect(x + 2, y + 2, 64, 22);
        c.fillStyle = 'rgba(255,220,180,.05)'; c.fillRect(x + 2, y + 2, 64, 3);
      }
    }
    // guide rails and the counterweight track
    [0.06, 0.94].forEach(u => {
      const x = W * u;
      c.fillStyle = lg(c, x - 9, 0, x + 9, 0, [[0, '#141C20'], [.4, '#4A5A61'], [.55, '#7E939C'], [1, '#10171B']]);
      c.fillRect(x - 9, 0, 18, H);
      for (let y = 30; y < H; y += 92) {
        c.fillStyle = '#1C272C'; c.fillRect(x - 26, y, 52, 10);
        c.fillStyle = 'rgba(180,205,215,.35)';
        [[x - 18, y + 5], [x + 18, y + 5]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fill(); });
      }
    });
    // caged shaft lamps, far above and far below
    [[W * .13, 120], [W * .87, 210], [W * .1, H - 130], [W * .9, H - 70]].forEach((p, i) => {
      const fl = .8 + Math.sin(t * 7 + i * 2.4) * .08 + (i === 2 ? Math.sin(t * 23) * .12 : 0);
      c.fillStyle = rg(c, p[0], p[1], 0, 120, [[0, 'rgba(255,190,110,' + .34 * fl + ')'], [1, 'rgba(255,190,110,0)']]);
      c.beginPath(); c.arc(p[0], p[1], 120, 0, 7); c.fill();
      c.beginPath(); c.arc(p[0], p[1], 7, 0, 7); c.fillStyle = '#FFD9A0'; c.fill();
      c.strokeStyle = 'rgba(10,14,16,.9)'; c.lineWidth = 2;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(p[0] + k * 6, p[1] - 15); c.lineTo(p[0] + k * 6, p[1] + 15); c.stroke(); }
    });
    c.fillStyle = rg(c, W / 2, H / 2, H * .3, H * .95, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.62)']]);
    c.fillRect(0, 0, W, H);
  }

  /* The drop seen through the scissor gate: brick throat, rails running
     away, lit floor doors above, the counterweight, the pit below with
     one red lamp very far down. Broken cables dangle and curl. */
  function shaftThroat(c, s, x, y, w, h, t) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    const cx = x + w / 2, horizon = y + h * .42;
    c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#2A3E46'], [.35, '#18272E'], [.72, '#0B151A'], [1, '#030608']]);
    c.fillRect(x, y, w, h);
    // back wall of the shaft, small and far
    const bw = w * .34, bx = cx - bw / 2;
    c.fillStyle = '#33454E'; c.fillRect(bx, y, bw, h);
    for (let row = 0; row < 40; row++) {
      const yy = y + row * 12;
      c.fillStyle = row % 2 ? 'rgba(255,215,170,.05)' : 'rgba(0,0,0,.35)';
      c.fillRect(bx, yy, bw, 2);
      for (let k = 0; k < 5; k++) c.fillRect(bx + ((k + (row % 2) * .5) / 5) * bw, yy, 2, 12);
    }
    // side walls in perspective, brick courses racing away
    [[x, bx, 1], [x + w, bx + bw, -1]].forEach(side => {
      const [nx, fx] = side;
      poly(c, [[nx, y - 40], [fx, y], [fx, y + h], [nx, y + h + 60]]);
      c.fillStyle = lg(c, nx, 0, fx, 0, [[0, '#4A4038'], [.6, '#2A2E30'], [1, '#1A2228']]);
      c.fill();
      c.save();
      poly(c, [[nx, y - 40], [fx, y], [fx, y + h], [nx, y + h + 60]]); c.clip();
      for (let i = -6; i < 30; i++) {
        const yy = y + i * 22;
        c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(nx, yy + (yy - horizon) * .55); c.lineTo(fx, yy); c.stroke();
        c.strokeStyle = 'rgba(255,210,165,.07)'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(nx, yy + (yy - horizon) * .55 + 3); c.lineTo(fx, yy + 3); c.stroke();
      }
      for (let i = 1; i < 7; i++) {
        const u = Math.pow(i / 7, 1.7), px = lerp(nx, fx, u);
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(px, y - 40); c.lineTo(px, y + h + 60); c.stroke();
      }
      c.restore();
    });
    // floor doors stacked above, each a slot of hallway light
    const floors = [13, 12, 11, 10, 9, 8];
    floors.forEach((f, i) => {
      const yy = y + 6 + i * 30, ww = bw * .62, lit = f === 13 ? 'rgba(255,96,80,' : 'rgba(255,205,140,';
      c.fillStyle = 'rgba(6,10,13,.9)'; c.fillRect(cx - ww / 2, yy, ww, 24);
      c.fillStyle = lit + (0.85 - i * .1) + ')';
      c.fillRect(cx - ww / 2, yy + 22, ww, 2.6);                    // light under the door
      c.fillRect(cx - 1.2, yy, 2.4, 24);                            // and down the seam
      text(c, String(f), cx + ww / 2 + 13, yy + 12, 11, f === 13 ? '#FF8A7E' : 'rgba(220,225,215,.75)', { weight: 800 });
    });
    // the pit: rails converging into black, one red lamp
    c.fillStyle = lg(c, 0, y + h * .68, 0, y + h, [[0, 'rgba(2,4,6,0)'], [1, 'rgba(1,2,3,.96)']]);
    c.fillRect(x, y + h * .68, w, h * .32);
    const lampY = y + h * .93, pulse = .72 + Math.sin(t * 2.2) * .28;
    c.fillStyle = rg(c, cx + 18, lampY, 0, 66, [[0, 'rgba(255,60,48,' + .5 * pulse + ')'], [1, 'rgba(255,60,48,0)']]);
    c.beginPath(); c.arc(cx + 18, lampY, 66, 0, 7); c.fill();
    c.beginPath(); c.arc(cx + 18, lampY, 3.4, 0, 7); c.fillStyle = '#FF7A6E'; c.fill();
    // guide rails, bright where the shoes polish them
    [-1, 1].forEach(d => {
      const nx = cx + d * w * .47, fx = cx + d * bw * .62;
      poly(c, [[nx - 5, y - 30], [fx - 2, y], [fx + 2, y + h], [nx + 7, y + h + 40]]);
      c.fillStyle = lg(c, nx - 8, 0, nx + 8, 0, [[0, '#131B1F'], [.45, '#5E727B'], [.6, '#A9BEC6'], [1, '#10171B']]);
      c.fill();
    });
    // counterweight hanging on the right rail
    const cwx = cx + w * .30, cwy = y + h * .30 + Math.sin(t * .6) * 3;
    c.strokeStyle = 'rgba(170,190,198,.8)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(cwx + 16, y - 10); c.lineTo(cwx + 16, cwy); c.stroke();
    for (let i = 0; i < 7; i++) {
      const yy = cwy + i * 15;
      rr(c, cwx, yy, 34, 13, 3);
      c.fillStyle = lg(c, cwx, yy, cwx + 34, yy, [[0, '#232E34'], [.35, '#4C5D66'], [1, '#151E23']]);
      c.fill(); c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1; c.stroke();
    }
    text(c, '13', cwx + 17, cwy + 52, 13, 'rgba(215,228,232,.8)', { weight: 800 });
    // the three hoisting cables — whole ones taut, snapped ones curled
    [-52, 0, 52].forEach((dx, i) => {
      const px = cx + dx, whole = i < s.cables || (s.cables === 1 && i === 1) || (s.cables === 2 && i !== 2);
      const sway = Math.sin(t * 1.3 + i * 2) * (whole ? 1.5 : 7);
      c.lineCap = 'round';
      if (whole) {
        c.strokeStyle = 'rgba(8,12,15,.9)'; c.lineWidth = 5.4;
        c.beginPath(); c.moveTo(px, y - 16); c.quadraticCurveTo(px + sway, y + h * .3, px, y + h * .62); c.stroke();
        c.strokeStyle = '#9FB4BC'; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(px - 1, y - 16); c.quadraticCurveTo(px + sway - 1, y + h * .3, px - 1, y + h * .62); c.stroke();
        for (let k = 0; k < 26; k++) {  // rope lay
          const yy = y + k * 13;
          c.strokeStyle = 'rgba(20,30,36,.65)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(px - 3, yy); c.lineTo(px + 3, yy + 6); c.stroke();
        }
      } else {
        const endY = y + h * (0.2 + i * .07);
        c.strokeStyle = '#7E939C'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(px, y - 16);
        c.quadraticCurveTo(px + sway * 2, y + h * .1, px + sway, endY);
        c.quadraticCurveTo(px + sway + 26, endY + 16, px + sway + 8, endY + 34);
        c.stroke();
        for (let k = 0; k < 7; k++) {   // frayed strands at the break
          const a = .5 + k * .32;
          c.strokeStyle = k % 2 ? '#C7D6DC' : '#6E828B'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(px + sway + 8, endY + 34);
          c.quadraticCurveTo(px + sway + 8 + Math.cos(a) * 16, endY + 34 + Math.sin(a) * 12,
                             px + sway + 8 + Math.cos(a) * 26, endY + 30 + Math.sin(a) * 22);
          c.stroke();
        }
      }
    });
    // cold air falling past the car
    c.fillStyle = 'rgba(190,225,230,.16)';
    for (let i = 0; i < 26; i++) {
      const px = x + jit(i, 3) * w, py = y + ((jit(i, 9) * h + t * (26 + jit(i, 5) * 40)) % h);
      c.fillRect(px, py, 1.6, 5 + jit(i, 2) * 9);
    }
    c.restore();
  }

  /* What the gate opens onto: the lobby, or the roof of the hotel. */
  function beyondGate(c, dest, x, y, w, h, t) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    const cx = x + w / 2;
    if (dest === 'roof') {
      c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#0B1B33'], [.5, '#1D3A5C'], [.78, '#6B4A5E'], [1, '#2A2030']]);
      c.fillRect(x, y, w, h);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = 'rgba(255,255,255,' + (.35 + jit(i, 4) * .6) + ')';
        c.fillRect(x + jit(i, 1) * w, y + jit(i, 2) * h * .55, jit(i, 3) > .85 ? 2.4 : 1.4, 1.4);
      }
      c.fillStyle = rg(c, cx + 74, y + 66, 0, 90, [[0, 'rgba(240,246,255,.8)'], [.3, 'rgba(200,220,255,.25)'], [1, 'rgba(200,220,255,0)']]);
      c.beginPath(); c.arc(cx + 74, y + 66, 90, 0, 7); c.fill();
      c.beginPath(); c.arc(cx + 74, y + 66, 24, 0, 7); c.fillStyle = '#EDF2FA'; c.fill();
      c.beginPath(); c.arc(cx + 64, y + 60, 20, 0, 7); c.fillStyle = 'rgba(190,205,228,.55)'; c.fill();
      // the city, thirteen floors down and still awake
      for (let layer = 0; layer < 3; layer++) {
        const base = y + h * (.72 + layer * .09);
        c.fillStyle = ['#22344E', '#16253A', '#0B1524'][layer];
        for (let i = 0; i < 9; i++) {
          const bw2 = 26 + jit(i, layer) * 40, bx2 = x - 20 + i * (w / 7.4) + jit(i, layer + 9) * 14;
          const bh = 40 + jit(i, layer + 4) * 90;
          c.fillRect(bx2, base - bh, bw2, bh + 80);
          if (jit(i, layer + 2) > .55) poly(c, [[bx2 + bw2 * .3, base - bh], [bx2 + bw2 / 2, base - bh - 26], [bx2 + bw2 * .7, base - bh]]), c.fill();
          for (let wy = 0; wy < bh / 11; wy++) for (let wx = 0; wx < bw2 / 9; wx++) {
            if (jit(i * 91 + wy * 7 + wx, layer) < .52) continue;
            c.fillStyle = jit(wx + wy, i) > .8 ? 'rgba(160,225,255,.9)' : 'rgba(255,205,130,.92)';
            c.fillRect(bx2 + 4 + wx * 9, base - bh + 6 + wy * 11, 4, 6);
            c.fillStyle = ['#22344E', '#16253A', '#0B1524'][layer];
          }
        }
      }
      // parapet and string lights of the roof garden
      c.fillStyle = '#131C22'; c.fillRect(x, y + h * .86, w, h * .14);
      c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y + h * .86); c.lineTo(x + w, y + h * .86); c.stroke();
      for (let str = 0; str < 2; str++) {
        c.strokeStyle = 'rgba(10,14,18,.9)'; c.lineWidth = 1.6;
        c.beginPath();
        for (let k = 0; k <= 20; k++) {
          const u = k / 20, px = x + u * w, py = y + h * (.16 + str * .1) + Math.sin(u * Math.PI) * 34;
          k ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.stroke();
        for (let k = 1; k < 10; k++) {
          const u = k / 10, px = x + u * w, py = y + h * (.16 + str * .1) + Math.sin(u * Math.PI) * 34 + 7;
          c.fillStyle = rg(c, px, py, 0, 20, [[0, 'rgba(255,214,140,.95)'], [1, 'rgba(255,214,140,0)']]);
          c.beginPath(); c.arc(px, py, 20, 0, 7); c.fill();
          c.beginPath(); c.arc(px, py, 3.6, 0, 7); c.fillStyle = '#FFE3A6'; c.fill();
        }
      }
    } else {
      // LOBBY 01 — marble hall, columns, a chandelier, the night desk
      c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#4A3826'], [.4, '#6E5638'], [.72, '#8A7150'], [1, '#3C2E1E']]);
      c.fillRect(x, y, w, h);
      const hz = y + h * .66;
      c.fillStyle = rg(c, cx, y + h * .3, 0, w * .75, [[0, 'rgba(255,226,170,.75)'], [1, 'rgba(255,226,170,0)']]);
      c.beginPath(); c.arc(cx, y + h * .3, w * .75, 0, 7); c.fill();
      // far wall with arches and the hotel crest
      c.fillStyle = '#7A6444'; c.fillRect(cx - w * .21, y + h * .1, w * .42, hz - y - h * .1);
      [-1, 0, 1].forEach(i => {
        const ax = cx + i * w * .135, aw = w * .085, ay = y + h * .24;
        c.beginPath();
        c.moveTo(ax - aw / 2, hz); c.lineTo(ax - aw / 2, ay + aw / 2);
        c.arc(ax, ay + aw / 2, aw / 2, Math.PI, 0); c.lineTo(ax + aw / 2, hz); c.closePath();
        c.fillStyle = lg(c, 0, ay, 0, hz, [[0, '#2E2114'], [1, '#57422A']]); c.fill();
        c.strokeStyle = 'rgba(242,213,138,.8)'; c.lineWidth = 2; c.stroke();
      });
      crown(c, cx, y + h * .16, 34, '#F2D58A');
      // colonnade rushing toward the viewer
      [-1, 1].forEach(d => {
        for (let i = 0; i < 4; i++) {
          const u = Math.pow(i / 3, 1.6);
          const px = cx + d * lerp(w * .2, w * .58, u), cw = lerp(13, 46, u);
          const top = lerp(y + h * .1, y - 30, u), bot = lerp(hz, y + h + 30, u);
          c.fillStyle = lg(c, px - cw / 2, 0, px + cw / 2, 0,
            [[0, '#5C4930'], [.3, '#C9B28A'], [.52, '#EFE0BC'], [.8, '#9A815E'], [1, '#4A3826']]);
          c.fillRect(px - cw / 2, top, cw, bot - top);
          c.fillStyle = 'rgba(70,52,30,.55)';
          for (let f = -2; f <= 2; f++) c.fillRect(px + f * cw * .17 - 1, top, 2, bot - top);
          c.fillStyle = brassGrad(c, px - cw * .7, top + (bot - top) * .06, cw * 1.4, 12, true);
          c.fillRect(px - cw * .7, top + (bot - top) * .06, cw * 1.4, lerp(5, 15, u));
          c.fillRect(px - cw * .7, bot - (bot - top) * .1, cw * 1.4, lerp(5, 15, u));
        }
      });
      // checker marble running out to meet the car, red runner down the middle
      const fm = plane([cx - w * .21, hz], [cx + w * .21, hz], [x + w + 60, y + h + 20], [x - 60, y + h + 20]);
      for (let r = 0; r < 9; r++) for (let col = 0; col < 8; col++) {
        const v0 = Math.pow(r / 9, 1.8), v1 = Math.pow((r + 1) / 9, 1.8);
        quad(c, fm, col / 8, v0, (col + 1) / 8, v1);
        c.fillStyle = (r + col) % 2 ? '#2C2620' : '#D8C6A2'; c.fill();
      }
      quad(c, fm, .39, 0, .61, 1); c.fillStyle = '#7E1B26'; c.fill();
      quad(c, fm, .415, 0, .585, 1); c.fillStyle = '#93222F'; c.fill();
      c.strokeStyle = 'rgba(242,213,138,.85)'; c.lineWidth = 2.4;
      [.39, .61].forEach(u => { const a = fm(u, 0), b = fm(u, 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
      // chandelier
      const chy = y + h * .2;
      c.strokeStyle = 'rgba(60,44,18,.95)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx, y - 6); c.lineTo(cx, chy - 26); c.stroke();
      [0, 1].forEach(tier => {
        const tw = 74 - tier * 26, ty = chy + tier * 30;
        c.strokeStyle = '#8A6427'; c.lineWidth = 3.4;
        c.beginPath(); c.ellipse(cx, ty, tw, tw * .2, 0, 0, 7); c.stroke();
        for (let i = 0; i < 12 - tier * 4; i++) {
          const a = i / (12 - tier * 4) * Math.PI * 2;
          const px = cx + Math.cos(a) * tw, py = ty + Math.sin(a) * tw * .2;
          c.fillStyle = rg(c, px, py - 12, 0, 26, [[0, 'rgba(255,228,170,.95)'], [1, 'rgba(255,228,170,0)']]);
          c.beginPath(); c.arc(px, py - 12, 26, 0, 7); c.fill();
          c.fillStyle = '#F4E8CF'; c.fillRect(px - 2, py - 12, 4, 12);
          c.beginPath(); c.ellipse(px, py - 16, 3.4, 6.5, 0, 0, 7); c.fillStyle = '#FFD98A'; c.fill();
          c.strokeStyle = 'rgba(255,240,200,.65)'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(px, py + 2); c.lineTo(px, py + 14 + jit(i, tier) * 8); c.stroke();
        }
      });
    }
    c.restore();
  }

  /* The scissor gate. `open` 0..1 folds the lattice into the pockets,
     diamonds narrowing exactly the way iron does. */
  function scissorGate(c, x, y, w, h, open, s, t) {
    const rows = 4, rh = h / rows;
    const leaf = (x0, x1, dir) => {
      const cells = 4, cw = (x1 - x0) / cells;
      c.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        for (let r = 0; r < rows; r++) for (let i = 0; i < cells; i++) {
          const ax = x0 + i * cw, bx = x0 + (i + 1) * cw, ay = y + r * rh, by = y + (r + 1) * rh;
          const flip = (r + i) % 2 === 0;
          const seg = pass === 0
            ? (flip ? [ax, ay, bx, by] : [ax, by, bx, ay])
            : (flip ? [ax, by, bx, ay] : [ax, ay, bx, by]);
          c.strokeStyle = 'rgba(4,8,10,.85)'; c.lineWidth = 8.4;
          c.beginPath(); c.moveTo(seg[0] + 2, seg[1] + 3); c.lineTo(seg[2] + 2, seg[3] + 3); c.stroke();
          c.strokeStyle = pass ? '#3E4C53' : '#57676F'; c.lineWidth = 6.4;
          c.beginPath(); c.moveTo(seg[0], seg[1]); c.lineTo(seg[2], seg[3]); c.stroke();
          c.strokeStyle = pass ? 'rgba(190,210,218,.5)' : 'rgba(225,238,242,.8)'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(seg[0] - 1.4, seg[1] - 1.4); c.lineTo(seg[2] - 1.4, seg[3] - 1.4); c.stroke();
        }
      }
      // rivets at every crossing
      for (let r = 0; r <= rows; r++) for (let i = 0; i <= cells; i++) {
        const px = x0 + i * cw, py = y + r * rh;
        c.beginPath(); c.arc(px, py, 5, 0, 7);
        c.fillStyle = rg(c, px - 2, py - 2, 0, 7, [[0, '#F6DE9C'], [.6, '#B98F3E'], [1, '#5C4214']]);
        c.fill(); c.strokeStyle = 'rgba(30,20,4,.8)'; c.lineWidth = 1; c.stroke();
      }
      // top and bottom runners
      [y - 4, y + h - 6].forEach(yy => {
        c.fillStyle = lg(c, 0, yy, 0, yy + 10, [[0, '#6E7F88'], [.4, '#39464E'], [1, '#141D22']]);
        c.fillRect(Math.min(x0, x1), yy, Math.abs(x1 - x0), 10);
      });
    };
    const half = w / 2, folded = 30;
    const lw = lerp(half, folded, open);
    leaf(x, x + lw, 1);
    leaf(x + w - lw, x + w, -1);
    // meeting stiles with the dual locks, riding with the leaves
    [[x + lw - 13, 'left'], [x + w - lw, 'right']].forEach(st => {
      const sx = st[0];
      c.fillStyle = lg(c, sx, 0, sx + 13, 0, [[0, '#1A242A'], [.35, '#5E707A'], [.6, '#39464E'], [1, '#10171C']]);
      c.fillRect(sx, y - 6, 13, h + 12);
      c.fillStyle = 'rgba(212,168,83,.85)'; c.fillRect(sx + (st[1] === 'left' ? 10 : 1), y - 6, 2.4, h + 12);
    });
    if (open < .55) {
      const cy = y + h * .47, fade = 1 - open / .55;
      c.save(); c.globalAlpha = fade;
      // left: breaker-key cylinder. right: keycard slot. Both must turn.
      const lx = x + lw - 58, rx = x + w - lw + 14;
      brassPlate(c, lx, cy - 44, 46, 88, 9);
      brassPlate(c, rx, cy - 44, 46, 88, 9);
      c.beginPath(); c.arc(lx + 23, cy - 8, 14, 0, 7);
      c.fillStyle = rg(c, lx + 18, cy - 13, 0, 18, [[0, '#FFE9AE'], [.6, '#B98F3E'], [1, '#4A340E']]); c.fill();
      c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
      if (s.keysIn.left) {
        iconKey(c, lx + 23, cy - 8, 52);
        c.beginPath(); c.arc(lx + 23, cy + 26, 6, 0, 7); c.fillStyle = P.green; c.fill();
      } else {
        c.beginPath(); c.arc(lx + 23, cy - 12, 5, 0, 7); c.fillStyle = '#140E02'; c.fill();
        c.fillStyle = '#140E02'; poly(c, [[lx + 19.5, cy - 9], [lx + 26.5, cy - 9], [lx + 24.5, cy + 4], [lx + 21.5, cy + 4]]); c.fill();
        c.beginPath(); c.arc(lx + 23, cy + 26, 6, 0, 7); c.fillStyle = '#5E1410'; c.fill();
      }
      text(c, 'KEY', lx + 23, cy + 38, 10, '#2E2004', { weight: 800, spacing: 1 });
      rr(c, rx + 19, cy - 30, 8, 44, 4); c.fillStyle = '#140E02'; c.fill();
      if (s.keysIn.right) {
        iconCard(c, rx + 23, cy - 34, 46, s.items.master);
        c.beginPath(); c.arc(rx + 23, cy + 26, 6, 0, 7); c.fillStyle = P.green; c.fill();
      } else {
        c.beginPath(); c.arc(rx + 23, cy + 26, 6, 0, 7); c.fillStyle = '#5E1410'; c.fill();
      }
      text(c, 'CARD', rx + 23, cy + 38, 10, '#2E2004', { weight: 800, spacing: 1 });
      c.restore();
    }
  }

  /* Draw flat artwork into a perspective plane (affine fit of 3 corners). */
  function withPlane(c, m, u0, v0, u1, v1, w, h, fn) {
    const a = m(u0, v0), b = m(u1, v0), d = m(u0, v1);
    c.save();
    c.transform((b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]);
    fn();
    c.restore();
  }

  function lockBadge(c, x, y, n, done, label) {
    c.beginPath(); c.arc(x + 2, y + 3, 17, 0, 7); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill();
    c.beginPath(); c.arc(x, y, 17, 0, 7);
    c.fillStyle = done
      ? rg(c, x - 5, y - 6, 0, 22, [[0, '#B9FFD9'], [.55, '#2FA36B'], [1, '#14532F']])
      : rg(c, x - 5, y - 6, 0, 22, [[0, '#FFE9AE'], [.55, '#C99B44'], [1, '#6B4E1B']]);
    c.fill(); c.strokeStyle = done ? '#0C3A22' : '#3A2A08'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(x, y, 12.5, 0, 7); c.strokeStyle = 'rgba(30,20,4,.55)'; c.lineWidth = 1.2; c.stroke();
    if (done) {
      c.strokeStyle = '#06281A'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 2, y + 6); c.lineTo(x + 8, y - 7); c.stroke();
    } else text(c, String(n), x, y + 1, 19, '#2E2004', { font: SERIF, weight: 800 });
    if (label) {
      pill(c, x + 20, y - 15, label.length * 9.8 + 20, 30, 'rgba(6,16,19,.95)', 'rgba(242,213,138,.95)');
      text(c, label, x + 30 + label.length * 4.9, y + 1, 15, done ? P.green : '#FFFFFF', { weight: 800, spacing: 1.3 });
    }
  }

  /* The rotary dial, at cabin size or overlay size. `value` is the digit
     under the pointer; the ring turns to it. */
  function dialFace(c, x, y, r, value, o) {
    o = o || {};
    contactShadow(c, x, y + r * .94, r * .9, r * .16, .4);
    c.beginPath(); c.arc(x, y, r + 7, 0, 7);
    c.fillStyle = lg(c, x - r, y - r, x + r, y + r, [[0, '#4A340E'], [.4, '#8A6427'], [1, '#2E2004']]); c.fill();
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = rg(c, x - r * .35, y - r * .4, r * .1, r * 1.25,
      [[0, '#F6DE9C'], [.45, '#D4A853'], [.78, '#A87E34'], [1, '#6B4E1B']]);
    c.fill(); c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
    // knurled rim
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2;
      c.strokeStyle = i % 2 ? 'rgba(58,40,10,.75)' : 'rgba(255,240,190,.65)';
      c.lineWidth = Math.max(1.4, r * .022);
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r * .93, y + Math.sin(a) * r * .93);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      c.stroke();
    }
    c.beginPath(); c.arc(x, y, r * .82, 0, 7);
    c.fillStyle = rg(c, x, y, r * .2, r * .86, [[0, '#1B343A'], [.8, '#102227'], [1, '#08161A']]);
    c.fill(); c.strokeStyle = 'rgba(246,222,156,.7)'; c.lineWidth = 1.6; c.stroke();
    const rot = -(value / 10) * Math.PI * 2 + (o.spin || 0);
    for (let d = 0; d < 10; d++) {
      const a = -Math.PI / 2 + (d / 10) * Math.PI * 2 + rot;
      const px = x + Math.cos(a) * r * .66, py = y + Math.sin(a) * r * .66;
      const hot = d === value;
      if (hot) { c.beginPath(); c.arc(px, py, r * .155, 0, 7); c.fillStyle = P.crimson; c.fill();
                 c.strokeStyle = '#FFB3A8'; c.lineWidth = 1.6; c.stroke(); }
      text(c, String(d), px, py + 1, r * .21, hot ? '#FFFFFF' : P.cream, { font: SERIF, weight: 800 });
      c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r * .79, y + Math.sin(a) * r * .79);
      c.lineTo(x + Math.cos(a) * r * .84, y + Math.sin(a) * r * .84);
      c.stroke();
    }
    // hub, crown, pointer
    c.beginPath(); c.arc(x, y, r * .34, 0, 7);
    c.fillStyle = rg(c, x - r * .1, y - r * .12, 0, r * .42, [[0, '#FFE9AE'], [.55, '#C99B44'], [1, '#6B4E1B']]);
    c.fill(); c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(x, y, r * .27, 0, 7); c.strokeStyle = 'rgba(58,40,10,.6)'; c.lineWidth = 1.4; c.stroke();
    crown(c, x, y, r * .42, '#4A340E');
    poly(c, [[x - r * .09, y - r * .98], [x + r * .09, y - r * .98], [x, y - r * .8]]);
    c.fillStyle = P.crimsonHi; c.fill();
    c.strokeStyle = 'rgba(40,4,4,.9)'; c.lineWidth = 1.6; c.stroke();
    c.save();  // glass sheen
    c.beginPath(); c.arc(x, y, r * .82, 0, 7); c.clip();
    c.fillStyle = lg(c, x - r, y - r, x + r * .4, y + r * .3,
      [[0, 'rgba(210,240,245,.20)'], [.45, 'rgba(210,240,245,.04)'], [1, 'rgba(210,240,245,0)']]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  function mirror(c, s, t) {
    const x = 284, y = 170, w = 158, h = 158, cx = x + w / 2;
    const arch = (i) => {
      c.beginPath();
      c.moveTo(x + i, y + h - i);
      c.lineTo(x + i, y + w / 2);
      c.arc(cx, y + w / 2, w / 2 - i, Math.PI, 0);
      c.lineTo(x + w - i, y + h - i);
      c.closePath();
    };
    arch(-4); c.fillStyle = 'rgba(2,6,8,.55)'; c.fill();
    arch(0); c.fillStyle = brassGrad(c, x, y, w, h, false); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
    // sunburst crest
    for (let i = -4; i <= 4; i++) {
      const a = -Math.PI / 2 + i * .24;
      c.strokeStyle = i % 2 ? '#A87E34' : '#E8C470'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 12, y + 6 + Math.sin(a) * 6);
      c.lineTo(cx + Math.cos(a) * (34 - Math.abs(i) * 3), y + 6 + Math.sin(a) * 26);
      c.stroke();
    }
    c.beginPath(); c.arc(cx, y + 4, 11, 0, 7);
    c.fillStyle = rg(c, cx - 3, y, 0, 14, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    arch(9);
    c.fillStyle = lg(c, x, y, x + w, y + h, [[0, '#33565E'], [.35, '#1C383F'], [.7, '#12262C'], [1, '#1E3E45']]);
    c.fill();
    c.save(); arch(9); c.clip();
    // the gate and dome, remembered dimly in old silvering
    c.strokeStyle = 'rgba(190,225,228,.20)'; c.lineWidth = 2.4;
    for (let i = -4; i < 8; i++) {
      c.beginPath(); c.moveTo(x + i * 26, y + h); c.lineTo(x + i * 26 + 70, y + 60); c.stroke();
      c.beginPath(); c.moveTo(x + i * 26, y + 60); c.lineTo(x + i * 26 + 70, y + h); c.stroke();
    }
    c.fillStyle = rg(c, cx + 34, y + 46, 0, 80, [[0, 'rgba(255,224,170,.55)'], [1, 'rgba(255,224,170,0)']]);
    c.beginPath(); c.arc(cx + 34, y + 46, 80, 0, 7); c.fill();
    for (let i = 0; i < 46; i++) {   // foxing in the silver
      const px = x + jit(i, 6) * w, py = y + jit(i, 8) * h;
      c.fillStyle = 'rgba(12,20,20,' + (.15 + jit(i, 3) * .3) + ')';
      c.beginPath(); c.ellipse(px, py, 3 + jit(i, 1) * 12, 2 + jit(i, 2) * 7, jit(i, 5) * 3, 0, 7); c.fill();
    }
    // a reflected shoulder and cap — someone is sitting under this mirror
    c.fillStyle = 'rgba(8,18,22,.55)';
    c.beginPath(); c.ellipse(cx - 46, y + h + 6, 52, 40, -.2, Math.PI, 0); c.fill();
    c.beginPath(); c.arc(cx - 52, y + h - 34, 20, 0, 7); c.fill();
    c.fillStyle = lg(c, x, y, x + w * .75, y + h, [[0, 'rgba(215,245,248,.22)'], [.4, 'rgba(215,245,248,.03)'], [1, 'rgba(215,245,248,0)']]);
    c.fillRect(x, y, w, h);
    // the crack, from the night the grille fell
    const ix = cx + 16, iy = y + 104;
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * Math.PI * 2 + jit(i, 2) * .3;
      const len = 34 + jit(i, 4) * 62;
      c.strokeStyle = 'rgba(225,248,250,.85)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(ix, iy);
      let px = ix, py = iy;
      for (let k = 1; k <= 4; k++) {
        px = ix + Math.cos(a + (jit(i * 7 + k, 1) - .5) * .35) * len * k / 4;
        py = iy + Math.sin(a + (jit(i * 7 + k, 2) - .5) * .35) * len * k / 4;
        c.lineTo(px, py);
      }
      c.stroke();
      c.strokeStyle = 'rgba(6,14,17,.6)'; c.lineWidth = .8;
      c.beginPath(); c.moveTo(ix + 1.5, iy + 1.5); c.lineTo(px + 1.5, py + 1.5); c.stroke();
    }
    [15, 30, 50].forEach((r, ri) => {
      c.strokeStyle = 'rgba(220,246,248,' + (.7 - ri * .18) + ')'; c.lineWidth = 1.3;
      c.beginPath();
      for (let k = 0; k <= 22; k++) {
        const a = k / 22 * Math.PI * 2, rr2 = r * (0.82 + jit(k, ri) * .36);
        const px = ix + Math.cos(a) * rr2, py = iy + Math.sin(a) * rr2 * .86;
        k ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
    });
    c.beginPath(); c.arc(ix, iy, 5, 0, 7); c.fillStyle = 'rgba(230,250,252,.95)'; c.fill();
    if (s.uvOnMirror) {
      // violet UV torchlight and the digit a mechanic wrote with a UV marker pen
      c.fillStyle = rg(c, cx - 8, y + 92, 0, 118, [[0, 'rgba(155,107,255,.62)'], [.6, 'rgba(120,70,220,.28)'], [1, 'rgba(120,70,220,0)']]);
      c.beginPath(); c.arc(cx - 8, y + 92, 118, 0, 7); c.fill();
      c.save();
      c.shadowColor = '#9B6BFF'; c.shadowBlur = 20;
      text(c, String(s.shift.keypad[3]), cx - 26, y + 88, 84, '#E9DCFF',
           { font: 'Georgia, serif', weight: 700 });
      c.restore();
      c.strokeStyle = 'rgba(205,170,255,.95)'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.ellipse(cx - 26, y + 88, 40, 50, -.12, .3, Math.PI * 2.05); c.stroke();
      text(c, 'E.V.', cx + 26, y + 142, 15, 'rgba(225,205,255,.98)', { font: 'Georgia, serif', weight: 700 });
    }
    c.restore();
    // violet UV badge, wholly inside the arch and clear of the circled
    // digit (which ends 12px to its left) — same colour as torch and keypad
    if (s.ending && s.ending !== 'plunge') return;
    const bx = cx + 45, by = y + 48;
    c.beginPath(); c.arc(bx, by, 21, 0, 7);
    c.fillStyle = 'rgba(4,8,14,.85)'; c.fill();
    c.beginPath(); c.arc(bx, by - 2, 20, 0, 7);
    c.fillStyle = rg(c, bx - 6, by - 9, 0, 28, [[0, '#6B3FC4'], [.55, '#45207E'], [1, '#2A1154']]);
    c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.arc(bx, by - 2, 15.5, 0, 7);
    c.strokeStyle = 'rgba(205,170,255,.85)'; c.lineWidth = 1.4; c.stroke();
    text(c, 'UV', bx, by - 1, 16, '#FFFFFF', { weight: 800, spacing: .5 });
  }

  function safeDial(c, s, t, dialValue) {
    const x = 292, y = 384, w = 166, h = 158;
    // Order frieze cast into the head of the cabinet itself: three dark
    // enamel medallions in the brass, crown, bell, anchor, each with the
    // way it turns struck under it. The anchor is the same pale gold as
    // the carpet medallion it points to, at the same weight.
    brassPlate(c, 288, 330, 174, 54, 8);
    [[324, '◄', mx => crown(c, mx, 353, 31, '#F6DE9C')],
     [375, '►', mx => bellIcon(c, mx, 352, 33)],
     [426, '◄', mx => anchor(c, mx, 354, 35, '#FFE9AE', 1.05)]].forEach(m => {
      c.beginPath(); c.arc(m[0], 355, 20.5, 0, 7); c.fillStyle = 'rgba(30,18,2,.65)'; c.fill();
      c.beginPath(); c.arc(m[0], 353, 20, 0, 7);
      c.fillStyle = rg(c, m[0] - 7, 345, 2, 30, [[0, '#1E434B'], [.65, '#10262C'], [1, '#08161A']]);
      c.fill(); c.strokeStyle = '#3A2A08'; c.lineWidth = 2.4; c.stroke();
      c.beginPath(); c.arc(m[0], 353, 17.5, 0, 7);
      c.strokeStyle = 'rgba(246,222,156,.55)'; c.lineWidth = 1.2; c.stroke();
      m[2](m[0]);
      text(c, m[1], m[0], 379, 13, '#241702', { weight: 800 });
    });
    [349.5, 400.5].forEach(mx => text(c, '›', mx, 353, 20, '#241702', { weight: 800 }));
    rr(c, x + 5, y + 7, w, h, 12); c.fillStyle = 'rgba(2,6,8,.55)'; c.fill();
    rr(c, x, y, w, h, 12);
    c.fillStyle = lg(c, x, y, x + w, y + h, [[0, '#2B4A50'], [.35, '#1B343A'], [.75, '#12262C'], [1, '#0C1B20']]);
    c.fill(); c.strokeStyle = 'rgba(212,168,83,.65)'; c.lineWidth = 2; c.stroke();
    rr(c, x + 10, y + 10, w - 20, h - 20, 9);
    c.fillStyle = lg(c, x, y, x, y + h, [[0, '#224047'], [1, '#0F2126']]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2.4; c.stroke();
    rr(c, x + 15, y + 15, w - 30, h - 30, 7);
    c.strokeStyle = 'rgba(212,168,83,.35)'; c.lineWidth = 1.2; c.stroke();
    // hinges, rivets, scuffs
    [y + 30, y + h - 46].forEach(yy => {
      rr(c, x - 4, yy, 16, 22, 5);
      c.fillStyle = brassGrad(c, x - 4, yy, 16, 22, false); c.fill();
      c.strokeStyle = '#3A2A08'; c.lineWidth = 1.2; c.stroke();
    });
    for (let i = 0; i < 22; i++) {
      c.strokeStyle = 'rgba(200,230,232,' + (.05 + jit(i, 2) * .1) + ')'; c.lineWidth = 1.2;
      const px = x + 14 + jit(i, 1) * (w - 28), py = y + 14 + jit(i, 3) * (h - 28);
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + 8 + jit(i, 4) * 22, py + (jit(i, 5) - .5) * 8); c.stroke();
    }
    if (s.locks[0]) {
      // door swung, breaker key gone, fuse loom breathing inside
      rr(c, x + 22, y + 22, w - 66, h - 44, 7); c.fillStyle = '#050D10'; c.fill();
      const cols = ['#5FB4FF', '#FF5A52', '#FFD34D', '#B98CFF'];
      cols.forEach((col, i) => {
        c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x + 34, y + 40 + i * 22);
        c.bezierCurveTo(x + 70, y + 26 + i * 26, x + 84, y + 66 + i * 14, x + 112, y + 44 + i * 20);
        c.stroke();
        c.beginPath(); c.arc(x + 112, y + 44 + i * 20, 4.4, 0, 7); c.fillStyle = col; c.fill();
      });
      text(c, 'BREAKER', x + 70, y + h - 32, 11, 'rgba(220,240,238,.9)', { weight: 800, spacing: 2 });
    }
    dialFace(c, s.locks[0] ? x + w - 34 : x + w / 2, y + h / 2 + 4, s.locks[0] ? 40 : 60,
             s.locks[0] ? s.shift.dial[2] : dialValue);
    // the label rides the foot of the cabinet, clear of the order frieze
    lockBadge(c, x + 6, y + h - 12, 1, s.locks[0], s.locks[0] ? 'DIAL OPEN' : 'BRASS DIAL');
  }

  /* Control board: floor indicator with the car hung between floors,
     blue-dot plate, keypad, card slot, fuse box. */
  function controlPanel(c, s, t, keyEntry) {
    const x = 824, y = 196, w = 172, h = 346, cx = x + w / 2;
    rr(c, x + 6, y + 8, w, h, 14); c.fillStyle = 'rgba(2,6,8,.55)'; c.fill();
    c.save(); rr(c, x, y, w, h, 14); c.clip();
    wood(c, x, y, w, h, 11, true);
    c.fillStyle = lg(c, x, y, x + w, y, [[0, 'rgba(0,0,0,.35)'], [.18, 'rgba(0,0,0,0)'], [.85, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]);
    c.fillRect(x, y, w, h);
    c.restore();
    rr(c, x, y, w, h, 14); c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 2.6; c.stroke();
    rr(c, x + 7, y + 7, w - 14, h - 14, 10); c.strokeStyle = 'rgba(212,168,83,.4)'; c.lineWidth = 1.2; c.stroke();
    // indicator: brass semicircle, thirteen floors, needle stuck
    const iy = y + 74;
    c.beginPath(); c.arc(cx, iy, 72, Math.PI, 0); c.closePath();
    c.fillStyle = brassGrad(c, cx - 72, iy - 72, 144, 72, true); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(cx, iy, 63, Math.PI, 0); c.closePath();
    c.fillStyle = rg(c, cx, iy, 6, 70, [[0, '#2A1D10'], [1, '#120B05']]); c.fill();
    for (let f = 1; f <= 13; f++) {
      const a = Math.PI + (f - 1) / 12 * Math.PI;
      const px = cx + Math.cos(a) * 50, py = iy + Math.sin(a) * 50;
      const lit = f === s.shift.litFloor;
      if (lit) {
        c.fillStyle = rg(c, px, py, 0, 22, [[0, 'rgba(255,80,64,.95)'], [1, 'rgba(255,80,64,0)']]);
        c.beginPath(); c.arc(px, py, 22, 0, 7); c.fill();
      }
      text(c, String(f), px, py + 1, f > 9 ? 11 : 13, lit ? '#FFFFFF' : (f === 13 ? '#E8C470' : 'rgba(244,232,207,.88)'),
           { weight: 800 });
      c.strokeStyle = 'rgba(212,168,83,.75)'; c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 59, iy + Math.sin(a) * 59);
      c.lineTo(cx + Math.cos(a) * 63, iy + Math.sin(a) * 63);
      c.stroke();
    }
    const na = Math.PI + (s.shift.litFloor - 1 + .42) / 12 * Math.PI + Math.sin(t * 9) * .006;
    c.strokeStyle = '#E0444F'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx, iy); c.lineTo(cx + Math.cos(na) * 44, iy + Math.sin(na) * 44); c.stroke();
    c.beginPath(); c.arc(cx, iy, 8, 0, 7);
    c.fillStyle = rg(c, cx - 3, iy - 3, 0, 11, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    text(c, 'BETWEEN FLOORS', cx, iy + 16, 10.5, '#FFB3A8', { weight: 800, spacing: 2 });
    // blue-dot service plate — first keypad digit, in plain sight
    brassPlate(c, x + 16, y + 102, 66, 40, 7);
    c.beginPath(); c.arc(x + 34, y + 122, 10, 0, 7);
    c.fillStyle = rg(c, x + 30, y + 118, 0, 14, [[0, '#D6ECFF'], [.5, '#2E7FD6'], [1, '#123E6E']]);
    c.fill(); c.strokeStyle = '#0B2A4A'; c.lineWidth = 2; c.stroke();
    text(c, String(s.shift.keypad[0]), x + 62, y + 123, 26, '#2E2004', { font: SERIF, weight: 800 });
    // red floor window
    rr(c, x + 92, y + 102, 64, 40, 7); c.fillStyle = '#1A0505'; c.fill();
    c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(x + 108, y + 122, 8, 0, 7); c.fillStyle = P.red; c.fill();
    c.save(); c.shadowColor = '#FF5A52'; c.shadowBlur = 12;
    text(c, String(s.shift.keypad[1]), x + 134, y + 123, 28, '#FF8A7E', { font: SERIF, weight: 800 });
    c.restore();
    // keypad
    const kx = x + 22, ky = y + 156, kw = w - 44;
    rr(c, kx - 6, ky - 8, kw + 12, 148, 10);
    c.fillStyle = lg(c, kx, ky, kx, ky + 148, [[0, '#1E2C32'], [1, '#0C161B']]); c.fill();
    c.strokeStyle = 'rgba(212,168,83,.55)'; c.lineWidth = 1.6; c.stroke();
    rr(c, kx + 4, ky, kw - 8, 26, 5); c.fillStyle = s.locks[1] ? '#06281A' : '#04141A'; c.fill();
    c.strokeStyle = 'rgba(120,220,210,.5)'; c.lineWidth = 1.2; c.stroke();
    const shown = s.locks[1] ? s.shift.keypad.join(' ')
      : (keyEntry && keyEntry.length ? keyEntry.join(' ') + ' _'.repeat(4 - keyEntry.length) : '_ _ _ _');
    c.save(); c.shadowColor = s.locks[1] ? '#5FE0A0' : '#4FE3D2'; c.shadowBlur = 9;
    text(c, shown, cx, ky + 14, 17, s.locks[1] ? '#8FFFC4' : '#AFFFF2', { weight: 800, spacing: 2 });
    c.restore();
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⏎'];
    keys.forEach((k, i) => {
      const col = i % 3, row = (i / 3) | 0;
      const px = kx + 6 + col * (kw - 12) / 3, py = ky + 34 + row * 27, pw = (kw - 12) / 3 - 6;
      rr(c, px, py + 2.4, pw, 22, 5); c.fillStyle = 'rgba(0,0,0,.65)'; c.fill();
      rr(c, px, py, pw, 22, 5);
      c.fillStyle = lg(c, px, py, px, py + 22, k === '⏎'
        ? [[0, '#B8323E'], [1, '#6E1420']] : [[0, '#E9D9B4'], [.5, '#C9B28A'], [1, '#97805C']]);
      c.fill(); c.strokeStyle = 'rgba(30,20,8,.8)'; c.lineWidth = 1; c.stroke();
      text(c, String(k), px + pw / 2, py + 12, 13.5, k === '⏎' ? '#FFFFFF' : '#2E2004', { weight: 800 });
    });
    // fuse box under the keypad
    const fy = y + 306;
    rr(c, x + 16, fy, w - 32, 28, 6); c.fillStyle = '#101B20'; c.fill();
    c.strokeStyle = 'rgba(212,168,83,.5)'; c.lineWidth = 1.4; c.stroke();
    for (let i = 0; i < 4; i++) {
      const px = x + 40 + i * 32, burnt = s.fuseRevealed === i;
      rr(c, px - 10, fy + 8, 20, 12, 6);
      c.fillStyle = burnt ? '#2A0E08' : 'rgba(190,230,235,.28)'; c.fill();
      c.strokeStyle = burnt ? '#FF7A4D' : 'rgba(200,235,238,.6)'; c.lineWidth = 1.2; c.stroke();
      c.strokeStyle = burnt ? '#FF5A3D' : '#F2D58A'; c.lineWidth = 2;
      c.beginPath();
      if (burnt) { c.moveTo(px - 9, fy + 14); c.lineTo(px - 2, fy + 10); c.moveTo(px + 3, fy + 18); c.lineTo(px + 9, fy + 14); }
      else { c.moveTo(px - 9, fy + 14); c.lineTo(px + 9, fy + 14); }
      c.stroke();
    }
    lockBadge(c, x + 2, y + 150, 2, s.locks[1], s.locks[1] ? 'KEYPAD OPEN' : 'KEYPAD');
  }

  function lever(c, s, t, pulled) {
    const x = 796, y = 512;
    // quadrant plate with LOBBY and ROOF notches
    c.beginPath(); c.arc(x, y, 46, Math.PI * 1.02, Math.PI * 1.98); c.closePath();
    c.fillStyle = brassGrad(c, x - 46, y - 46, 92, 46, true); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + i / 8 * Math.PI;
      c.strokeStyle = 'rgba(58,40,10,.85)'; c.lineWidth = i % 4 === 0 ? 3 : 1.6;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * 36, y + Math.sin(a) * 36);
      c.lineTo(x + Math.cos(a) * 45, y + Math.sin(a) * 45);
      c.stroke();
    }
    text(c, '01', x - 30, y - 12, 13, '#2E2004', { font: SERIF, weight: 800 });
    text(c, '13', x + 30, y - 12, 13, s.items.master ? '#7E1B26' : 'rgba(46,32,4,.55)', { font: SERIF, weight: 800 });
    const a = lerp(-Math.PI / 2 + .12, pulled === 'roof' ? -Math.PI / 2 + 1.15 : -Math.PI / 2 - 1.15, pulled ? 1 : 0);
    const hx = x + Math.cos(a) * 86, hy = y + Math.sin(a) * 86;
    c.strokeStyle = 'rgba(2,6,8,.6)'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 4, y + 4); c.lineTo(hx + 4, hy + 4); c.stroke();
    c.strokeStyle = '#8A6427'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = '#F2D58A'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 2, y); c.lineTo(hx - 2, hy); c.stroke();
    c.beginPath(); c.arc(hx, hy, 15, 0, 7);
    c.fillStyle = rg(c, hx - 5, hy - 6, 0, 20, [[0, '#FFB3A8'], [.35, '#D63A46'], [.8, '#7E1B26'], [1, '#4A0E16']]);
    c.fill(); c.strokeStyle = 'rgba(40,4,8,.9)'; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.ellipse(hx - 5, hy - 7, 5, 3.4, -.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
    c.beginPath(); c.arc(x, y, 12, 0, 7);
    c.fillStyle = rg(c, x - 4, y - 4, 0, 16, [[0, '#FFE9AE'], [1, '#6B4E1B']]); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 2; c.stroke();
  }

  // ---- Eli Vance, night mechanic ------------------------------------------
  function limb(c, pts, widths, dark, mid, hi) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const pass = (scale, color, dx, dy) => {
      for (let i = 0; i < pts.length - 1; i++) {
        c.strokeStyle = color;
        c.lineWidth = ((widths[i] + widths[i + 1]) / 2) * scale;
        c.beginPath();
        c.moveTo(pts[i][0] + dx, pts[i][1] + dy);
        c.lineTo(pts[i + 1][0] + dx, pts[i + 1][1] + dy);
        c.stroke();
      }
      pts.forEach((p, i) => {
        c.beginPath(); c.arc(p[0] + dx, p[1] + dy, widths[i] / 2 * scale, 0, 7);
        c.fillStyle = color; c.fill();
      });
    };
    pass(1.14, 'rgba(4,10,13,.85)', 2, 4);      // cast edge
    pass(1, dark, 0, 0);
    pass(.82, mid, -2, -3);
    pass(.42, hi, -5, -7);                       // dome light along the top
  }

  function boot(c, x, y, angle, s) {
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(s || 1, s || 1);
    c.fillStyle = lg(c, 0, -22, 0, 14, [[0, '#6E4526'], [.5, '#4A2C16'], [1, '#2A180B']]);
    c.beginPath();
    c.moveTo(-12, -24); c.lineTo(8, -24); c.quadraticCurveTo(10, -8, 16, -2);
    c.quadraticCurveTo(40, 2, 46, 8); c.quadraticCurveTo(48, 14, 40, 15);
    c.lineTo(-12, 15); c.closePath(); c.fill();
    c.fillStyle = '#1C1006'; c.fillRect(-13, 13, 62, 6);
    c.fillRect(-13, 13, 14, 11);
    c.strokeStyle = 'rgba(240,200,150,.75)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(-6 + i * 2, -20 + i * 6); c.lineTo(9 + i * 3, -17 + i * 6); c.stroke();
    }
    c.fillStyle = 'rgba(255,220,180,.28)';
    c.beginPath(); c.ellipse(30, 4, 13, 4.4, .15, 0, 7); c.fill();
    c.restore();
  }

  function hand(c, x, y, angle, grip) {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, 7);
    c.fillStyle = rg(c, -4, -4, 0, 17, [[0, '#E0AA82'], [.6, '#C0855E'], [1, '#8F5C3C']]); c.fill();
    c.strokeStyle = '#A9714B'; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.lineWidth = 6.4 - i * .5;
      const fx = 8 + i * 1.5, fy = -8 + i * 5.4;
      c.beginPath(); c.moveTo(fx - 4, fy);
      if (grip) c.quadraticCurveTo(fx + 9, fy - 2, fx + 7, fy + 8);
      else c.quadraticCurveTo(fx + 10, fy, fx + 17 - Math.abs(i - 1.5) * 3, fy + 3);
      c.stroke();
      c.strokeStyle = '#C0855E';
    }
    c.strokeStyle = 'rgba(90,52,30,.6)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-8, 4); c.quadraticCurveTo(0, 8, 8, 5); c.stroke();
    c.restore();
  }

  function eliHead(c, x, y, t, mood) {
    // mood: 'hurt' | 'free' | 'out'
    const breathe = Math.sin(t * (mood === 'hurt' ? 2.6 : 1.4)) * 1.6;
    y += breathe * .4;
    c.save(); c.translate(x, y); c.rotate(mood === 'hurt' ? .07 : -.02);
    // neck and collar shadow
    c.fillStyle = '#9A6847'; c.fillRect(-10, 22, 22, 22);
    c.fillStyle = 'rgba(60,32,16,.55)'; c.fillRect(-10, 22, 22, 9);
    // skull and jaw, three-quarter toward the player
    c.beginPath();
    c.moveTo(-27, -8);
    c.bezierCurveTo(-29, -34, -12, -46, 4, -46);
    c.bezierCurveTo(24, -46, 32, -30, 30, -8);
    c.bezierCurveTo(29, 8, 24, 22, 14, 30);
    c.bezierCurveTo(4, 37, -8, 36, -16, 28);
    c.bezierCurveTo(-25, 19, -27, 6, -27, -8);
    c.closePath();
    c.fillStyle = lg(c, -28, -40, 32, 34, [[0, '#E4B088'], [.38, '#CE9268'], [.74, '#A9714B'], [1, '#7E5233']]);
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(-27, -8);
    c.bezierCurveTo(-29, -34, -12, -46, 4, -46);
    c.bezierCurveTo(24, -46, 32, -30, 30, -8);
    c.bezierCurveTo(29, 8, 24, 22, 14, 30);
    c.bezierCurveTo(4, 37, -8, 36, -16, 28);
    c.bezierCurveTo(-25, 19, -27, 6, -27, -8);
    c.closePath(); c.clip();
    c.fillStyle = rg(c, -12, -26, 0, 46, [[0, 'rgba(255,224,190,.55)'], [1, 'rgba(255,224,190,0)']]);
    c.fillRect(-34, -50, 76, 92);
    c.fillStyle = lg(c, 8, 0, 34, 0, [[0, 'rgba(70,38,18,0)'], [1, 'rgba(70,38,18,.42)']]);
    c.fillRect(-34, -50, 76, 92);
    // grey stubble along the jaw
    for (let i = 0; i < 150; i++) {
      const a = .15 + jit(i, 1) * 2.6, r = 24 + jit(i, 2) * 9;
      const px = 2 + Math.cos(a + .5) * r * .92, py = 4 + Math.sin(a + .5) * r;
      if (py < 6) continue;
      c.fillStyle = 'rgba(214,214,206,' + (.25 + jit(i, 3) * .5) + ')';
      c.fillRect(px, py, 1.6, 2.4);
    }
    // grime: a mechanic's day on his face
    c.fillStyle = 'rgba(40,30,22,.30)';
    c.beginPath(); c.ellipse(18, 8, 9, 5, .5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-16, -2, 7, 4, -.4, 0, 7); c.fill();
    c.restore();
    // ear
    c.beginPath(); c.ellipse(-26, 2, 6.5, 9.5, .1, 0, 7);
    c.fillStyle = '#B97F57'; c.fill();
    c.beginPath(); c.ellipse(-25, 3, 3.2, 5.6, .1, 0, 7); c.fillStyle = '#8F5C3C'; c.fill();
    // nose, lit on the bridge
    c.beginPath();
    c.moveTo(9, -12); c.quadraticCurveTo(15, 2, 17, 8);
    c.quadraticCurveTo(19, 14, 12, 15); c.quadraticCurveTo(5, 16, 6, 10);
    c.closePath();
    c.fillStyle = lg(c, 4, 0, 20, 0, [[0, 'rgba(120,72,42,.25)'], [.5, 'rgba(240,190,150,.5)'], [1, 'rgba(110,64,36,.6)']]);
    c.fill();
    c.fillStyle = 'rgba(80,44,24,.75)';
    c.beginPath(); c.ellipse(13, 13.5, 3.4, 2.2, .2, 0, 7); c.fill();
    // eyes — on you, because you are the plan
    const blink = (t % 4.7) > 4.55 ? .12 : 1;
    [[-8, -8, 1], [17, -9, .88]].forEach(e => {
      const [ex, ey, sc] = e;
      c.save(); c.translate(ex, ey); c.scale(sc, sc);
      c.beginPath(); c.ellipse(0, 0, 7.4, 4.6 * blink + .6, 0, 0, 7);
      c.fillStyle = '#F2E6D8'; c.fill();
      if (blink > .5) {
        c.beginPath(); c.arc(1.6, .2, 3.6, 0, 7); c.fillStyle = '#3E2A18'; c.fill();
        c.beginPath(); c.arc(1.6, .2, 1.9, 0, 7); c.fillStyle = '#120B06'; c.fill();
        c.beginPath(); c.arc(2.8, -1.2, 1.2, 0, 7); c.fillStyle = '#FFFFFF'; c.fill();
      }
      c.strokeStyle = 'rgba(70,40,20,.9)'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.ellipse(0, -1, 7.6, 4.8, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.strokeStyle = 'rgba(120,74,44,.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(0, 3.4, 6.4, 3.4, 0, .2, Math.PI - .2); c.stroke();
      c.restore();
    });
    // brows: pain pulls them up in the middle
    c.strokeStyle = '#5A4A3C'; c.lineCap = 'round';
    [[-17, mood === 'hurt' ? -15 : -18, -1, mood === 'hurt' ? -20 : -17],
     [9, mood === 'hurt' ? -21 : -18, 25, mood === 'hurt' ? -16 : -19]].forEach(b => {
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(b[0], b[1]);
      c.quadraticCurveTo((b[0] + b[2]) / 2, Math.min(b[1], b[3]) - 3.4, b[2], b[3]);
      c.stroke();
      c.strokeStyle = 'rgba(220,220,212,.8)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(b[0] + 2, b[1] - 2);
      c.quadraticCurveTo((b[0] + b[2]) / 2, Math.min(b[1], b[3]) - 5.4, b[2] - 2, b[3] - 2);
      c.stroke();
      c.strokeStyle = '#5A4A3C';
    });
    // moustache and mouth
    c.fillStyle = '#6E6055';
    c.beginPath();
    c.moveTo(-6, 19);
    c.bezierCurveTo(0, 14, 6, 15, 9, 18);
    c.bezierCurveTo(13, 14, 21, 14, 25, 19);
    c.bezierCurveTo(20, 24, 13, 23, 9, 21.5);
    c.bezierCurveTo(4, 24, -2, 24, -6, 19);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(225,225,218,.65)'; c.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const px = -4 + i * 1.9;
      c.beginPath(); c.moveTo(px, 17.5); c.quadraticCurveTo(px + (i < 8 ? -3 : 3), 20, px + (i < 8 ? -4 : 4), 22.5); c.stroke();
    }
    if (mood === 'hurt') {
      c.beginPath(); c.ellipse(9, 27.5, 8.5, 3.6, .06, 0, 7); c.fillStyle = '#4A1E14'; c.fill();
      c.fillStyle = '#EDE2D0';
      for (let i = 0; i < 5; i++) c.fillRect(2.6 + i * 3.1, 24.6, 2.5, 3.4);
    } else {
      c.strokeStyle = '#6E3A26'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.arc(9, 20, 10, .25 * Math.PI, .78 * Math.PI); c.stroke();
      c.strokeStyle = 'rgba(120,74,44,.6)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-4, 12); c.quadraticCurveTo(-8, 19, -4, 25); c.stroke();
      c.beginPath(); c.moveTo(24, 11); c.quadraticCurveTo(28, 18, 24, 24); c.stroke();
    }
    // bandage across the forehead, already coming loose
    c.save(); c.rotate(-.16);
    rr(c, -30, -38, 66, 13, 5);
    c.fillStyle = lg(c, 0, -38, 0, -25, [[0, '#F4EBD8'], [.6, '#DCC9A8'], [1, '#B49B76']]); c.fill();
    c.strokeStyle = 'rgba(120,96,64,.7)'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(150,124,88,.55)';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-26 + i * 7, -38); c.lineTo(-26 + i * 7, -25); c.stroke(); }
    c.fillStyle = 'rgba(158,36,48,.55)';
    c.beginPath(); c.ellipse(14, -31.5, 7, 4, .2, 0, 7); c.fill();
    c.restore();
    // flat cap, knocked sideways by the fall
    c.save(); c.translate(-2, -40); c.rotate(mood === 'hurt' ? -.13 : -.04);
    c.beginPath();
    c.moveTo(-34, 8);
    c.bezierCurveTo(-36, -12, -18, -24, 2, -25);
    c.bezierCurveTo(24, -26, 36, -14, 35, 4);
    c.quadraticCurveTo(16, -2, 0, 0);
    c.quadraticCurveTo(-18, 2, -34, 8);
    c.closePath();
    c.fillStyle = lg(c, -34, -26, 36, 10, [[0, '#5E5344'], [.4, '#463C30'], [1, '#29211A']]);
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(-34, 8);
    c.bezierCurveTo(-36, -12, -18, -24, 2, -25);
    c.bezierCurveTo(24, -26, 36, -14, 35, 4);
    c.quadraticCurveTo(16, -2, 0, 0);
    c.quadraticCurveTo(-18, 2, -34, 8);
    c.closePath(); c.clip();
    for (let i = -8; i < 10; i++) {
      c.strokeStyle = i % 2 ? 'rgba(200,180,145,.16)' : 'rgba(20,14,8,.3)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(i * 7, -28); c.lineTo(i * 7 - 8, 12); c.stroke();
      c.beginPath(); c.moveTo(-38, i * 5); c.lineTo(40, i * 5 - 6); c.stroke();
    }
    c.fillStyle = rg(c, -12, -20, 0, 42, [[0, 'rgba(255,226,180,.35)'], [1, 'rgba(255,226,180,0)']]);
    c.fillRect(-38, -30, 80, 44);
    c.restore();
    c.beginPath(); c.ellipse(30, 7, 22, 6.5, .12, 0, 7);
    c.fillStyle = lg(c, 8, 0, 52, 12, [[0, '#4A4034'], [1, '#1E1812']]); c.fill();
    c.beginPath(); c.arc(1, -24, 4.6, 0, 7); c.fillStyle = '#33291F'; c.fill();
    c.restore();
    c.restore();
  }

  function toolChest(c, x, y) {
    contactShadow(c, x + 66, y + 128, 84, 13, .55);
    // body in three-quarter: front, top, right cheek
    poly(c, [[x, y + 14], [x + 20, y], [x + 142, y], [x + 122, y + 14]]);
    c.fillStyle = lg(c, x, y, x, y + 16, [[0, '#A03A34'], [1, '#6E211D']]); c.fill();
    poly(c, [[x + 122, y + 14], [x + 142, y], [x + 142, y + 112], [x + 122, y + 126]]);
    c.fillStyle = lg(c, x + 122, y, x + 142, y, [[0, '#5C1B18'], [1, '#38100E']]); c.fill();
    rr(c, x, y + 14, 122, 112, 6);
    c.fillStyle = lg(c, x, y, x + 122, y + 126, [[0, '#8E322C'], [.45, '#73251F'], [1, '#4A1512']]);
    c.fill(); c.strokeStyle = 'rgba(20,4,4,.85)'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 3; i++) {
      const yy = y + 26 + i * 34, open = i === 1 ? 13 : 0;
      rr(c, x + 9, yy, 104, 27, 4);
      c.fillStyle = lg(c, x, yy, x, yy + 27, [[0, '#7E2A24'], [1, '#521916']]); c.fill();
      c.strokeStyle = 'rgba(18,4,4,.8)'; c.lineWidth = 1.6; c.stroke();
      if (open) {
        c.fillStyle = '#24100C'; c.fillRect(x + 12, yy + 2, 98, 9);
        // spanners in the open drawer
        iconWrench(c, x + 44, yy + 4, 34, 1.35);
        iconWrench(c, x + 82, yy + 6, 28, 1.75);
      }
      rr(c, x + 38, yy + 10 + (open ? 6 : 0), 46, 7, 3.5);
      c.fillStyle = lg(c, x, yy, x, yy + 20, [[0, '#D7E2E6'], [.5, '#8B9BA2'], [1, '#4A585F']]); c.fill();
    }
    // lid handle, corner wear, a stencilled name
    c.strokeStyle = '#2E383E'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 42, y + 8); c.quadraticCurveTo(x + 72, y - 14, x + 102, y + 6); c.stroke();
    c.strokeStyle = 'rgba(215,226,230,.8)'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x + 42, y + 6); c.quadraticCurveTo(x + 72, y - 16, x + 102, y + 4); c.stroke();
    text(c, 'E. VANCE', x + 61, y + 20, 11, 'rgba(244,232,207,.92)', { weight: 800, spacing: 2.4 });
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(220,225,228,' + (.1 + jit(i, 2) * .3) + ')';
      c.fillRect(x + jit(i, 1) * 118, y + 16 + jit(i, 3) * 106, 2 + jit(i, 4) * 7, 1.6);
    }
    [[x + 16, y + 128], [x + 106, y + 128]].forEach(p => {
      c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fillStyle = '#141A1E'; c.fill();
      c.beginPath(); c.arc(p[0], p[1], 3.6, 0, 7); c.fillStyle = '#7E8E96'; c.fill();
    });
  }

  /* The fallen gate grille. Pinned: across Eli's shin. Free: shoved flat. */
  function fallenGrille(c, x, y, w, h, angle, flat) {
    c.save(); c.translate(x, y); c.rotate(angle);
    if (flat) c.scale(1, .34);
    c.fillStyle = 'rgba(2,6,8,.5)';
    rr(c, -w / 2 + 5, -h / 2 + 8, w, h, 6); c.fill();
    c.lineCap = 'round';
    const cells = 6, rows = 3;
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 0; r < rows; r++) for (let i = 0; i < cells; i++) {
        const ax = -w / 2 + i * w / cells, bx = -w / 2 + (i + 1) * w / cells;
        const ay = -h / 2 + r * h / rows, by = -h / 2 + (r + 1) * h / rows;
        const seg = pass ? [ax, by, bx, ay] : [ax, ay, bx, by];
        c.strokeStyle = pass ? '#333F46' : '#4C5B63'; c.lineWidth = 6.4;
        c.beginPath(); c.moveTo(seg[0], seg[1]);
        if (r === 1 && i === 3 && pass === 0) c.quadraticCurveTo((seg[0] + seg[2]) / 2 + 9, (seg[1] + seg[3]) / 2 - 12, seg[2], seg[3]);
        else c.lineTo(seg[2], seg[3]);
        c.stroke();
        c.strokeStyle = 'rgba(215,232,238,.65)'; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(seg[0] - 1.4, seg[1] - 1.4); c.lineTo(seg[2] - 1.4, seg[3] - 1.4); c.stroke();
      }
    }
    rr(c, -w / 2, -h / 2, w, h, 6);
    c.strokeStyle = '#222D33'; c.lineWidth = 10; c.stroke();
    rr(c, -w / 2, -h / 2, w, h, 6);
    c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2.6; c.stroke();
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= cells; i++) {
      const px = -w / 2 + i * w / cells, py = -h / 2 + r * h / rows;
      c.beginPath(); c.arc(px, py, 4.4, 0, 7);
      c.fillStyle = rg(c, px - 2, py - 2, 0, 6.4, [[0, '#F6DE9C'], [1, '#5C4214']]); c.fill();
    }
    c.restore();
  }

  function eli(c, s, t, o) {
    o = o || {};
    const free = s.eli !== 'pinned';
    const mood = o.mood || (free ? 'free' : 'hurt');
    const lift = free ? -16 : 0;                 // he sits up once he is out
    const breathe = Math.sin(t * (free ? 1.4 : 2.6)) * 2;
    contactShadow(c, 258, 686, 216, 20, .6);
    toolChest(c, 40, 534);
    // far leg, knee up
    limb(c, [[212, 624], [282, 578], [292, 656]], [40, 34, 24], '#1B2833', '#26384A', '#3A5468');
    boot(c, 288, 668, .04, 1.02);
    // near leg, stretched out to the right — the one under the iron
    limb(c, [[222, 630], [322, 640], [428, 656]], [44, 35, 25], '#1E2D3B', '#2C4256', '#45647E');
    // denim seams, knee wear, cuff
    c.strokeStyle = 'rgba(230,190,130,.7)'; c.lineWidth = 1.8; c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(230, 616); c.quadraticCurveTo(322, 624, 420, 644); c.stroke();
    c.beginPath(); c.moveTo(222, 610); c.quadraticCurveTo(278, 566, 290, 640); c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(200,220,232,.20)';
    c.beginPath(); c.ellipse(322, 634, 20, 9, .1, 0, 7); c.fill();
    c.beginPath(); c.ellipse(282, 574, 16, 9, -.3, 0, 7); c.fill();
    c.save(); c.translate(424, 655); c.rotate(.14);
    c.fillStyle = '#3A5468'; c.fillRect(-9, -15, 15, 30);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-9, -15, 15, 6);
    c.restore();
    boot(c, 438, 664, .1, 1.1);
    if (free) {
      // splint and bandage, tied by you, badly and well enough
      fallenGrille(c, 540, 712, 190, 104, -.05, true);
      c.save(); c.translate(378, 648); c.rotate(.13);
      // two crate slats either side of the shin, ends proud of the bandage
      [-29, 19].forEach(yy => {
        c.fillStyle = lg(c, 0, yy, 0, yy + 13, [[0, '#B98A56'], [.5, '#8A6238'], [1, '#5C3F20']]);
        rr(c, -72, yy, 144, 13, 4); c.fill();
        c.strokeStyle = 'rgba(46,30,12,.8)'; c.lineWidth = 1.6; c.stroke();
        c.strokeStyle = 'rgba(70,48,20,.65)'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(-68, yy + 6); c.lineTo(68, yy + 5); c.stroke();
      });
      for (let i = 0; i < 6; i++) {
        c.save(); c.translate(-52 + i * 21, -2); c.rotate(i % 2 ? .22 : -.22);
        rr(c, -8, -23, 16, 46, 5);
        c.fillStyle = lg(c, -9, 0, 9, 0, [[0, '#C9B48E'], [.38, '#FFF6E2'], [1, '#B49B76']]); c.fill();
        c.strokeStyle = 'rgba(110,90,60,.75)'; c.lineWidth = 1.4; c.stroke();
        c.restore();
      }
      // tied knot on top
      c.strokeStyle = '#FFF6E2'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(6, -28); c.quadraticCurveTo(-8, -44, -20, -38); c.stroke();
      c.beginPath(); c.moveTo(6, -28); c.quadraticCurveTo(20, -46, 32, -36); c.stroke();
      c.restore();
      boot(c, 456, 670, .1, 1.12);
    }
    // supporting arm, palm flat on the marble
    limb(c, [[176, 540 + lift], [150, 596]], [32, 25], '#4E2A1C', '#6E3E28', '#8F5A3A');
    limb(c, [[150, 596], [140, 652]], [19, 15], '#8F5C3C', '#B97F57', '#DCA67C');
    hand(c, 136, 668, 1.25, false);
    // torso: rust plaid shirt under denim overalls
    const shY = 526 + lift + breathe * .5;
    c.beginPath();
    c.moveTo(158, 640);
    c.bezierCurveTo(148, 586, 150, 552, 166, shY + 8);
    c.bezierCurveTo(178, shY - 8, 200, shY - 12, 218, shY - 6);
    c.bezierCurveTo(244, shY + 2, 254, 26 + shY, 252, 566 + lift * .4);
    c.bezierCurveTo(250, 606, 244, 630, 232, 642);
    c.quadraticCurveTo(196, 654, 158, 640);
    c.closePath();
    c.fillStyle = lg(c, 148, shY, 256, 650, [[0, '#96603E'], [.35, '#7A4630'], [.75, '#57301F'], [1, '#3A2013']]);
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(158, 640);
    c.bezierCurveTo(148, 586, 150, 552, 166, shY + 8);
    c.bezierCurveTo(178, shY - 8, 200, shY - 12, 218, shY - 6);
    c.bezierCurveTo(244, shY + 2, 254, 26 + shY, 252, 566 + lift * .4);
    c.bezierCurveTo(250, 606, 244, 630, 232, 642);
    c.quadraticCurveTo(196, 654, 158, 640);
    c.closePath(); c.clip();
    for (let i = 0; i < 12; i++) {          // plaid
      c.strokeStyle = i % 3 === 0 ? 'rgba(240,205,160,.34)' : 'rgba(40,18,10,.34)';
      c.lineWidth = i % 3 === 0 ? 2.4 : 5;
      c.beginPath(); c.moveTo(150 + i * 10, shY - 16); c.quadraticCurveTo(144 + i * 10, 590, 152 + i * 10, 656); c.stroke();
      c.beginPath(); c.moveTo(142, shY + i * 13); c.quadraticCurveTo(200, shY + 8 + i * 13, 260, shY + i * 13); c.stroke();
    }
    c.fillStyle = rg(c, 176, shY + 6, 0, 96, [[0, 'rgba(255,224,180,.34)'], [1, 'rgba(255,224,180,0)']]);
    c.fillRect(140, shY - 20, 130, 190);
    // overalls bib, straps, brass buttons, pencil pocket
    c.beginPath();
    c.moveTo(166, 656); c.lineTo(172, 566 + lift * .5);
    c.quadraticCurveTo(206, 554 + lift * .5, 240, 566 + lift * .5);
    c.lineTo(238, 656); c.closePath();
    c.fillStyle = lg(c, 166, 560, 242, 656, [[0, '#3A5468'], [.5, '#2C4256'], [1, '#1B2833']]);
    c.fill();
    c.strokeStyle = 'rgba(230,190,130,.8)'; c.lineWidth = 1.8; c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(178, 650); c.lineTo(183, 574 + lift * .5);
    c.quadraticCurveTo(206, 564 + lift * .5, 230, 574 + lift * .5); c.lineTo(228, 650); c.stroke();
    c.setLineDash([]);
    [[176, shY + 2, 180, 570 + lift * .5], [234, shY + 6, 232, 570 + lift * .5]].forEach(st => {
      c.strokeStyle = '#2C4256'; c.lineWidth = 15; c.lineCap = 'round';
      c.beginPath(); c.moveTo(st[0], st[1]); c.lineTo(st[2], st[3]); c.stroke();
      c.strokeStyle = 'rgba(140,180,205,.4)'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(st[0] - 3, st[1]); c.lineTo(st[2] - 3, st[3]); c.stroke();
      c.beginPath(); c.arc(st[2], st[3] + 4, 6, 0, 7);
      c.fillStyle = rg(c, st[2] - 2, st[3] + 1, 0, 9, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    });
    rr(c, 190, 592 + lift * .4, 36, 34, 4);
    c.fillStyle = 'rgba(20,34,46,.75)'; c.fill();
    c.strokeStyle = 'rgba(230,190,130,.7)'; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(201, 588 + lift * .4); c.rotate(.1);
    c.fillStyle = '#D4A853'; c.fillRect(-2.4, -16, 4.8, 20);
    c.fillStyle = '#2A2A2A'; poly(c, [[-2.4, -16], [2.4, -16], [0, -22]]); c.fill();
    c.restore();
    // folds where the cloth gives up
    c.strokeStyle = 'rgba(16,26,36,.55)'; c.lineWidth = 3; c.lineCap = 'round';
    [[182, 600, 196, 644], [226, 596, 218, 646], [170, 560, 186, 592]].forEach(f => {
      c.beginPath(); c.moveTo(f[0], f[1] + lift * .4);
      c.quadraticCurveTo((f[0] + f[2]) / 2 + 7, (f[1] + f[3]) / 2, f[2], f[3]); c.stroke();
    });
    c.restore();
    // collar and the top button he never does up
    poly(c, [[182, shY - 6], [204, shY + 16], [196, shY - 12]]);
    c.fillStyle = '#5E3624'; c.fill();
    poly(c, [[228, shY - 2], [206, shY + 16], [214, shY - 12]]);
    c.fillStyle = '#4A2A1A'; c.fill();
    // tool belt
    c.save(); c.translate(204, 642); c.rotate(.03);
    rr(c, -48, -9, 96, 17, 6);
    c.fillStyle = lg(c, 0, -9, 0, 8, [[0, '#6E4A2A'], [1, '#3A2614']]); c.fill();
    rr(c, -12, -8, 24, 15, 3); c.strokeStyle = '#D4A853'; c.lineWidth = 3.4; c.stroke();
    rr(c, 26, 2, 30, 30, 5); c.fillStyle = '#4E3419'; c.fill();
    c.strokeStyle = 'rgba(230,190,130,.6)'; c.lineWidth = 1.4; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    c.restore();
    eliHead(c, 203, 484 + lift + breathe, t, mood);
    // reaching arm: to the iron when pinned, a thumbs-up when out
    if (!free) {
      limb(c, [[238, 540], [288, 592]], [33, 26], '#4E2A1C', '#71422A', '#96603E');
      c.save(); c.translate(292, 596); c.rotate(.9);
      c.fillStyle = '#8A5A3C'; rr(c, -8, -15, 17, 30, 5); c.fill();   // rolled cuff
      c.restore();
      limb(c, [[292, 596], [344, 620]], [18, 15], '#8F5C3C', '#B97F57', '#DCA67C');
      hand(c, 352, 624, .45, true);
      fallenGrille(c, 424, 648, 182, 94, -.14, false);
      // dust and a bent bolt where it landed
      for (let i = 0; i < 18; i++) {
        c.fillStyle = 'rgba(220,205,180,' + (.14 + jit(i, 2) * .3) + ')';
        c.beginPath();
        c.ellipse(330 + jit(i, 1) * 180, 682 + jit(i, 3) * 12, 3 + jit(i, 4) * 9, 2 + jit(i, 5) * 3, 0, 0, 7);
        c.fill();
      }
    } else {
      limb(c, [[238, 526 + lift], [294, 566 + lift]], [33, 26], '#4E2A1C', '#71422A', '#96603E');
      c.save(); c.translate(298, 568 + lift); c.rotate(.7);
      c.fillStyle = '#8A5A3C'; rr(c, -8, -15, 17, 30, 5); c.fill();
      c.restore();
      limb(c, [[298, 568 + lift], [322, 522 + lift]], [18, 15], '#8F5C3C', '#B97F57', '#DCA67C');
      hand(c, 326, 514 + lift, -1.2, true);
      c.strokeStyle = '#C0855E'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(322, 508 + lift); c.lineTo(318, 488 + lift); c.stroke();  // thumb
    }
  }

  function suitcase(c, s, t) {
    const x = 868, y = 606, w = 238, h = 82, dx = 30, dy = -34;
    contactShadow(c, x + w / 2 + 14, y + h + 8, 158, 16, .62);
    if (s.suitcaseOpen) {
      // lid thrown back, lining and a folded shirt inside
      c.save(); c.translate(x + dx, y + dy + 6); c.rotate(-.06);
      rr(c, 0, -92, w - 6, 96, 12);
      c.fillStyle = lg(c, 0, -92, 0, 4, [[0, '#4E2E18'], [1, '#2E1A0C']]); c.fill();
      rr(c, 10, -84, w - 26, 80, 9);
      c.fillStyle = lg(c, 0, -84, 0, 0, [[0, '#C9B48E'], [1, '#97805C']]); c.fill();
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = 'rgba(120,96,64,.4)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(14 + i * 26, -84); c.lineTo(14 + i * 26, -4); c.stroke();
      }
      c.fillStyle = '#7E8E96';
      rr(c, 30, -72, 86, 54, 8); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, 30, -72, 86, 14, 8); c.fill();
      c.strokeStyle = 'rgba(40,54,62,.6)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(73, -72); c.lineTo(73, -18); c.stroke();
      c.restore();
    }
    // top face
    poly(c, [[x, y], [x + dx, y + dy], [x + w + dx, y + dy], [x + w, y]]);
    c.fillStyle = lg(c, x, y + dy, x, y, [[0, '#8A5A34'], [.6, '#74482A'], [1, '#5C3820']]); c.fill();
    if (s.suitcaseOpen) {
      poly(c, [[x + 12, y - 3], [x + dx + 10, y + dy + 5], [x + w + dx - 10, y + dy + 5], [x + w - 12, y - 3]]);
      c.fillStyle = '#2A1A0E'; c.fill();
      poly(c, [[x + 26, y - 4], [x + dx + 30, y + dy + 9], [x + 140, y + dy + 9], [x + 128, y - 4]]);
      c.fillStyle = '#5E6E7A'; c.fill();
      poly(c, [[x + 40, y - 5], [x + dx + 46, y + dy + 11], [x + 126, y + dy + 11], [x + 116, y - 5]]);
      c.fillStyle = '#8FA2AE'; c.fill();
    }
    // right cheek
    poly(c, [[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + dy + h], [x + w, y + h]]);
    c.fillStyle = lg(c, x + w, y, x + w + dx, y, [[0, '#4E2E18'], [1, '#2E1A0C']]); c.fill();
    // front
    rr(c, x, y, w, h, 10);
    c.fillStyle = lg(c, x, y, x + w * .4, y + h, [[0, '#7E5230'], [.4, '#654023'], [1, '#3E2612']]);
    c.fill(); c.strokeStyle = 'rgba(22,12,4,.9)'; c.lineWidth = 2.2; c.stroke();
    c.save(); rr(c, x, y, w, h, 10); c.clip();
    for (let i = 0; i < 130; i++) {          // leather grain and scuffs
      const px = x + jit(i, 1) * w, py = y + jit(i, 2) * h;
      c.strokeStyle = i % 4 ? 'rgba(30,17,7,.28)' : 'rgba(235,195,145,.20)';
      c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(px, py);
      c.quadraticCurveTo(px + 9, py + (jit(i, 3) - .5) * 7, px + 16 + jit(i, 4) * 20, py + (jit(i, 5) - .5) * 9);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,220,175,.13)'; c.fillRect(x, y, w, 12);
    c.fillStyle = lg(c, x, y + h - 26, x, y + h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]);
    c.fillRect(x, y + h - 26, w, 26);
    c.restore();
    // stitching
    c.strokeStyle = 'rgba(240,210,160,.75)'; c.lineWidth = 1.8; c.setLineDash([6, 4]);
    rr(c, x + 8, y + 8, w - 16, h - 16, 8); c.stroke(); c.setLineDash([]);
    // straps over the top and down the front, brass buckles
    [x + 46, x + w - 62].forEach(sx => {
      poly(c, [[sx, y], [sx + dx, y + dy], [sx + dx + 17, y + dy], [sx + 17, y]]);
      c.fillStyle = '#3A2412'; c.fill();
      c.fillStyle = lg(c, sx, y, sx + 17, y, [[0, '#2E1A0C'], [.4, '#54341A'], [1, '#241306']]);
      c.fillRect(sx, y, 17, h);
      c.strokeStyle = 'rgba(240,210,160,.65)'; c.lineWidth = 1.4; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(sx + 3, y + 2); c.lineTo(sx + 3, y + h - 2);
      c.moveTo(sx + 14, y + 2); c.lineTo(sx + 14, y + h - 2); c.stroke(); c.setLineDash([]);
      rr(c, sx - 4, y + 30, 25, 22, 4);
      c.strokeStyle = '#D4A853'; c.lineWidth = 4.4; c.stroke();
      c.strokeStyle = '#F2D58A'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(sx + 8, y + 41); c.lineTo(sx + 19, y + 41); c.stroke();
    });
    // handle, locks, corner caps
    if (!s.suitcaseOpen) {
      c.strokeStyle = '#2E1A0C'; c.lineWidth = 11; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 82, y + dy + 12);
      c.quadraticCurveTo(x + w / 2 + 14, y + dy - 26, x + w - 52, y + dy + 12); c.stroke();
      c.strokeStyle = '#6E4526'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(x + 82, y + dy + 10);
      c.quadraticCurveTo(x + w / 2 + 14, y + dy - 28, x + w - 52, y + dy + 10); c.stroke();
      c.strokeStyle = 'rgba(255,220,175,.55)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(x + 96, y + dy - 6);
      c.quadraticCurveTo(x + w / 2 + 14, y + dy - 30, x + w - 70, y + dy - 6); c.stroke();
    }
    [x + 76, x + w - 92].forEach(lx => {
      brassPlate(c, lx, y - 4, 30, 26, 5);
      c.beginPath(); c.arc(lx + 15, y + 8, 5, 0, 7); c.fillStyle = '#2E2004'; c.fill();
    });
    [[x, y + h - 26, 1], [x + w - 26, y + h - 26, -1]].forEach(p => {
      c.fillStyle = brassGrad(c, p[0], p[1], 26, 26, true);
      poly(c, [[p[0], p[1] + 26], [p[0], p[1] + 6], [p[0] + 26 * p[2] + (p[2] < 0 ? 26 : 0), p[1] + 26]]);
      c.fill();
    });
    // travel stickers
    c.save(); c.translate(x + 96, y + 52); c.rotate(-.09);
    rr(c, -30, -17, 60, 34, 5); c.fillStyle = '#EFE3C4'; c.fill();
    c.strokeStyle = '#9E2430'; c.lineWidth = 2.4; c.stroke();
    text(c, 'HOTEL', 0, -6, 10.5, '#7E1B26', { weight: 800, spacing: 2 });
    text(c, '· 13 ·', 0, 7, 13, '#17383E', { font: SERIF, weight: 800 });
    c.restore();
    c.save(); c.translate(x + 168, y + 62); c.rotate(.14);
    c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fillStyle = '#1F4A50'; c.fill();
    c.strokeStyle = '#D4A853'; c.lineWidth = 2; c.stroke();
    anchor(c, 0, 0, 20, '#F2D58A');
    c.restore();
    // the yellow tag: a question mark until the case is pried
    c.save();
    c.translate(x + w - 26, y + 18); c.rotate(.16 + Math.sin(t * 1.7) * .035);
    c.strokeStyle = 'rgba(240,220,190,.85)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(8, -6, 2, 2); c.stroke();
    rr(c, -25, -4, 52, 68, 7);
    c.fillStyle = lg(c, -25, -4, 27, 64, [[0, '#FFE08A'], [.55, '#F2C33D'], [1, '#C9971F']]); c.fill();
    c.strokeStyle = '#7A5A08'; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.arc(2, 8, 4.4, 0, 7); c.fillStyle = '#7A5A08'; c.fill();
    text(c, s.suitcaseOpen ? String(s.shift.keypad[2]) : '?', 1, 38, 48, '#2E2000',
         { font: SERIF, weight: 800 });
    c.restore();
    if (s.suitcaseOpen) {
      // the room card itself, propped in the clothes
      c.save(); c.translate(x + 188, y - 24); c.rotate(.06);
      rr(c, -40, -58, 80, 82, 7);
      c.fillStyle = lg(c, -40, -58, 40, 24, [[0, '#FFE08A'], [.55, '#F2C33D'], [1, '#D9A91F']]); c.fill();
      c.strokeStyle = '#8A6E34'; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = '#2E2000'; c.fillRect(-40, -58, 80, 17);
      text(c, 'YELLOW', 0, -49, 12, '#FFD34D', { weight: 800, spacing: 2 });
      text(c, String(s.shift.keypad[2]), 0, -6, 64, '#1A1200', { font: SERIF, weight: 800 });
      text(c, 'ROOM CARD', 0, 17, 10.5, '#3A2A02', { weight: 800, spacing: 1.4 });
      c.restore();
    }
    if (!s.items.wrench) {
      c.save();
      c.fillStyle = rg(c, x + 62, y + dy + 16, 0, 62, [[0, 'rgba(255,226,170,.34)'], [1, 'rgba(255,226,170,0)']]);
      c.beginPath(); c.arc(x + 62, y + dy + 16, 62, 0, 7); c.fill();
      c.restore();
      iconWrench(c, x + 62, y + dy + 12, 112, 1.15);
      pill(c, x + 8, y + dy - 42, 108, 28, 'rgba(6,16,19,.95)', '#F2D58A');
      text(c, 'WRENCH', x + 62, y + dy - 27, 15, '#FFFFFF', { weight: 800, spacing: 2 });
    }
  }

  function sconce(c, x, y, s, t, alarm) {
    const fl = .9 + Math.sin(t * 11 + x) * .05 + (alarm ? Math.sin(t * 31) * .18 : 0);
    c.fillStyle = rg(c, x, y, 0, 150 * s,
      [[0, 'rgba(255,214,150,' + .5 * fl + ')'], [.5, 'rgba(255,190,110,' + .16 * fl + ')'], [1, 'rgba(255,190,110,0)']]);
    c.beginPath(); c.arc(x, y, 150 * s, 0, 7); c.fill();
    c.save(); c.translate(x, y); c.scale(s, s);
    brassPlate(c, -9, -6, 18, 58, 8);
    c.strokeStyle = '#8A6427'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 34); c.quadraticCurveTo(26, 30, 24, 6); c.stroke();
    // frosted deco shade, stepped
    [[30, 8], [24, -6], [16, -19]].forEach((st, i) => {
      const w = st[0], yy = st[1];
      c.beginPath();
      c.moveTo(24 - w, yy + 12); c.quadraticCurveTo(24 - w * .8, yy - 6, 24, yy - 8);
      c.quadraticCurveTo(24 + w * .8, yy - 6, 24 + w, yy + 12);
      c.closePath();
      c.fillStyle = lg(c, 24 - w, yy, 24 + w, yy,
        [[0, '#C9A06A'], [.35, '#FFE9BE'], [.55, '#FFF6DC'], [1, '#A87E4E']]);
      c.globalAlpha = .92 - i * .06; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(122,88,31,.8)'; c.lineWidth = 1.6; c.stroke();
    });
    c.strokeStyle = 'rgba(160,120,60,.55)'; c.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(24 + i * 4, -26); c.quadraticCurveTo(24 + i * 8, -6, 24 + i * 9, 18); c.stroke();
    }
    c.restore();
  }

  // ---- the car -------------------------------------------------------------
  const BACK = { x0: 252, x1: 1028, y0: 138, y1: 548 };
  const GATE = { x: 512, y: 206, w: 256, h: 342 };

  const HOTSPOTS = {
    mirror:   { x: 284, y: 170, w: 158, h: 158, label: 'CRACKED MIRROR' },
    dial:     { x: 288, y: 380, w: 174, h: 166, label: 'LOCK 1 · BRASS DIAL' },
    crown:    { x: 596, y: 140, w: 88, h: 66, label: 'CROWN CREST' },
    bell:     { x: 770, y: 158, w: 58, h: 92, label: 'SERVICE BELL' },
    carpet:   { x: 552, y: 556, w: 176, h: 92, label: 'ANCHOR CARPET' },
    gate:     { x: 512, y: 206, w: 256, h: 342, label: 'LOCK 3 · SCISSOR GATE' },
    panel:    { x: 824, y: 196, w: 172, h: 346, label: 'LOCK 2 · KEYPAD' },
    lever:    { x: 752, y: 410, w: 92, h: 116, label: 'DRIVE LEVER' },
    eli:      { x: 60, y: 436, w: 420, h: 262, label: 'ELI VANCE · MECHANIC' },
    suitcase: { x: 862, y: 548, w: 282, h: 148, label: 'SUITCASE' },
    phone:    { x: 1066, y: 250, w: 150, h: 190, label: 'PHONE BOX' },
    intercom: { x: 58, y: 238, w: 138, h: 168, label: 'INTERCOM' },
    uv:       { x: 432, y: 586, w: 120, h: 100, label: 'UV TORCH' },
  };

  function cabin(c, s, o) {
    o = o || {};
    const t = o.t || 0, alarm = s.cables <= 1 && !s.ending;
    const gateOpen = o.gateOpen || 0;
    const B = BACK;
    const ceil = plane([-30, 30], [1310, 30], [B.x1, B.y0], [B.x0, B.y0]);
    const floor = plane([B.x0, B.y1], [B.x1, B.y1], [1340, 760], [-60, 760]);
    const wallL = plane([-30, 30], [B.x0, B.y0], [B.x0, B.y1], [-60, 760]);
    const wallR = plane([B.x1, B.y0], [1310, 30], [1340, 760], [B.x1, B.y1]);

    // ---- ceiling: frosted glass in brass ribs, sunburst dome
    quad(c, ceil, 0, 0, 1, 1);
    c.fillStyle = lg(c, 0, 30, 0, B.y0, [[0, '#0C1B20'], [1, '#173037']]); c.fill();
    for (let i = 0; i < 7; i++) {
      quad(c, ceil, i / 7 + .012, .08, (i + 1) / 7 - .012, .94);
      const warm = 1 - Math.abs(i - 3) / 4.4;
      c.fillStyle = 'rgba(' + (196 + warm * 50 | 0) + ',' + (168 + warm * 44 | 0) + ',' + (118 + warm * 30 | 0) + ',' + (.34 + warm * .5) + ')';
      c.fill();
      c.strokeStyle = 'rgba(212,168,83,.75)'; c.lineWidth = 2.4; c.stroke();
    }
    for (let i = 0; i <= 7; i++) {
      const a = ceil(i / 7, 0), b = ceil(i / 7, 1);
      c.strokeStyle = '#6B4E1B'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      c.strokeStyle = 'rgba(246,222,156,.8)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(a[0] - 2, a[1]); c.lineTo(b[0] - 2, b[1]); c.stroke();
    }
    // dome
    const domeY = 96;
    c.fillStyle = rg(c, 640, domeY, 0, 330, [[0, 'rgba(255,228,180,.62)'], [.45, 'rgba(255,214,150,.20)'], [1, 'rgba(255,214,150,0)']]);
    c.beginPath(); c.ellipse(640, domeY + 16, 330, 130, 0, 0, 7); c.fill();
    [[196, 44], [158, 36], [116, 28], [72, 20]].forEach((r, i) => {
      c.beginPath(); c.ellipse(640, domeY, r[0], r[1], 0, 0, 7);
      c.fillStyle = ['#8A6427', '#E8CF9A', '#F6E3B4', '#FFF3D2'][i];
      c.fill();
      c.strokeStyle = 'rgba(122,88,31,.9)'; c.lineWidth = 2; c.stroke();
    });
    c.save();
    c.beginPath(); c.ellipse(640, domeY, 158, 36, 0, 0, 7); c.clip();
    for (let i = -14; i <= 14; i++) {
      c.strokeStyle = 'rgba(160,120,60,.55)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(640, domeY);
      c.lineTo(640 + Math.sin(i * .22) * 190, domeY + Math.cos(i * .22) * 46);
      c.stroke();
    }
    c.fillStyle = rg(c, 640, domeY, 0, 150, [[0, 'rgba(255,250,230,.95)'], [1, 'rgba(255,230,180,0)']]);
    c.fillRect(470, domeY - 46, 340, 92);
    c.restore();
    c.beginPath(); c.ellipse(640, domeY + 6, 26, 10, 0, 0, 7);
    c.fillStyle = rg(c, 632, domeY, 0, 30, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    if (alarm) {   // emergency lamp takes over the ceiling
      const p = .55 + Math.sin(t * 5.2) * .45;
      c.fillStyle = rg(c, 640, 120, 0, 620, [[0, 'rgba(255,52,44,' + .42 * p + ')'], [1, 'rgba(255,52,44,0)']]);
      c.beginPath(); c.arc(640, 120, 620, 0, 7); c.fill();
    }

    // ---- side walls: teal panels, mahogany below, brass chair rail
    [[wallL, 1], [wallR, -1]].forEach(pair => {
      const m = pair[0], d = pair[1];
      quad(c, m, 0, 0, 1, 1);
      c.fillStyle = lg(c, d > 0 ? -30 : 1310, 0, d > 0 ? B.x0 : B.x1, 0,
        [[0, '#0E2227'], [.55, '#17383E'], [1, '#1C4249']]);
      c.fill();
      c.save(); quad(c, m, 0, 0, 1, .62); c.clip();
      wallpaper(c, d > 0 ? -60 : 1000, 20, 360, 500, 'rgba(0,0,0,0)');
      c.restore();
      // raised panels
      for (let i = 0; i < 3; i++) {
        const u0 = .06 + i * .32, u1 = u0 + .26;
        quad(c, m, u0, .1, u1, .58);
        c.fillStyle = 'rgba(8,20,24,.55)'; c.fill();
        c.strokeStyle = 'rgba(212,168,83,.55)'; c.lineWidth = 2.4; c.stroke();
        quad(c, m, u0 + .022, .135, u1 - .022, .545);
        c.strokeStyle = 'rgba(212,168,83,.28)'; c.lineWidth = 1.4; c.stroke();
        quad(c, m, u0, .68, u1, .95);
        c.fillStyle = 'rgba(20,10,4,.5)'; c.fill();
        c.strokeStyle = 'rgba(212,168,83,.4)'; c.lineWidth = 2; c.stroke();
      }
      quad(c, m, 0, .62, 1, 1);
      c.fillStyle = lg(c, 0, 430, 0, 760, [[0, '#54301B'], [.5, '#3E2212'], [1, '#241206']]);
      c.fill();
      c.save(); quad(c, m, 0, .62, 1, 1); c.clip();
      for (let i = 0; i < 44; i++) {
        c.strokeStyle = i % 3 ? 'rgba(24,11,4,.4)' : 'rgba(170,110,66,.24)';
        c.lineWidth = 1.6;
        const a = m(i / 44, .62), b = m(i / 44 + (jit(i, 2) - .5) * .02, 1);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
      c.restore();
      // chair rail and skirting in brass
      [[.605, .632], [.965, .995]].forEach(band => {
        quad(c, m, 0, band[0], 1, band[1]);
        c.fillStyle = lg(c, 0, 440, 0, 470, [[0, '#F2D58A'], [.45, '#B98F3E'], [1, '#6B4E1B']]);
        c.fill();
      });
      quad(c, m, 0, 0, 1, .045);
      c.fillStyle = '#6B4E1B'; c.fill();
      // corner shade where wall meets back
      quad(c, m, d > 0 ? .9 : 0, 0, d > 0 ? 1 : .1, 1);
      c.fillStyle = 'rgba(3,8,10,.38)'; c.fill();
    });

    // intercom on the left wall — the building, listening
    withPlane(c, wallL, .30, .24, .72, .56, 150, 190, () => {
      rr(c, 4, 6, 142, 182, 14); c.fillStyle = 'rgba(2,6,8,.55)'; c.fill();
      rr(c, 0, 0, 142, 182, 14);
      c.fillStyle = lg(c, 0, 0, 142, 182, [[0, '#2B4A50'], [.5, '#173037'], [1, '#0C1B20']]); c.fill();
      c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 3; c.stroke();
      brassPlate(c, 16, 14, 110, 30, 7);
      text(c, 'INTERCOM', 71, 30, 16, '#2E2004', { weight: 800, spacing: 2.4 });
      // speaker grille
      c.beginPath(); c.arc(71, 96, 44, 0, 7); c.fillStyle = '#08161A'; c.fill();
      c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 2.6; c.stroke();
      c.save(); c.beginPath(); c.arc(71, 96, 42, 0, 7); c.clip();
      for (let r = -6; r <= 6; r++) for (let k = -6; k <= 6; k++) {
        const px = 71 + k * 7.4 + (r % 2) * 3.7, py = 96 + r * 7;
        c.beginPath(); c.arc(px, py, 2.5, 0, 7);
        c.fillStyle = (r + k) % 3 ? '#22383F' : '#38565E'; c.fill();
      }
      c.fillStyle = rg(c, 52, 72, 0, 70, [[0, 'rgba(210,240,245,.28)'], [1, 'rgba(210,240,245,0)']]);
      c.fillRect(24, 48, 96, 96);
      c.restore();
      const live = .6 + Math.sin(t * 3.4) * .4;
      c.fillStyle = rg(c, 34, 160, 0, 30, [[0, 'rgba(255,70,58,' + .8 * live + ')'], [1, 'rgba(255,70,58,0)']]);
      c.beginPath(); c.arc(34, 160, 30, 0, 7); c.fill();
      c.beginPath(); c.arc(34, 160, 8, 0, 7); c.fillStyle = '#FF6A5E'; c.fill();
      c.strokeStyle = '#4A0E0A'; c.lineWidth = 2; c.stroke();
      text(c, 'NIGHT DESK', 88, 154, 13, P.cream, { weight: 800, spacing: 1.4 });
      text(c, 'LISTENING', 88, 170, 11, '#FFB3A8', { weight: 800, spacing: 2 });
    });

    // phone box on the right wall — master passcard behind live rail
    withPlane(c, wallR, .26, .22, .70, .58, 160, 210, () => {
      rr(c, 6, 8, 152, 200, 12); c.fillStyle = 'rgba(2,6,8,.6)'; c.fill();
      rr(c, 0, 0, 152, 200, 12);
      c.fillStyle = lg(c, 0, 0, 152, 200, [[0, '#6E1D24'], [.45, '#52141B'], [1, '#2E0B10']]); c.fill();
      c.strokeStyle = 'rgba(212,168,83,.9)'; c.lineWidth = 3; c.stroke();
      rr(c, 10, 10, 132, 180, 9); c.strokeStyle = 'rgba(212,168,83,.4)'; c.lineWidth = 1.6; c.stroke();
      brassPlate(c, 22, 16, 108, 30, 7);
      text(c, 'TELEPHONE', 76, 32, 15, '#2E2004', { weight: 800, spacing: 2 });
      if (s.items.master) {
        rr(c, 18, 56, 116, 96, 8); c.fillStyle = '#0A0508'; c.fill();
        // torn rail, live ends, scorch
        c.strokeStyle = '#FF7A4D'; c.lineWidth = 3.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(24, 96); c.lineTo(64, 88); c.moveTo(92, 104); c.lineTo(130, 96); c.stroke();
        c.fillStyle = rg(c, 78, 96, 0, 58, [[0, 'rgba(255,120,60,.55)'], [1, 'rgba(255,120,60,0)']]);
        c.beginPath(); c.arc(78, 96, 58, 0, 7); c.fill();
        for (let i = 0; i < 20; i++) {
          c.fillStyle = 'rgba(10,6,4,' + (.3 + jit(i, 2) * .5) + ')';
          c.beginPath();
          c.ellipse(40 + jit(i, 1) * 80, 60 + jit(i, 3) * 80, 4 + jit(i, 4) * 13, 3 + jit(i, 5) * 7, jit(i, 6) * 3, 0, 7);
          c.fill();
        }
        text(c, 'RAIL TORN', 76, 172, 13, '#FFB3A8', { weight: 800, spacing: 2 });
      } else {
        // glass door, handset, rotary, and a gold card glinting behind
        rr(c, 18, 56, 116, 100, 8);
        c.fillStyle = lg(c, 18, 56, 134, 156, [[0, '#2E4A50'], [.5, '#16282E'], [1, '#0E1E24']]); c.fill();
        c.strokeStyle = 'rgba(212,168,83,.7)'; c.lineWidth = 2.4; c.stroke();
        c.save(); rr(c, 18, 56, 116, 100, 8); c.clip();
        iconCard(c, 104, 132, 56, true);
        c.fillStyle = rg(c, 104, 132, 0, 52, [[0, 'rgba(255,220,140,.4)'], [1, 'rgba(255,220,140,0)']]);
        c.beginPath(); c.arc(104, 132, 52, 0, 7); c.fill();
        // bakelite handset on its cradle
        c.strokeStyle = '#10151A'; c.lineWidth = 13; c.lineCap = 'round';
        c.beginPath(); c.moveTo(38, 74); c.quadraticCurveTo(28, 106, 38, 138); c.stroke();
        c.strokeStyle = 'rgba(200,225,235,.5)'; c.lineWidth = 3.4;
        c.beginPath(); c.moveTo(34, 78); c.quadraticCurveTo(25, 106, 34, 134); c.stroke();
        [[38, 70], [38, 142]].forEach(p => {
          c.beginPath(); c.ellipse(p[0], p[1], 13, 10, 0, 0, 7);
          c.fillStyle = lg(c, p[0] - 13, p[1], p[0] + 13, p[1], [[0, '#39464E'], [.4, '#141D22'], [1, '#080D10']]);
          c.fill();
        });
        c.strokeStyle = 'rgba(16,21,26,.95)'; c.lineWidth = 3;
        c.beginPath();
        for (let k = 0; k <= 26; k++) {
          const px = 44 + Math.sin(k * 1.7) * 7, py = 146 + k * 1.4;
          k ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.stroke();
        // rotary dial
        c.beginPath(); c.arc(88, 92, 27, 0, 7);
        c.fillStyle = rg(c, 80, 84, 0, 34, [[0, '#E9D9B4'], [.7, '#B49B76'], [1, '#7A6440']]); c.fill();
        c.strokeStyle = '#4A3A1E'; c.lineWidth = 2; c.stroke();
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + .4;
          c.beginPath(); c.arc(88 + Math.cos(a) * 19, 92 + Math.sin(a) * 19, 5.4, 0, 7);
          c.fillStyle = '#1A1408'; c.fill();
        }
        c.beginPath(); c.arc(88, 92, 10, 0, 7); c.fillStyle = '#EFE3C4'; c.fill();
        text(c, '13', 88, 93, 12, '#7E1B26', { font: SERIF, weight: 800 });
        c.fillStyle = lg(c, 18, 56, 100, 156, [[0, 'rgba(215,245,248,.30)'], [.45, 'rgba(215,245,248,.04)'], [1, 'rgba(215,245,248,0)']]);
        c.fillRect(18, 56, 116, 100);
        c.restore();
        text(c, 'STAFF ONLY', 76, 172, 13, P.cream, { weight: 800, spacing: 2.4 });
        text(c, 'LIVE RAIL', 76, 188, 11, '#FFB3A8', { weight: 800, spacing: 2.4 });
      }
    });

    sconce(c, 228, 196, .92, t, alarm);
    sconce(c, 1004, 196, .85, t + 2, alarm);

    // ---- back wall
    c.fillStyle = lg(c, 0, B.y0, 0, B.y1, [[0, '#1E434B'], [.5, '#17383E'], [1, '#10262C']]);
    c.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
    wallpaper(c, B.x0, B.y0, B.x1 - B.x0, 300, 'rgba(0,0,0,0)');
    // wainscot
    wood(c, B.x0, 452, B.x1 - B.x0, B.y1 - 452, 4, true);
    c.fillStyle = lg(c, 0, 444, 0, 460, [[0, '#F2D58A'], [.45, '#B98F3E'], [1, '#6B4E1B']]);
    c.fillRect(B.x0, 444, B.x1 - B.x0, 9);
    for (let i = 0; i < 6; i++) {
      const px = B.x0 + 18 + i * 128;
      if (px > 470 && px < 800) continue;
      rr(c, px, 470, 104, 62, 6);
      c.fillStyle = 'rgba(20,10,4,.42)'; c.fill();
      c.strokeStyle = 'rgba(212,168,83,.45)'; c.lineWidth = 2; c.stroke();
      rr(c, px + 7, 477, 90, 48, 4);
      c.strokeStyle = 'rgba(212,168,83,.22)'; c.lineWidth = 1.2; c.stroke();
    }
    // cornice with a dentil course
    c.fillStyle = lg(c, 0, B.y0, 0, B.y0 + 26, [[0, '#F2D58A'], [.4, '#C99B44'], [1, '#6B4E1B']]);
    c.fillRect(B.x0 - 6, B.y0, B.x1 - B.x0 + 12, 15);
    for (let x = B.x0; x < B.x1; x += 18) {
      c.fillStyle = '#8A6427'; c.fillRect(x + 2, B.y0 + 15, 10, 9);
      c.fillStyle = 'rgba(255,240,190,.65)'; c.fillRect(x + 2, B.y0 + 15, 10, 2.4);
    }
    // pilasters
    [B.x0, 472, 782, B.x1 - 26].forEach(px => {
      c.fillStyle = lg(c, px, 0, px + 26, 0, [[0, '#0C1E22'], [.3, '#2B565E'], [.55, '#3A6A70'], [1, '#0C1E22']]);
      c.fillRect(px, B.y0 + 24, 26, B.y1 - B.y0 - 24);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = 'rgba(4,12,15,.55)'; c.fillRect(px + 4 + i * 6, B.y0 + 54, 2.4, B.y1 - B.y0 - 96);
        c.fillStyle = 'rgba(180,230,228,.16)'; c.fillRect(px + 6.4 + i * 6, B.y0 + 54, 1.4, B.y1 - B.y0 - 96);
      }
      c.fillStyle = brassGrad(c, px - 4, B.y0 + 24, 34, 30, true);
      poly(c, [[px - 4, B.y0 + 54], [px + 2, B.y0 + 24], [px + 24, B.y0 + 24], [px + 30, B.y0 + 54]]); c.fill();
      c.fillStyle = brassGrad(c, px - 4, B.y1 - 34, 34, 34, true);
      c.fillRect(px - 4, B.y1 - 34, 34, 34);
    });
    // warm pools from the sconces and dome on the back wall
    [[330, 250, 300], [950, 250, 300], [640, 180, 420]].forEach(g => {
      c.fillStyle = rg(c, g[0], g[1], 0, g[2], [[0, 'rgba(255,218,160,.17)'], [1, 'rgba(255,218,160,0)']]);
      c.beginPath(); c.arc(g[0], g[1], g[2], 0, 7); c.fill();
    });

    // ---- gate opening: shaft or destination, then iron
    const G = GATE;
    c.fillStyle = '#04090C';
    c.fillRect(G.x - 14, 158, G.w + 28, B.y1 - 158);
    if (gateOpen > .02 && o.dest) beyondGate(c, o.dest, G.x - 10, 162, G.w + 20, B.y1 - 162, t);
    else shaftThroat(c, s, G.x - 10, 162, G.w + 20, B.y1 - 162, t);
    // transom: sunburst grille over the gate, crown medallion in the middle
    c.save();
    c.beginPath(); c.rect(G.x - 10, 158, G.w + 20, 52); c.clip();
    c.fillStyle = 'rgba(6,13,17,.72)'; c.fillRect(G.x - 10, 158, G.w + 20, 52);
    for (let i = -16; i <= 16; i++) {
      c.strokeStyle = i % 2 ? '#A87E34' : '#E8C470'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(640, 214);
      c.lineTo(640 + Math.sin(i * .115) * 230, 214 - Math.cos(i * .115) * 74);
      c.stroke();
    }
    [30, 52].forEach(r => {
      c.strokeStyle = 'rgba(212,168,83,.85)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(640, 214, r * 2.5, r, 0, Math.PI, 0); c.stroke();
    });
    c.restore();
    c.fillStyle = brassGrad(c, G.x - 16, 152, G.w + 32, 12, true);
    c.fillRect(G.x - 16, 152, G.w + 32, 11);
    c.fillRect(G.x - 16, 204, G.w + 32, 9);
    [G.x - 16, G.x + G.w + 6].forEach(px => {
      c.fillStyle = lg(c, px, 0, px + 10, 0, [[0, '#6B4E1B'], [.4, '#F2D58A'], [1, '#7A581F']]);
      c.fillRect(px, 152, 10, B.y1 - 152);
    });
    scissorGate(c, G.x, G.y, G.w, G.h, gateOpen, s, t);
    // crown medallion — first dial digit
    c.beginPath(); c.arc(640, 184, 33, 0, 7);
    c.fillStyle = rg(c, 628, 170, 0, 44, [[0, '#FFE9AE'], [.55, '#D4A853'], [1, '#6B4E1B']]); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 2.4; c.stroke();
    c.beginPath(); c.arc(640, 184, 26.5, 0, 7);
    c.fillStyle = rg(c, 640, 184, 2, 28, [[0, '#1E434B'], [1, '#0C1E22']]); c.fill();
    c.strokeStyle = 'rgba(246,222,156,.7)'; c.lineWidth = 1.4; c.stroke();
    crown(c, 640, 172, 34, '#F2D58A');
    text(c, String(s.shift.dial[0]), 640, 198, 24, '#FFFFFF', { font: SERIF, weight: 800 });
    // threshold plate, polished by ninety years of shoes
    c.fillStyle = lg(c, 0, B.y1 - 6, 0, B.y1 + 14, [[0, '#8A6427'], [.4, '#F2D58A'], [1, '#6B4E1B']]);
    c.fillRect(G.x - 18, B.y1 - 5, G.w + 36, 13);
    lockBadge(c, G.x - 34, G.y + 30, 3, s.locks[2], s.locks[2] ? 'LOCK 3 OPEN' : 'LOCK 3 · DUAL KEY');

    // service bell on the right pilaster — second dial digit
    c.strokeStyle = '#6B4E1B'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(796, 162); c.quadraticCurveTo(796, 182, 792, 192); c.stroke();
    c.beginPath(); c.arc(796, 160, 9, 0, 7);
    c.fillStyle = rg(c, 792, 156, 0, 12, [[0, '#FFE9AE'], [1, '#7A581F']]); c.fill();
    c.save(); c.translate(792, 192); c.rotate(Math.sin(t * (alarm ? 7 : 1.2)) * (alarm ? .16 : .035));
    bellIcon(c, 0, 22, 66);
    c.restore();
    brassPlate(c, 772, 238, 42, 34, 7);
    text(c, String(s.shift.dial[1]), 793, 256, 26, '#2E2004', { font: SERIF, weight: 800 });

    mirror(c, s, t);
    safeDial(c, s, t, o.dialValue || 0);
    controlPanel(c, s, t, o.keyEntry);
    lever(c, s, t, o.leverPulled);

    // ---- floor: checker marble, reflections, the anchor carpet
    const cols = 12, rows = 7;
    for (let r = 0; r < rows; r++) {
      const v0 = Math.pow(r / rows, 1.75), v1 = Math.pow((r + 1) / rows, 1.75);
      for (let col = 0; col < cols; col++) {
        quad(c, floor, col / cols, v0, (col + 1) / cols, v1);
        const dark = (r + col) % 2;
        const shade = .62 + v0 * .38;
        c.fillStyle = dark
          ? 'rgb(' + (22 * shade + 8 | 0) + ',' + (38 * shade + 8 | 0) + ',' + (42 * shade + 8 | 0) + ')'
          : 'rgb(' + (206 * shade | 0) + ',' + (190 * shade | 0) + ',' + (158 * shade | 0) + ')';
        c.fill();
        c.strokeStyle = 'rgba(6,12,14,.65)'; c.lineWidth = 1.6; c.stroke();
      }
    }
    c.save(); quad(c, floor, 0, 0, 1, 1); c.clip();
    for (let i = 0; i < 90; i++) {          // marble veining
      const p = floor(jit(i, 1), Math.pow(jit(i, 2), 1.4));
      c.strokeStyle = i % 3 ? 'rgba(90,100,104,.28)' : 'rgba(190,170,130,.3)';
      c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(p[0], p[1]);
      c.bezierCurveTo(p[0] + 26, p[1] + 4, p[0] + 44, p[1] - 6, p[0] + 78 + jit(i, 3) * 60, p[1] + 8);
      c.stroke();
    }
    // sconce and gate light smeared down the polish
    [[190, 'rgba(255,214,150,'], [640, alarm ? 'rgba(255,70,58,' : 'rgba(190,225,235,'], [1090, 'rgba(255,214,150,']].forEach(L => {
      c.fillStyle = lg(c, 0, B.y1, 0, 760, [[0, L[1] + '.34)'], [1, L[1] + '0)']]);
      poly(c, [[L[0] - 26, B.y1], [L[0] + 26, B.y1], [L[0] + 96, 760], [L[0] - 96, 760]]);
      c.fill();
    });
    if (gateOpen > .02) {
      c.fillStyle = lg(c, 0, B.y1, 0, 760, [[0, 'rgba(255,232,190,.66)'], [1, 'rgba(255,232,190,0)']]);
      poly(c, [[530, B.y1], [750, B.y1], [900, 760], [380, 760]]); c.fill();
    }
    c.restore();
    // carpet
    quad(c, floor, .375, .015, .625, .82);
    c.fillStyle = '#4A0E16'; c.fill();
    quad(c, floor, .39, .03, .61, .80);
    c.fillStyle = lg(c, 0, B.y1, 0, 730, [[0, '#6E1620'], [.6, '#84202C'], [1, '#5C121C']]); c.fill();
    c.strokeStyle = 'rgba(242,213,138,.9)'; c.lineWidth = 3;
    [.39, .61].forEach(u => {
      const a = floor(u, .03), b = floor(u, .80);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    });
    [.415, .585].forEach(u => {
      const a = floor(u, .05), b = floor(u, .78);
      c.strokeStyle = 'rgba(242,213,138,.45)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    });
    for (let i = 0; i < 9; i++) {           // border diamonds
      const v = .07 + Math.pow(i / 8, 1.5) * .68;
      [.402, .598].forEach(u => {
        const p = floor(u, v), sz = 4 + v * 9;
        c.fillStyle = 'rgba(242,213,138,.85)';
        poly(c, [[p[0], p[1] - sz * .5], [p[0] + sz, p[1]], [p[0], p[1] + sz * .5], [p[0] - sz, p[1]]]);
        c.fill();
      });
    }
    // Anchor medallion — third dial digit. The disc lies in the carpet's
    // perspective, but the woven glyphs are only mildly foreshortened, the
    // way a rug pattern reads to someone standing over it: anchor and digit
    // stay legible at screenshot size, and the whole medallion (558-642)
    // sits clear of the title button below it.
    const am = floor(.5, .245);
    c.save(); c.translate(am[0], am[1]); c.scale(1, .49);
    c.beginPath(); c.arc(0, 5, 88, 0, 7); c.fillStyle = 'rgba(20,3,7,.55)'; c.fill();
    c.beginPath(); c.arc(0, 0, 86, 0, 7); c.fillStyle = '#4A0C15'; c.fill();
    c.strokeStyle = '#F2D58A'; c.lineWidth = 5.5; c.stroke();
    c.beginPath(); c.arc(0, 0, 74, 0, 7); c.fillStyle = '#5E1220'; c.fill();
    c.strokeStyle = 'rgba(242,213,138,.65)'; c.lineWidth = 2.4; c.stroke();
    for (let i = 0; i < 28; i++) {
      const a2 = i / 28 * Math.PI * 2;
      c.fillStyle = 'rgba(242,213,138,.9)';
      c.beginPath(); c.arc(Math.cos(a2) * 80, Math.sin(a2) * 80, 3.2, 0, 7); c.fill();
    }
    c.restore();
    c.save(); c.translate(am[0], am[1]); c.scale(1, .8);
    anchor(c, -33, 3, 72, '#2E060C');
    anchor(c, -35, 0, 72, '#F6DE9C');
    text(c, String(s.shift.dial[2]), 36, 2, 60, '#FFFFFF',
         { font: SERIF, weight: 800, stroke: 7, strokeColor: '#2E060C' });
    c.restore();
    // wear: the pale path to the gate
    c.fillStyle = rg(c, 640, 660, 0, 190, [[0, 'rgba(235,215,190,.13)'], [1, 'rgba(235,215,190,0)']]);
    c.beginPath(); c.ellipse(640, 660, 190, 56, 0, 0, 7); c.fill();

    // ---- foreground people and things
    eli(c, s, t, o);
    if (!s.items.uv) {
      // Eli's torch, still on: violet pool on the marble, named, impossible to miss
      // dropped in front of the fallen grille, left of the carpet,
      // never over the medallion — drawn after Eli so the grille cannot hide it
      contactShadow(c, 472, 666, 48, 9, .55);
      c.fillStyle = rg(c, 472, 644, 0, 84, [[0, 'rgba(155,107,255,.55)'], [1, 'rgba(155,107,255,0)']]);
      c.beginPath(); c.arc(472, 644, 84, 0, 7); c.fill();
      c.save(); c.translate(472, 644); c.rotate(1.1); c.translate(-472, -644);
      iconUV(c, 472, 644, 94, true);
      c.restore();
      pill(c, 434, 588, 112, 28, 'rgba(24,10,48,.96)', '#B98CFF');
      text(c, 'UV TORCH', 490, 603, 15, '#FFFFFF', { weight: 800, spacing: 1.6 });
    }
    suitcase(c, s, t);

    // dust in the dome light, always falling
    c.fillStyle = 'rgba(255,232,196,.5)';
    for (let i = 0; i < 40; i++) {
      const px = 120 + jit(i, 1) * 1040 + Math.sin(t * .5 + i) * 12;
      const py = 110 + ((jit(i, 2) * 560 + t * (7 + jit(i, 3) * 12)) % 560);
      c.globalAlpha = .12 + jit(i, 4) * .4;
      c.beginPath(); c.arc(px, py, .9 + jit(i, 5) * 1.6, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (alarm) {
      const p = .5 + Math.sin(t * 5.2) * .5;
      c.fillStyle = 'rgba(200,30,26,' + (.05 + p * .09) + ')';
      c.fillRect(-60, 20, 1400, 760);
    }
    // vignette that belongs to the room, not the screen
    c.fillStyle = rg(c, 640, 410, 360, 900, [[0, 'rgba(2,6,8,0)'], [1, 'rgba(2,6,8,.5)']]);
    c.fillRect(-60, 20, 1400, 760);
  }

  /* Sparks: a burst with gravity and tails, simulated by the caller. */
  function drawSparks(c, sparks) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    sparks.forEach(p => {
      const a = clamp(p.life, 0, 1), w = p.w || 1;
      // a tail is a few milliseconds of travel, capped — never a long streak
      const sp = Math.hypot(p.vx, p.vy) || 1, k = Math.min(.034, 20 / sp);
      const tx = p.x - p.vx * k, ty = p.y - p.vy * k;
      const g = c.createLinearGradient(p.x, p.y, tx, ty);
      g.addColorStop(0, 'rgba(255,' + (205 + a * 35 | 0) + ',150,' + (.4 + a * .6) + ')');
      g.addColorStop(1, 'rgba(255,110,40,0)');
      c.strokeStyle = g;
      c.lineWidth = (2.4 * a + .6) * w;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(tx, ty);
      c.stroke();
      c.fillStyle = 'rgba(255,244,210,' + (.35 + a * .65) + ')';
      c.beginPath(); c.arc(p.x, p.y, (1.1 * a + .3) * w, 0, 7); c.fill();
    });
    c.restore();
  }

  /* The HUD cable diagram: sheave, three ropes, the car at its true tilt,
     the brake shoe, the pit. Small, and it tells the whole story. */
  function cableDiagram(c, s, x, y, w, h, t) {
    const cx = x + w / 2;
    c.save();
    rr(c, x, y, w, h, 9); c.clip();
    c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#12242A'], [.7, '#0A171C'], [1, '#050B0E']]);
    c.fillRect(x, y, w, h);
    // shaft walls and floor ticks
    [x + 12, x + w - 12].forEach(px => {
      c.fillStyle = '#22383F'; c.fillRect(px - 2.4, y, 4.8, h);
      c.fillStyle = 'rgba(190,225,230,.5)'; c.fillRect(px - .8, y, 1.6, h);
    });
    for (let f = 0; f <= 6; f++) {
      const yy = y + 8 + f * (h - 16) / 6;
      c.strokeStyle = 'rgba(180,215,220,.28)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x + 12, yy); c.lineTo(x + 24, yy);
      c.moveTo(x + w - 24, yy); c.lineTo(x + w - 12, yy); c.stroke();
    }
    // sheave
    const sy = y + 13;
    c.beginPath(); c.arc(cx, sy, 12, 0, 7);
    c.fillStyle = rg(c, cx - 4, sy - 4, 0, 16, [[0, '#FFE9AE'], [.6, '#B98F3E'], [1, '#5C4214']]); c.fill();
    c.strokeStyle = '#3A2A08'; c.lineWidth = 1.8; c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + .3;
      c.strokeStyle = 'rgba(58,40,10,.85)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(cx, sy); c.lineTo(cx + Math.cos(a) * 11, sy + Math.sin(a) * 11); c.stroke();
    }
    c.beginPath(); c.arc(cx, sy, 3.6, 0, 7); c.fillStyle = '#2E2004'; c.fill();
    // car, tilted for real
    const tilt = Car13Logic.TILT[s.cables] * Math.PI / 180;
    const carY = y + h - 26, carW = 82, carH = 30;
    const anchors = [-30, 0, 30].map(dx => {
      const px = cx + dx * Math.cos(tilt), py = carY - carH / 2 + dx * Math.sin(tilt);
      return [px, py];
    });
    anchors.forEach((p, i) => {
      const whole = s.cables === 3 || (s.cables === 2 && i < 2) || (s.cables === 1 && i === 1);
      const topX = cx + (i - 1) * 8;
      if (whole) {
        c.strokeStyle = s.cables === 1 ? '#FFD34D' : '#C7D6DC'; c.lineWidth = s.cables === 1 ? 4.2 : 3.4;
        c.beginPath(); c.moveTo(topX, sy + 8); c.lineTo(p[0], p[1]); c.stroke();
      } else {
        c.strokeStyle = '#FF6A5E'; c.lineWidth = 2.2; c.lineCap = 'round';
        const sway = Math.sin(t * 2 + i * 2.2) * 4;
        c.beginPath(); c.moveTo(topX, sy + 8);
        c.quadraticCurveTo(topX + sway, sy + 26, topX + sway + (i - 1) * 9, sy + 34);
        c.stroke();
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.moveTo(topX + sway + (i - 1) * 9, sy + 34);
          c.lineTo(topX + sway + (i - 1) * 9 + (k - 1.5) * 4.4, sy + 42);
          c.stroke();
        }
        // the stub still bolted to the car
        c.strokeStyle = 'rgba(255,106,94,.8)';
        c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + 6, p[1] - 8, p[0] + 2, p[1] - 13); c.stroke();
      }
    });
    c.save(); c.translate(cx, carY); c.rotate(tilt);
    rr(c, -carW / 2, -carH / 2, carW, carH, 4);
    c.fillStyle = lg(c, 0, -carH / 2, 0, carH / 2, [[0, '#2B565E'], [1, '#12262C']]); c.fill();
    c.strokeStyle = '#D4A853'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(212,168,83,.75)'; c.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(i * 8 - 6, carH / 2 - 3); c.lineTo(i * 8 + 6, -carH / 2 + 3); c.stroke();
      c.beginPath(); c.moveTo(i * 8 - 6, -carH / 2 + 3); c.lineTo(i * 8 + 6, carH / 2 - 3); c.stroke();
    }
    c.fillStyle = 'rgba(255,228,180,.9)';
    c.beginPath(); c.ellipse(0, -carH / 2 + 5, 13, 3.4, 0, 0, 7); c.fill();
    // brake shoes biting the rails
    [-1, 1].forEach(d => {
      c.fillStyle = s.timeLeft < 45 ? '#FF5A52' : '#D4A853';
      poly(c, [[d * carW / 2, 2], [d * (carW / 2 + 9), 7], [d * carW / 2, 12]]);
      c.fill();
    });
    c.restore();
    // pit lamp
    c.beginPath(); c.arc(cx + 30, y + h - 6, 3, 0, 7);
    c.fillStyle = 'rgba(255,90,82,' + (.6 + Math.sin(t * 2.2) * .4) + ')'; c.fill();
    c.restore();
    rr(c, x, y, w, h, 9); c.strokeStyle = 'rgba(212,168,83,.8)'; c.lineWidth = 1.8; c.stroke();
  }

  return { P, SERIF, SANS, lerp, clamp, jit, rr, poly, lg, rg, plane, quad, text, wrap,
           contactShadow, brassGrad, brassPlate, wood, panel, pill, crown, anchor, bellIcon,
           iconWrench, iconUV, iconKey, iconCard, shaftBackdrop, cabin, dialFace, lockBadge,
           drawSparks, cableDiagram, eliHead, decoCorner, HOTSPOTS, GATE, BACK };
})();

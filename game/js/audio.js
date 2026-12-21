'use strict';
/* CAR 13 — every sound is synthesised here: cable hum, dial ticks, the
   snap, the gate. No samples, no library music. The ambient bed is a
   low shaft drone with a slow breathing filter and an occasional distant
   rail tick, kept well under the effects. */

const Car13Audio = (() => {
  let ctx = null, master = null, muted = false, ambientOn = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    return true;
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0004, t + a + d);
  }

  function tone(freq, type, peak, dur, when, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    env(g, t, 0.008, peak, dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.1);
  }

  function noise(peak, dur, freq, q, when, type) {
    if (!ensure()) return;
    const t = ctx.currentTime + (when || 0);
    const n = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.22 * w) / 1.22; ch[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
    f.frequency.value = freq; f.Q.value = q || 0.9;
    const g = ctx.createGain(); env(g, t, 0.005, peak, dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  const fx = {
    tick()    { noise(0.16, 0.05, 3200, 6); tone(1900, 'square', 0.03, 0.04); },
    clunk()   { noise(0.4, 0.16, 220, 1.2); tone(82, 'sine', 0.5, 0.28, 0, 55); },
    pickup()  { tone(660, 'triangle', 0.16, 0.12); tone(990, 'triangle', 0.14, 0.18, 0.07); },
    beep(d)   { tone(520 + (d || 0) * 55, 'square', 0.07, 0.11); },
    deny()    { tone(160, 'sawtooth', 0.14, 0.22); tone(151, 'sawtooth', 0.14, 0.26, 0.02); },
    latch()   { noise(0.35, 0.08, 1400, 3); tone(240, 'triangle', 0.3, 0.2, 0.03, 180);
                [523, 659, 784].forEach((f, i) => tone(f, 'triangle', 0.13, 0.5, 0.1 + i * 0.09)); },
    bell()    { [1568, 2093, 2637].forEach((f, i) => tone(f, 'sine', 0.16 - i * 0.04, 1.6)); },
    uv()      { tone(2400, 'sine', 0.05, 0.35, 0, 3100); noise(0.05, 0.3, 7000, 0.7, 0, 'highpass'); },
    pry()     { noise(0.3, 0.3, 600, 1.5); tone(140, 'sawtooth', 0.1, 0.3, 0, 90); fx.clunk(); },
    phone()   { for (let i = 0; i < 2; i++) { tone(1245, 'square', 0.05, 0.09, i * 0.22); tone(1245, 'square', 0.05, 0.09, i * 0.22 + 0.11); } },
    snap() {  // the sound the whole game is about
      noise(0.9, 0.12, 4200, 0.6, 0, 'highpass');
      tone(2200, 'sawtooth', 0.22, 0.5, 0, 240);            // parting steel
      tone(3100, 'sawtooth', 0.1, 0.38, 0.02, 380);
      noise(0.7, 0.7, 160, 0.8, 0.05, 'lowpass');            // the car dropping
      tone(64, 'sine', 0.8, 1.1, 0.05, 38);
      for (let i = 0; i < 7; i++) noise(0.2, 0.05, 2600 + i * 300, 5, 0.12 + i * 0.07); // sparks, rattling gate
      fx.alarm();
    },
    alarm()   { for (let i = 0; i < 3; i++) tone(880, 'square', 0.06, 0.16, 0.25 + i * 0.24); },
    gate() {  // scissor iron folding open, then the bell
      for (let i = 0; i < 14; i++) noise(0.13, 0.06, 1100 + (i % 5) * 260, 4, i * 0.075);
      noise(0.3, 1.1, 480, 0.8, 0, 'bandpass');
      setTimeout(() => fx.bell(), 1150);
    },
    lever()   { noise(0.3, 0.2, 500, 2); tone(120, 'triangle', 0.35, 0.4, 0.08, 80); },
    plunge() {
      noise(0.8, 2.4, 900, 0.5, 0, 'bandpass');
      tone(300, 'sawtooth', 0.16, 2.2, 0, 40);
      tone(58, 'sine', 0.9, 2.6, 0.4, 28);
      for (let i = 0; i < 10; i++) noise(0.18, 0.06, 1800 + i * 200, 4, i * 0.16);
    },
    rescue()  { noise(0.35, 0.5, 700, 1.2); tone(196, 'triangle', 0.2, 0.6, 0.15, 147);
                [392, 523].forEach((f, i) => tone(f, 'triangle', 0.11, 0.7, 0.4 + i * 0.12)); },
    chord()   { [262, 330, 392, 523].forEach((f, i) => tone(f, 'triangle', 0.12, 1.8, i * 0.13)); },
  };

  function ambient() {
    if (ambientOn || !ensure()) return;
    ambientOn = true;
    const t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.055, t + 2.5);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    [55, 55.6, 110.4, 165].forEach((fr, i) => {
      const o = ctx.createOscillator(); o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = fr;
      const og = ctx.createGain(); og.gain.value = [0.7, 0.5, 0.22, 0.07][i];
      o.connect(og); og.connect(f); o.start();
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 70;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    f.connect(g); g.connect(master);
    // a cable singing far above, now and then
    (function sing() {
      setTimeout(() => { if (!muted) tone(1180 + Math.random() * 500, 'sine', 0.018, 2.4, 0, 1050); sing(); },
                 7000 + Math.random() * 9000);
    })();
  }

  return {
    fx, ambient, ensure,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.9; return muted; },
    get muted() { return muted; },
  };
})();

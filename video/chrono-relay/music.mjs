// music.mjs — procedural, deterministic 130 s soundtrack for Chrono-Relay
// (no samples, no models, no npm)
// Output: out/chrono-relay-bgm.wav (48 kHz stereo 16-bit PCM, exactly 130.000 s)
// Run:    node music.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'chrono-relay-bgm.wav');
const SR = 48000, DUR = 130, NS = SR * DUR, TAU = Math.PI * 2;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const dry = [new Float32Array(NS), new Float32Array(NS)];
const wet = [new Float32Array(NS), new Float32Array(NS)];
const panGains = (pan) => { const p = clamp(pan, -1, 1); const a = (p + 1) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };

// keep the mix calm and speech-free: pads carry the bed, everything else is sparse
const TRIM = { bell: 0.58, pluck: 0.60, tick: 0.46, boom: 0.66, sweep: 0.52 };

function addPad(t0, t1, midis, amp, o = {}){
  const att = o.att ?? 0.8, rel = o.rel ?? 0.9, cut = o.cut ?? 1100, send = o.send ?? 0.35;
  const dur = (t1 - t0) + rel, i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const coeff = 1 - Math.exp(-TAU * cut / SR);
  const dets = [-4, 3];
  for(const m of midis){
    const f0 = mtof(m);
    for(const dc of dets){
      const f = f0 * Math.pow(2, dc / 1200);
      const pan = clamp((m - 60) / 40 * 0.7 + (dc > 0 ? 0.18 : -0.18), -0.7, 0.7);
      const [gl, gr] = panGains(pan);
      let ph = 0.13, lp1 = 0, lp2 = 0;
      for(let i = 0; i < n; i++){
        const t = i / SR;
        let e;
        if(t < att) e = t / att;
        else if(t < (t1 - t0)) e = 1;
        else e = clamp(1 - (t - (t1 - t0)) / rel, 0, 1);
        e = e * e * (3 - 2 * e);
        ph += f / SR; if(ph >= 1) ph -= 1;
        const saw = 2 * ph - 1;
        lp1 += coeff * (saw - lp1); lp2 += coeff * (lp1 - lp2);
        const v = amp * e * lp2 * 0.62 / (midis.length * dets.length);
        const idx = i0 + i; if(idx >= NS) break;
        dry[0][idx] += v * gl; dry[1][idx] += v * gr;
        wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
      }
    }
  }
}

function addPluck(t0, midi, amp, o = {}){
  const dec = o.decay ?? 0.30, dur = dec * 5, send = o.send ?? 0.25, pan = o.pan ?? 0, att = 0.006;
  const f = mtof(midi), [gl, gr] = panGains(pan);
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const e = (t < att ? t / att : 1) * Math.exp(-t / dec);
    const s = Math.sin(TAU * f * t) + 0.30 * Math.sin(TAU * 2 * f * t) * Math.exp(-t / (dec * 0.5)) + 0.12 * Math.sin(TAU * 3 * f * t) * Math.exp(-t / (dec * 0.25));
    const v = amp * TRIM.pluck * e * s;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

function addBell(t0, midi, amp, o = {}){
  const dec = o.decay ?? 0.55, dur = o.dur ?? Math.max(1.2, dec * 5), send = o.send ?? 0.45, pan = o.pan ?? 0;
  const f = mtof(midi - 19), [gl, gr] = panGains(pan);
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  let ph = 0;
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const att = t < 0.010 ? t / 0.010 : 1;
    const e = att * Math.exp(-t / dec);
    const glide = 1 + 0.05 * Math.exp(-t / 0.030);
    ph += TAU * f * glide / SR;
    const s = Math.sin(ph)
      + 0.20 * Math.sin(2 * ph) * Math.exp(-t / (dec * 0.18))
      + 0.05 * Math.sin(3 * ph) * Math.exp(-t / (dec * 0.08));
    const v = amp * TRIM.bell * 0.62 * e * s;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

function addTick(t0, amp, o = {}){
  const f = (o.f ?? 2300) * 0.28, dec = o.decay ?? 0.05, pan = o.pan ?? 0, send = o.send ?? 0.15;
  const dur = dec * 7, [gl, gr] = panGains(pan);
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const rnd = mulberry32(Math.round(t0 * 1000) | 0);
  let prev = 0, ph = 0;
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const att = t < 0.005 ? t / 0.005 : 1;
    const e = att * Math.exp(-t / dec);
    const x = rnd() * 2 - 1, hp = x - prev; prev = x;
    ph += TAU * f / SR;
    const s = Math.sin(ph)
      + 0.16 * Math.sin(2 * ph) * Math.exp(-t / (dec * 0.30))
      + 0.07 * hp * Math.exp(-t / (dec * 0.25));
    const v = amp * TRIM.tick * 0.95 * e * s;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

function addBoom(t0, amp, o = {}){
  const hi = o.hi ?? 66, lo = o.lo ?? 40, dec = o.dec ?? 0.40, send = o.send ?? 0.12;
  const dur = dec * 5, i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const rnd = mulberry32(777 + Math.round(t0 * 100));
  let ph = 0, lp = 0;
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const f = lo + (hi - lo) * Math.exp(-t / 0.085);
    ph += f / SR;
    const e = Math.min(1, t / 0.006) * Math.exp(-t / dec);
    const nz = rnd() * 2 - 1; lp += 0.02 * (nz - lp);
    const v = amp * TRIM.boom * 0.6 * e * (Math.sin(TAU * ph) + 0.5 * lp);
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v; dry[1][idx] += v;
    wet[0][idx] += v * send; wet[1][idx] += v * send;
  }
}

function addNoiseSweep(t0, dur, amp, o = {}){
  const kind = o.kind ?? 'whoosh';
  const f0 = o.f0 ?? 600, f1 = o.f1 ?? 2400;
  const panA = o.panFrom ?? 0, panB = o.panTo ?? 0, send = o.send ?? 0.4;
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const rnd = mulberry32(9000 + Math.round(t0 * 1000));
  let lp1 = 0, lp2 = 0;
  for(let i = 0; i < n; i++){
    const t = i / SR, u = t / dur;
    const cut = f0 * Math.pow(f1 / f0, clamp(u, 0, 1));
    const coeff = 1 - Math.exp(-TAU * cut / SR);
    const x = rnd() * 2 - 1;
    lp1 += coeff * (x - lp1); lp2 += coeff * (lp1 - lp2);
    let e;
    if(kind === 'whoosh') e = smooth(0, 0.30, u) * (1 - smooth(0.55, 1.0, u));
    else if(kind === 'riser') e = Math.pow(clamp(u, 0, 1), 2.6) * (1 - smooth(0.94, 1.0, u));
    else e = smooth(0, 0.35, u) * (1 - smooth(0.65, 1.0, u));
    const pan = panA + (panB - panA) * clamp(u, 0, 1);
    const [gl, gr] = panGains(pan);
    const v = amp * TRIM.sweep * e * lp2 * 0.8;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

// ---------- score ----------
// A minor / C major; pulse = 0.75 s (80 BPM), eighth = 0.375 s.
// 7 chapters: C0 0-6, C1 6-17, C2 17-40, C3 40-61, C4 61-87, C5 87-110, C6 110-130.
const pads = [
  [0.00, 4.60, [45,52,59,64,71], 0.095, { att: 0.12, rel: 0.8, cut: 1050 }],
  [4.40, 10.20, [41,48,57,64,67], 0.088, { att: 0.5, rel: 0.7, cut: 980 }],
  [10.00, 16.60, [45,52,60,64,67], 0.086, { att: 0.4, rel: 0.6, cut: 1080 }],
  [16.40, 23.20, [43,50,59,64,69], 0.088, { att: 0.35, rel: 0.6, cut: 1100 }],
  [23.00, 30.80, [48,55,64,67,72], 0.088, { att: 0.3, rel: 0.5, cut: 1200 }],
  [30.60, 38.80, [45,52,57,64,69], 0.088, { att: 0.3, rel: 0.5, cut: 1150 }],
  [38.60, 44.60, [43,50,59,64,69], 0.086, { att: 0.3, rel: 0.5, cut: 1180 }],
  [44.40, 52.80, [48,55,64,67,72], 0.088, { att: 0.3, rel: 0.5, cut: 1250 }],
  [52.60, 61.00, [43,50,59,62,67], 0.086, { att: 0.3, rel: 0.5, cut: 1200 }],
  [60.80, 69.80, [45,52,60,64,67], 0.088, { att: 0.3, rel: 0.5, cut: 1150 }],
  [69.60, 80.30, [50,57,62,65,69], 0.090, { att: 0.3, rel: 0.5, cut: 1200 }],
  [80.10, 88.30, [45,52,60,64,67], 0.090, { att: 0.3, rel: 0.5, cut: 1150 }],
  [88.10, 102.80, [43,50,57,62,65], 0.088, { att: 0.3, rel: 0.5, cut: 1180 }],
  [102.60, 113.30, [48,55,64,67,72], 0.090, { att: 0.3, rel: 0.6, cut: 1200 }],
  [113.10, 123.80, [50,57,62,65,69], 0.090, { att: 0.3, rel: 0.6, cut: 1200 }],
  [123.60, 130.20, [45,52,60,64,71], 0.094, { att: 0.4, rel: 1.6, cut: 1150 }]
];
for(const [a, b, notes, amp, o] of pads) addPad(a, b, notes, amp, o);

// bass plucks
const bass = [];
const addBassBar = (from, to, rootFn, hi, lo) => {
  for(let k = 0; from + 1.5 * k < to; k++){ const t = from + 1.5 * k; bass.push([t, rootFn(t), k % 2 === 0 ? hi : lo]); }
};
addBassBar(0.00, 4.20, () => 45, 0.060, 0.046);
addBassBar(6.00, 16.20, (t) => ([45,41,43,48][Math.floor((t - 6.0) / 1.5) % 4]), 0.070, 0.050);
addBassBar(17.00, 39.00, (t) => ([48,45,41,43][Math.floor((t - 17.0) / 1.5) % 4]), 0.072, 0.052);
addBassBar(40.00, 60.20, (t) => ([45,48,41,43][Math.floor((t - 40.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(61.00, 86.20, (t) => ([45,48,41,43][Math.floor((t - 61.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(87.00, 109.20, (t) => ([43,45,48,41][Math.floor((t - 87.0) / 1.5) % 4]), 0.070, 0.050);
addBassBar(110.00, 123.40, (t) => ([50,48,45,43][Math.floor((t - 110.0) / 1.5) % 4]), 0.074, 0.054);
for(const [t, m, a] of bass) addPluck(t, m, a * 0.5, { decay: 0.34, send: 0.22 });

// ---------- C0 accents (0-6) ----------
addBoom(0.10, 0.15, { hi: 74, lo: 46, dec: 0.30 });
addBell(0.12, 76, 0.050, { decay: 0.75, pan: -0.18 });
addBell(0.62, 81, 0.044, { decay: 0.72, pan: 0.18 });
addBell(1.12, 84, 0.040, { decay: 0.70, pan: 0 });
addNoiseSweep(0.02, 0.55, 0.030, { kind: 'whoosh', f0: 380, f1: 1600, panFrom: -0.3, panTo: 0.3 });
[[2.30, 76, -0.2], [3.50, 81, 0.2], [4.70, 84, -0.1]].forEach(([t, m, p]) => addBell(t, m, 0.032, { decay: 0.60, pan: p }));
addNoiseSweep(5.40, 0.52, 0.060, { kind: 'riser', f0: 420, f1: 3600, panFrom: -0.3, panTo: 0.3 });
addBoom(6.00, 0.13, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C1 accents (6-17): 12 language cards ----------
const appear = [6.5,7.2,7.9,9.0,9.7,10.4,11.4,12.1,12.8,13.5,14.5,15.3];
const cardScale = [69,72,74,76,77,79,81,84,86,88,89,91];
appear.forEach(function(t, i){
  addBell(t, cardScale[i % cardScale.length], 0.030, { decay: 0.52, pan: i % 2 ? 0.22 : -0.22 });
  if(i % 3 === 2) addTick(t + 0.002, 0.008, { f: 2200, decay: 0.014, pan: 0 });
});
addNoiseSweep(16.00, 0.45, 0.032, { kind: 'whoosh', f0: 700, f1: 1900, panFrom: -0.25, panTo: 0.25 });
addBell(16.15, 84, 0.044, { decay: 0.75, pan: 0 });
addNoiseSweep(16.30, 0.55, 0.060, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.25, panTo: 0.25 });
addBoom(17.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C2 accents (17-40): insert-language lead-in (QR.rb facts, compression, 4 steps) ----------
addNoiseSweep(17.10, 0.45, 0.040, { kind: 'whoosh', f0: 700, f1: 2200, panFrom: -0.3, panTo: 0.3 });
addBell(17.25, 72, 0.034, { decay: 0.55, pan: -0.2 });
const factNotes = [74,76,79,81];
const factTimes = [17.45,17.75,18.05,18.35];
factTimes.forEach(function(t, i){
  addBell(t, factNotes[i], 0.026, { decay: 0.46, pan: i % 2 ? 0.18 : -0.18 });
});
addBell(21.85, 84, 0.042, { decay: 0.72, pan: 0 });
const stepNotes = [74,76,79,84];
for(let i = 0; i < 4; i++){
  const t = 25.9 + i * 0.85;
  addBell(t, stepNotes[i], 0.030, { decay: 0.54, pan: i % 2 ? 0.20 : -0.20 });
  addTick(t + 0.002, 0.008, { f: 2200 + i * 90, decay: 0.014, pan: i % 2 ? 0.24 : -0.24 });
}
addNoiseSweep(35.00, 0.40, 0.034, { kind: 'whoosh', f0: 650, f1: 2100, panFrom: -0.25, panTo: 0.25 });
addBell(35.20, 79, 0.038, { decay: 0.66, pan: 0.14 });
addBell(36.60, 76, 0.026, { decay: 0.56, pan: -0.16 });
addNoiseSweep(39.35, 0.62, 0.065, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(40.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C3 accents (40-61): comparison table A-E ----------
addNoiseSweep(40.10, 0.45, 0.040, { kind: 'whoosh', f0: 700, f1: 2200, panFrom: -0.3, panTo: 0.3 });
const schemeNotes = [72,74,76,79,81];
for(let i = 0; i < 5; i++){
  const t = 40.45 + i * 0.55;
  addBell(t, schemeNotes[i], 0.026, { decay: 0.46, pan: i % 2 ? 0.18 : -0.18 });
  addTick(t + 0.002, 0.007, { f: 2100 + i * 80, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(43.65, 84, 0.042, { decay: 0.72, pan: 0 });
addBell(46.20, 72, 0.030, { decay: 0.58, pan: -0.16 });
addNoiseSweep(49.45, 0.40, 0.030, { kind: 'whoosh', f0: 650, f1: 1800, panFrom: -0.2, panTo: 0.2 });
addBell(49.55, 76, 0.030, { decay: 0.60, pan: 0.16 });
addBell(53.50, 79, 0.028, { decay: 0.56, pan: -0.14 });
addBell(57.00, 72, 0.028, { decay: 0.56, pan: 0.14 });
addNoiseSweep(60.35, 0.62, 0.065, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(61.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C4 accents (61-87): Q-free mechanism + nesting ladder ----------
addNoiseSweep(61.10, 0.45, 0.040, { kind: 'whoosh', f0: 700, f1: 2200, panFrom: -0.3, panTo: 0.3 });
addBell(61.45, 72, 0.034, { decay: 0.55, pan: -0.2 });
for(let k = 0; k < 12; k++){
  addTick(61.3 + k * 0.66 + 0.002, 0.006, { f: 2200 + (k % 4) * 90, decay: 0.012, pan: k % 2 ? 0.22 : -0.22 });
}
addBell(63.00, 79, 0.028, { decay: 0.52, pan: 0.14 });
addBell(66.00, 76, 0.026, { decay: 0.52, pan: -0.14 });
addBell(69.50, 81, 0.030, { decay: 0.60, pan: 0.12 });
addNoiseSweep(72.25, 0.55, 0.060, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.2, panTo: 0.2 });
addBoom(73.00, 0.11, { hi: 64, lo: 40, dec: 0.36 });
const ladderNotes = [88,84,81,79,76,74,72,71,69,67,64,60];
for(let i = 0; i < 12; i++){
  const t = 73.0 + i * 0.55;
  addTick(t + 0.002, 0.009 + 0.006 * (i / 11), { f: 2200 + (i % 4) * 100, decay: 0.015, pan: i % 2 ? 0.24 : -0.24 });
  if(i % 2 === 0) addPluck(t + 0.01, ladderNotes[i], 0.024, { decay: 0.28, pan: i % 2 ? 0.20 : -0.20 });
}
addBell(79.30, 72, 0.036, { decay: 0.72, pan: 0 });
addBell(82.00, 76, 0.030, { decay: 0.60, pan: 0.18 });
addBell(84.50, 81, 0.028, { decay: 0.58, pan: -0.16 });
addNoiseSweep(86.30, 0.62, 0.065, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(87.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C5 accents (87-110): 12 measured rows + close ----------
addNoiseSweep(87.10, 0.45, 0.040, { kind: 'whoosh', f0: 700, f1: 2200, panFrom: -0.3, panTo: 0.3 });
for(let i = 0; i < 12; i++){
  addTick(87.55 + i * 0.16, 0.008, { f: 2200 + (i % 3) * 120, decay: 0.014, pan: i % 2 ? 0.24 : -0.24 });
}
addBell(87.55, 72, 0.032, { decay: 0.55, pan: -0.18 });
addBell(89.40, 79, 0.034, { decay: 0.62, pan: 0.18 });
addBell(90.40, 84, 0.040, { decay: 0.68, pan: 0 });
addBell(93.00, 76, 0.032, { decay: 0.58, pan: -0.18 });
addBell(96.50, 81, 0.034, { decay: 0.62, pan: 0.18 });
addBell(100.00, 72, 0.030, { decay: 0.58, pan: -0.16 });
addBell(104.00, 76, 0.030, { decay: 0.60, pan: 0.16 });
addNoiseSweep(109.30, 0.68, 0.065, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(110.00, 0.13, { hi: 64, lo: 40, dec: 0.40 });

// ---------- C6 accents (110-130): media teaser + end credits ----------
addNoiseSweep(110.20, 1.8, 0.036, { kind: 'air', f0: 300, f1: 1500, panFrom: -0.4, panTo: 0.4 });
const mediaBells = [[111.0, 72, -0.22], [111.2, 76, -0.08], [111.4, 79, 0.08], [111.6, 84, 0.22]];
for(const [t, m, p] of mediaBells) addBell(t, m, 0.036, { decay: 0.60, pan: p });
addNoiseSweep(111.95, 0.50, 0.036, { kind: 'whoosh', f0: 600, f1: 2000, panFrom: -0.25, panTo: 0.25 });
addBell(112.35, 76, 0.040, { decay: 0.75, pan: -0.15 });
addBell(114.20, 81, 0.030, { decay: 0.60, pan: 0.15 });
addNoiseSweep(119.30, 0.70, 0.055, { kind: 'riser', f0: 420, f1: 3600, panFrom: -0.2, panTo: 0.2 });
addBoom(120.00, 0.12, { hi: 66, lo: 41, dec: 0.42 });
const endBells = [[120.35, 76, 0.050, -0.22], [122.35, 81, 0.046, 0.20], [124.55, 84, 0.044, -0.16], [126.75, 79, 0.038, 0.18], [128.45, 76, 0.032, 0.10]];
for(const [t, m, a, p] of endBells) addBell(t, m, a, { decay: 0.85, pan: p });

// ---------- reverb (Schroeder: 4 combs + 2 allpass per channel) ----------
function reverb(chan, spread){
  const combs = [1694, 1760, 1623, 1548].map((d) => d + spread);
  const aps = [245 + spread, 605 + spread];
  const out = new Float32Array(NS);
  for(const d of combs){
    const buf = new Float32Array(d); let idx = 0, filt = 0;
    const fb = 0.83, damp = 0.26;
    for(let n = 0; n < NS; n++){
      const y = buf[idx];
      filt = y * (1 - damp) + filt * damp;
      buf[idx] = chan[n] + filt * fb;
      out[n] += y;
      if(++idx >= d) idx = 0;
    }
  }
  for(const d of aps){
    const buf = new Float32Array(d); let idx = 0;
    for(let n = 0; n < NS; n++){
      const b = buf[idx];
      const y = -out[n] + b;
      buf[idx] = out[n] + b * 0.5;
      out[n] = y;
      if(++idx >= d) idx = 0;
    }
  }
  return out;
}
const rvL = reverb(wet[0], 0), rvR = reverb(wet[1], 23);
const WET = 0.22;

// ---------- master: high-pass 25 Hz, fades, normalize, WAV ----------
const hpA = 1 / (1 + TAU * 25 / SR);
const outL = new Float32Array(NS), outR = new Float32Array(NS);
let peak = 0, prevInL = 0, prevInR = 0, hpL = 0, hpR = 0;
for(let i = 0; i < NS; i++){
  const t = i / SR;
  const inL = dry[0][i] + rvL[i] * WET, inR = dry[1][i] + rvR[i] * WET;
  hpL = hpA * (hpL + inL - prevInL); prevInL = inL;
  hpR = hpA * (hpR + inR - prevInR); prevInR = inR;
  const fade = smooth(0, 0.08, t) * (1 - smooth(DUR - 1.4, DUR - 0.15, t));
  const l = hpL * fade, r = hpR * fade;
  outL[i] = l; outR[i] = r;
  const p = Math.max(Math.abs(l), Math.abs(r));
  if(p > peak) peak = p;
}
const TARGET_PEAK = 0.48;
const drive = 1.0;
const gain = Math.min(5.4, TARGET_PEAK / peak);
const KNEE = 0.45, CEIL = 0.75;
const soft = (v) => { const a = Math.abs(v); if(a <= KNEE) return v; const y = KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE)); return v < 0 ? -y : y; };
const wav = Buffer.alloc(44 + NS * 4);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + NS * 4, 4); wav.write('WAVE', 8);
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(NS * 4, 40);
const rndD = mulberry32(12345);
let off = 44;
for(let i = 0; i < NS; i++){
  const dl = (rndD() - rndD()) / 32768, dr = (rndD() - rndD()) / 32768;
  let l = clamp(soft(outL[i] * gain * drive) + dl, -0.9999, 0.9999);
  let r = clamp(soft(outR[i] * gain * drive) + dr, -0.9999, 0.9999);
  wav.writeInt16LE(Math.round(l * 32767), off); wav.writeInt16LE(Math.round(r * 32767), off + 2); off += 4;
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, wav);
console.log('wrote ' + OUT + '  dur=' + (NS / SR).toFixed(3) + 's  sr=' + SR + '  ch=2  rawPeak=' + peak.toFixed(3) + '  gain=' + gain.toFixed(3));

// ---------- sync report (5 ms RMS frames) ----------
const hop = Math.round(SR * 0.005), nfr = Math.floor(NS / hop);
const fr = new Float32Array(nfr);
for(let f = 0; f < nfr; f++){
  let s = 0; const a = f * hop;
  for(let i = a; i < a + hop; i++){ const v = (outL[i] + outR[i]) * 0.5 * gain * drive; s += v * v; }
  fr[f] = Math.sqrt(s / hop);
}
const db = (x) => 20 * Math.log10(Math.max(x, 1e-7));
const expected = [
  ['open dong', 0.12], ['C1 timeline', 6.0], ['cards end', 16.15], ['C2 lead', 17.0],
  ['compression', 21.85], ['insert steps', 25.9], ['bridge', 35.2], ['C3 compare', 40.0],
  ['scheme B', 43.65], ['C3 note', 49.55], ['C4 mechanism', 61.0], ['generator', 61.45],
  ['ladder start', 73.0], ['ladder end', 79.3], ['C5 table', 87.0], ['close check', 89.4],
  ['C6 teaser', 110.0], ['media chips', 111.4], ['credits', 114.2]
];
for(const [name, t] of expected){
  const a = Math.max(0, Math.floor((t - 0.02) / 0.005)), b = Math.min(nfr - 1, Math.floor((t + 0.08) / 0.005));
  let pk = 0; for(let f = a; f <= b; f++) pk = Math.max(pk, fr[f]);
  const pa = Math.max(0, Math.floor((t - 0.15) / 0.005)), pb = Math.max(1, Math.floor((t - 0.03) / 0.005));
  let base = 0; for(let f = pa; f < pb; f++) base += fr[f]; base /= Math.max(1, pb - pa);
  console.log('sync  ' + t.toFixed(2).padStart(6) + 's  ' + name.padEnd(14) + ' hit=' + db(pk).toFixed(1).padStart(6) + ' dBFS  pre=' + db(base).toFixed(1).padStart(6) + ' dBFS  jump=+' + (db(pk) - db(base)).toFixed(1) + ' dB');
}
const seg = (a, b) => { let s = 0, c = 0; for(let i = Math.round(a * SR); i < Math.round(b * SR); i++){ const v = ((outL[i] + outR[i]) * 0.5 * gain * drive); s += v * v; c++; } return db(Math.sqrt(s / Math.max(1, c))); };
console.log('edges: 0.00-0.05s ' + seg(0, 0.05).toFixed(1) + ' dBFS   ' + (DUR - 0.15).toFixed(2) + '-' + DUR.toFixed(2) + 's ' + seg(DUR - 0.15, DUR).toFixed(1) + ' dBFS');

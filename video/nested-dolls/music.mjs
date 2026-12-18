// music.mjs — procedural, deterministic 190 s soundtrack for 《128 层套娃》 (no samples, no models, no npm)
// Output: out/nested-dolls-bgm.wav (48 kHz stereo 16-bit PCM, exactly 190.000 s)
// Run:    node music.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'nested-dolls-bgm.wav');
const SR = 48000, DUR = 190, NS = SR * DUR, TAU = Math.PI * 2;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// buses: dry = direct, wet = reverb send
const dry = [new Float32Array(NS), new Float32Array(NS)];
const wet = [new Float32Array(NS), new Float32Array(NS)];
const panGains = (pan) => { const p = clamp(pan, -1, 1); const a = (p + 1) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };

// ---------- voices ----------
function addPad(t0, t1, midis, amp, o = {}){
  const att = o.att ?? 0.8, rel = o.rel ?? 0.9, cut = o.cut ?? 1100, send = o.send ?? 0.35;
  const dur = (t1 - t0) + rel, i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const coeff = 1 - Math.exp(-TAU * cut / SR);
  const dets = [-4, 3]; // cents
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
    const v = amp * e * s;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

function addBell(t0, midi, amp, o = {}){
  const dec = o.decay ?? 0.55, dur = o.dur ?? Math.max(1.2, dec * 5), send = o.send ?? 0.65, pan = o.pan ?? 0;
  const f = mtof(midi), [gl, gr] = panGains(pan);
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const att = t < 0.004 ? t / 0.004 : 1;
    const e = att * Math.exp(-t / dec);
    const s = Math.sin(TAU * f * t)
      + 0.30 * Math.sin(TAU * 2.0 * f * t) * Math.exp(-t / (dec * 0.34))
      + 0.14 * Math.sin(TAU * 3.01 * f * t) * Math.exp(-t / (dec * 0.16));
    const v = amp * 0.55 * e * s;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

function addTick(t0, amp, o = {}){
  const f = o.f ?? 2300, dec = o.decay ?? 0.018, pan = o.pan ?? 0, send = o.send ?? 0.18;
  const dur = dec * 6, [gl, gr] = panGains(pan);
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const rnd = mulberry32(Math.round(t0 * 1000) | 0);
  let prev = 0;
  for(let i = 0; i < n; i++){
    const t = i / SR;
    const e = Math.exp(-t / dec);
    const x = rnd() * 2 - 1, hp = x - prev; prev = x; // high-passed noise click
    const s = 0.45 * hp * Math.exp(-t / (dec * 0.45)) + Math.sin(TAU * f * t);
    const v = amp * e * s;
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
    const v = amp * 0.6 * e * (Math.sin(TAU * ph) + 0.5 * lp);
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v; dry[1][idx] += v;
    wet[0][idx] += v * send; wet[1][idx] += v * send;
  }
}

// noise sweep: kind 'whoosh' (rise-fall) | 'riser' (rise to end) | 'air' (slow swell, gentle)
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
    const v = amp * e * lp2 * 0.8;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

// ---------- score ----------
// A minor / C major; pulse = 0.75 s (80 BPM), eighth = 0.375 s.
const pads = [
  // C0 audience + title + core (0-20)
  [0.00, 4.90, [45,52,59,64,71], 0.082, { att: 1.3, rel: 0.8, cut: 820 }],
  [4.80, 9.20, [41,48,57,64,67], 0.088, { att: 0.5, rel: 0.7, cut: 980 }],
  [9.05, 14.40, [45,52,60,64,67], 0.086, { att: 0.5, rel: 0.7, cut: 1080 }],
  [14.20, 20.10, [43,50,59,64,69], 0.086, { att: 0.5, rel: 0.7, cut: 1100 }],
  // C1 quine / relay / closure (20-40)
  [20.00, 27.60, [45,52,57,64,69], 0.086, { att: 0.4, rel: 0.6, cut: 1020 }],
  [27.45, 34.95, [48,55,62,64,67], 0.088, { att: 0.3, rel: 0.5, cut: 1200 }],
  [34.80, 40.10, [43,50,59,62,67], 0.086, { att: 0.3, rel: 0.5, cut: 1180 }],
  // C2 wrapper / Rust / Scala / spectacle / kernel (40-85)
  [40.00, 49.20, [41,48,57,64,67], 0.086, { att: 0.35, rel: 0.6, cut: 1150 }],
  [49.00, 59.20, [48,55,64,67,72], 0.088, { att: 0.3, rel: 0.5, cut: 1250 }],
  [59.00, 68.20, [45,52,60,64,69], 0.088, { att: 0.3, rel: 0.5, cut: 1250 }],
  [68.00, 78.20, [50,57,62,65,69], 0.088, { att: 0.3, rel: 0.5, cut: 1200 }],
  [78.00, 85.25, [48,55,60,64,67], 0.090, { att: 0.25, rel: 0.5, cut: 1300 }],
  // C3 fold + abbrev + self-check (85-135)
  [85.00, 97.20, [45,52,57,64,69], 0.086, { att: 0.4, rel: 0.6, cut: 1100 }],
  [97.00, 107.20, [41,48,57,64,67], 0.088, { att: 0.35, rel: 0.6, cut: 1150 }],
  [107.00, 116.20, [48,55,64,67,72], 0.088, { att: 0.35, rel: 0.6, cut: 1250 }],
  [116.00, 122.60, [43,50,59,62,67], 0.086, { att: 0.35, rel: 0.6, cut: 1200 }],
  [122.40, 135.20, [45,52,60,64,71], 0.088, { att: 0.4, rel: 0.7, cut: 1180 }],
  // C4 template / grow&fill / legal / easter (135-175)
  [135.00, 146.20, [50,57,62,65,69], 0.086, { att: 0.35, rel: 0.6, cut: 1100 }],
  [146.00, 160.20, [45,52,57,60,64], 0.090, { att: 0.35, rel: 0.6, cut: 1200 }],
  [160.00, 168.20, [40,47,55,59,64], 0.086, { att: 0.35, rel: 0.6, cut: 1120 }],
  [168.00, 175.20, [48,55,60,64,72], 0.088, { att: 0.35, rel: 0.6, cut: 1180 }],
  // C5 recap + credits (175-190)
  [175.00, 179.40, [45,52,60,64,69], 0.088, { att: 0.4, rel: 0.6, cut: 1180 }],
  [179.20, 181.40, [41,48,57,64,67], 0.090, { att: 0.3, rel: 0.5, cut: 1250 }],
  [181.20, 183.40, [48,55,64,67,72], 0.090, { att: 0.3, rel: 0.5, cut: 1250 }],
  [183.20, 187.20, [48,55,62,64,67,72], 0.092, { att: 0.5, rel: 0.8, cut: 1150 }],
  [186.80, 190.10, [41,48,57,60,64], 0.086, { att: 0.5, rel: 1.2, cut: 1050 }]
];
for(const [a, b, notes, amp, o] of pads) addPad(a, b, notes, amp, o);

// ---------- bass plucks ----------
const bass = [];
const addBassBar = (from, to, rootFn, hi, lo) => {
  for(let k = 0; from + 1.5 * k < to; k++){ const t = from + 1.5 * k; bass.push([t, rootFn(t), k % 2 === 0 ? hi : lo]); }
};
addBassBar(0.75, 4.2, () => 45, 0.045, 0.034);
addBassBar(20.0, 27.0, () => 45, 0.060, 0.045);
addBassBar(27.75, 34.6, (t) => ([45,41,43,48][Math.floor((t - 27.75) / 1.5) % 4]), 0.085, 0.062);
addBassBar(35.0, 39.8, () => 43, 0.065, 0.045);
addBassBar(40.0, 48.8, () => 41, 0.085, 0.062);
addBassBar(49.2, 58.8, () => 48, 0.080, 0.058);
addBassBar(59.2, 67.8, () => 45, 0.080, 0.058);
addBassBar(68.2, 77.8, () => 50, 0.080, 0.058);
addBassBar(78.2, 84.4, () => 48, 0.080, 0.058);
addBassBar(85.0, 96.6, (t) => ([45,45,41,41,43,43][Math.floor((t - 85.0) / 1.5) % 6]), 0.070, 0.050);
addBassBar(97.2, 106.8, (t) => ([41,41,48,48,43,43][Math.floor((t - 97.2) / 1.5) % 6]), 0.065, 0.046);
addBassBar(107.2, 115.4, (t) => ([48,48,45,45,41,41][Math.floor((t - 107.2) / 1.5) % 6]), 0.070, 0.050);
addBassBar(116.0, 122.0, () => 43, 0.060, 0.045);
addBassBar(122.6, 134.4, (t) => ([45,45,41,41,43,43][Math.floor((t - 122.6) / 1.5) % 6]), 0.075, 0.052);
addBassBar(135.0, 174.2, (t) => (t < 146 ? 50 : t < 160 ? 45 : t < 168 ? 40 : 48), 0.085, 0.062);
addBassBar(175.2, 182.6, (t) => ([45,48,41,43][Math.floor((t - 175.2) / 1.5) % 4]), 0.070, 0.050);
for(const [t, m, a] of bass) addPluck(t, m, a * 0.5, { decay: 0.34, send: 0.22 });

// ---------- eighth-note ticks ----------
const tickGrid = (from, to, amp, f) => {
  for(let q = 0; from + 0.375 * q < to; q++){
    const t = from + 0.375 * q;
    const beat = q % 4 === 0, quarter = q % 2 === 0;
    addTick(t + 0.0005, amp * (beat ? 1.5 : quarter ? 0.95 : 0.55), { f: beat ? (f || 2700) : (f || 2700) - 450, decay: 0.019, pan: q % 2 ? -0.28 : 0.28 });
  }
};
tickGrid(27.75, 34.6, 0.007, 2600);
// long eighth-note tick grids removed for a calmer mix

// ---------- C0 accents ----------
addNoiseSweep(4.85, 0.55, 0.060, { kind: 'whoosh', f0: 420, f1: 2200, panFrom: -0.4, panTo: 0.4 });
addBoom(5.30, 0.26, { hi: 64, lo: 40, dec: 0.42 });
addNoiseSweep(5.30, 0.50, 0.075, { kind: 'whoosh', f0: 300, f1: 1000, send: 0.3 });
addBell(5.33, 81, 0.032, { decay: 0.95, pan: -0.25 });
addBell(5.36, 88, 0.022, { decay: 0.85, pan: 0.25 });
[[6.15, 76, -0.2], [6.40, 81, 0.2], [6.65, 84, -0.1]].forEach(([t, m, p]) => addBell(t, m, 0.032, { decay: 0.55, pan: p }));
[[9.45, 76, -0.25], [10.75, 79, 0.25], [12.05, 84, -0.15]].forEach(([t, m, p]) => addBell(t, m, 0.036, { decay: 0.60, pan: p }));
[[15.60, 76, -0.2], [16.10, 79, 0.2], [16.60, 84, 0]].forEach(([t, m, p]) => addBell(t, m, 0.032, { decay: 0.65, pan: p }));
addNoiseSweep(19.50, 0.50, 0.055, { kind: 'whoosh', f0: 2000, f1: 500, panFrom: 0.3, panTo: -0.3 });
addBoom(20.00, 0.10, { hi: 62, lo: 40, dec: 0.36 });

// ---------- C1 accents ----------
[[20.50, 72], [21.35, 76], [22.20, 79], [23.00, 84], [23.90, 76], [24.70, 72]].forEach(([t, m], i) => addBell(t, m, 0.030, { decay: 0.62, pan: i % 2 ? 0.22 : -0.22 }));
addTick(21.30, 0.030, { f: 2000, decay: 0.014, pan: 0.1 });
addTick(22.00, 0.030, { f: 2000, decay: 0.014, pan: -0.1 });
addBell(27.80, 72, 0.032, { decay: 0.5, pan: 0 });
for(let k = 0; k < 9; k++) addTick(35.10 + 0.10 * k, 0.010, { f: 1900, decay: 0.011, pan: -0.12 + 0.03 * k, send: 0.10 });
addBell(36.75, 79, 0.048, { decay: 0.70, pan: -0.18 });
for(let k = 0; k < 6; k++) addTick(37.30 + 0.08 * k, 0.009, { f: 1900, decay: 0.011, pan: -0.1 + 0.04 * k, send: 0.10 });
addBell(38.05, 84, 0.072, { decay: 0.85, pan: 0.10 });
addBell(38.15, 88, 0.040, { decay: 0.85, pan: -0.20 });
addBell(38.95, 81, 0.050, { decay: 0.95, pan: 0.20 });
addBell(39.03, 88, 0.030, { decay: 0.95, pan: -0.20 });
addNoiseSweep(39.45, 0.50, 0.055, { kind: 'whoosh', f0: 2000, f1: 520, panFrom: 0.3, panTo: -0.3 });

// ---------- C2 accents ----------
addBoom(40.00, 0.09, { hi: 62, lo: 40, dec: 0.36 });
addNoiseSweep(40.10, 0.45, 0.045, { kind: 'whoosh', f0: 700, f1: 2200, panFrom: -0.3, panTo: 0.3 });
addBell(40.45, 72, 0.034, { decay: 0.55, pan: -0.2 });
addBell(41.20, 76, 0.028, { decay: 0.50, pan: 0.2 });
addBell(42.25, 79, 0.028, { decay: 0.50, pan: -0.15 });
addBell(43.50, 84, 0.030, { decay: 0.60, pan: 0.15 });
addBell(44.90, 81, 0.028, { decay: 0.55, pan: 0 });
[[49.40, 72], [49.60, 76]].forEach(([t, m]) => addBell(t, m, 0.062, { decay: 0.50, pan: 0 }));
addBell(53.00, 76, 0.032, { decay: 0.55, pan: 0.2 });
addBell(56.90, 79, 0.030, { decay: 0.55, pan: -0.2 });
addBell(56.98, 84, 0.024, { decay: 0.55, pan: 0.2 });
addBell(59.40, 72, 0.064, { decay: 0.50, pan: -0.2 });
for(let i = 0; i < 12; i++) addTick(60.0 + i * 0.06, 0.007, { f: 2200 + i * 70, decay: 0.014, pan: -0.3 + i * 0.05 });
addBell(61.20, 84, 0.040, { decay: 0.65, pan: 0.2 });
addBell(63.00, 79, 0.028, { decay: 0.55, pan: -0.2 });
[[68.40, 72], [68.90, 76], [69.40, 79], [69.90, 84]].forEach(([t, m], i) => addBell(t, m, 0.056, { decay: 0.60, pan: i % 2 ? 0.22 : -0.22 }));
addBell(73.00, 79, 0.026, { decay: 0.60, pan: 0 });
addBoom(79.40, 0.13, { hi: 66, lo: 42, dec: 0.40 });
addBell(79.50, 76, 0.050, { decay: 0.80, pan: -0.2 });
addBell(79.58, 84, 0.044, { decay: 0.80, pan: 0.2 });
[[80.60, 72], [80.80, 76], [81.00, 79], [81.20, 84]].forEach(([t, m], i) => addBell(t, m, 0.028, { decay: 0.55, pan: i % 2 ? 0.22 : -0.22 }));
addNoiseSweep(84.40, 0.55, 0.070, { kind: 'riser', f0: 420, f1: 4800, panFrom: -0.2, panTo: 0.2 });
addBoom(85.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C3 accents ----------
addBell(85.40, 72, 0.032, { decay: 0.55, pan: -0.2 });
const foldScale = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
for(let i = 0; i < 29; i++){
  const t = 87.0 + i * 0.26;
  const amp = 0.028 + 0.052 * (i / 28);
  addPluck(t, foldScale[(i * 5) % foldScale.length] + 12, amp, { decay: 0.24, pan: (i % 2 ? 0.28 : -0.28), send: 0.32 });
  if(i % 2 === 0) addTick(t + 0.002, 0.010 + 0.008 * (i / 28), { f: 2400, decay: 0.015, pan: 0 });
}
addBell(94.50, 84, 0.044, { decay: 0.70, pan: 0.1 });
addNoiseSweep(97.60, 0.60, 0.040, { kind: 'whoosh', f0: 500, f1: 1800, panFrom: -0.3, panTo: 0.3 });
[[98.00, 72], [99.60, 76], [101.60, 79], [102.70, 81], [104.00, 84]].forEach(([t, m], i) => addBell(t, m, 0.036, { decay: 0.62, pan: i % 2 ? 0.22 : -0.22 }));
addBell(107.40, 72, 0.034, { decay: 0.55, pan: -0.2 });
for(let i = 0; i < 12; i++){
  const t = 107.7 + i * 0.28;
  addBell(t, foldScale[(i * 2 + 3) % foldScale.length] + 12, 0.030, { decay: 0.42, pan: i % 2 ? 0.26 : -0.26 });
}
addBell(112.00, 76, 0.040, { decay: 0.70, pan: 0 });
addBell(116.20, 72, 0.034, { decay: 0.55, pan: -0.2 });
[[118.00, 76], [118.90, 79], [119.80, 84]].forEach(([t, m], i) => addBell(t, m, 0.038, { decay: 0.55, pan: i === 1 ? 0.22 : -0.22 }));
[[120.20, 67], [120.90, 72], [121.60, 76]].forEach(([t, m], i) => addPluck(t, m + 12, 0.028, { decay: 0.28, pan: i % 2 ? 0.2 : -0.2 }));
addNoiseSweep(121.70, 0.55, 0.040, { kind: 'riser', f0: 500, f1: 3600, panFrom: 0.15, panTo: -0.15 });
[[123.00, 72], [124.30, 76], [125.60, 79], [126.20, 84]].forEach(([t, m], i) => addBell(t, m, 0.036, { decay: 0.62, pan: i % 2 ? 0.22 : -0.22 }));
addBell(130.20, 76, 0.040, { decay: 0.85, pan: -0.18 });
addBell(130.30, 81, 0.034, { decay: 0.85, pan: 0.18 });
addBell(130.40, 84, 0.030, { decay: 0.85, pan: 0 });
addNoiseSweep(134.40, 0.60, 0.072, { kind: 'riser', f0: 400, f1: 4600, panFrom: -0.2, panTo: 0.2 });
addBoom(135.00, 0.13, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C4 accents ----------
addNoiseSweep(135.40, 2.4, 0.036, { kind: 'air', f0: 300, f1: 1400, panFrom: -0.4, panTo: 0.4 });
[[136.40, 72], [136.80, 76], [137.20, 79]].forEach(([t, m], i) => addBell(t, m, 0.032, { decay: 0.55, pan: i % 2 ? 0.22 : -0.22 }));
addBell(139.00, 74, 0.032, { decay: 0.55, pan: 0.2 });
addNoiseSweep(140.00, 1.8, 0.038, { kind: 'air', f0: 500, f1: 2200, panFrom: -0.3, panTo: 0.3 });
addNoiseSweep(145.30, 0.55, 0.050, { kind: 'whoosh', f0: 1800, f1: 600, panFrom: 0.3, panTo: -0.3 });
addNoiseSweep(146.80, 1.6, 0.070, { kind: 'riser', f0: 300, f1: 3800, panFrom: -0.25, panTo: 0.25 });
addBell(148.60, 84, 0.038, { decay: 0.60, pan: 0.15 });
for(let i = 0; i < 45; i++){
  const t = 149.4 + i * 0.205;
  addTick(t, 0.005 + 0.002 * Math.sin(i * 0.4), { f: 2500 + (i % 6) * 120, decay: 0.014, pan: (i % 2 ? 0.25 : -0.25) });
}
for(let i = 0; i < 22; i++){
  const t = 149.4 + i * 0.42;
  addPluck(t, [45, 52, 57, 60, 64, 57][i % 6] + 12, 0.024, { decay: 0.22, pan: (i % 2 ? 0.22 : -0.22) });
}
addBell(154.00, 81, 0.030, { decay: 0.60, pan: 0 });
addBoom(158.60, 0.09, { hi: 62, lo: 42, dec: 0.34 });
addBell(158.60, 76, 0.050, { decay: 0.75, pan: -0.2 });
addBell(158.68, 81, 0.040, { decay: 0.75, pan: 0.2 });
addBell(158.76, 84, 0.036, { decay: 0.75, pan: 0 });
addBell(160.20, 72, 0.034, { decay: 0.55, pan: -0.2 });
[[160.60, 76], [161.20, 79], [161.80, 81]].forEach(([t, m], i) => addBell(t, m, 0.030, { decay: 0.55, pan: i % 2 ? 0.22 : -0.22 }));
addBell(163.40, 79, 0.032, { decay: 0.60, pan: 0.1 });
addNoiseSweep(167.20, 0.55, 0.040, { kind: 'riser', f0: 500, f1: 3600, panFrom: 0.15, panTo: -0.15 });
[[168.40, 76], [168.80, 79], [169.20, 84], [169.60, 88]].forEach(([t, m], i) => addBell(t, m, 0.036, { decay: 0.55, pan: i % 2 ? 0.24 : -0.24 }));
[[170.50, 72], [171.20, 76], [171.90, 79], [172.60, 84], [173.30, 79]].forEach(([t, m], i) => addPluck(t, m + 12, 0.026, { decay: 0.26, pan: i % 2 ? 0.2 : -0.2 }));
addNoiseSweep(174.40, 0.60, 0.070, { kind: 'riser', f0: 420, f1: 4600, panFrom: -0.2, panTo: 0.2 });
addBoom(175.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C5 accents ----------
[[175.60, 76], [176.40, 79], [177.20, 81]].forEach(([t, m], i) => addBell(t, m, 0.036, { decay: 0.65, pan: i % 2 ? 0.22 : -0.22 }));
addBoom(179.20, 0.09, { hi: 62, lo: 41, dec: 0.36 });
addBell(179.30, 76, 0.046, { decay: 0.80, pan: -0.22 });
addBell(179.38, 81, 0.040, { decay: 0.80, pan: 0.22 });
addBell(179.46, 84, 0.038, { decay: 0.80, pan: 0 });
addBell(179.54, 88, 0.028, { decay: 0.80, pan: 0.1 });
addBoom(183.20, 0.14, { hi: 66, lo: 41, dec: 0.42 });
const endBells = [[183.40, 76, 0.056, -0.22], [184.00, 81, 0.050, 0.20], [184.60, 84, 0.050, -0.16], [185.20, 81, 0.042, 0.22], [186.00, 79, 0.048, -0.18], [186.80, 84, 0.044, 0.18], [188.00, 79, 0.036, -0.12], [188.80, 76, 0.032, 0.10]];
for(const [t, m, a, p] of endBells) addBell(t, m, a, { decay: 0.80, pan: p });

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
const WET = 0.26;

// ---------- master: high-pass 25 Hz, fades, normalize, WAV ----------
const hpA = 1 / (1 + TAU * 25 / SR);
const outL = new Float32Array(NS), outR = new Float32Array(NS);
let peak = 0, prevInL = 0, prevInR = 0, hpL = 0, hpR = 0;
for(let i = 0; i < NS; i++){
  const t = i / SR;
  const inL = dry[0][i] + rvL[i] * WET, inR = dry[1][i] + rvR[i] * WET;
  hpL = hpA * (hpL + inL - prevInL); prevInL = inL;
  hpR = hpA * (hpR + inR - prevInR); prevInR = inR;
  const fade = smooth(0, 0.08, t) * (1 - smooth(189.0, 189.9, t));
  const l = hpL * fade, r = hpR * fade;
  outL[i] = l; outR[i] = r;
  const p = Math.max(Math.abs(l), Math.abs(r));
  if(p > peak) peak = p;
}
// target: peak about -2.5 dBFS; soft-limit only if above
const TARGET_PEAK = 0.65;
const drive = 1.0;
const gain = Math.min(4.0, TARGET_PEAK / peak);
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
  ['title slam', 5.30], ['core in', 9.45], ['quine in', 20.0], ['relay start', 27.8],
  ['closure 0', 38.05], ['loop chime', 38.95], ['wrapper in', 40.45], ['Rust card', 49.40],
  ['Scala card', 59.40], ['spectacle', 68.40], ['statement', 79.40], ['fold in', 85.40],
  ['fold start', 87.0], ['why 13.7k', 98.0], ['abbrev', 107.7], ['restore', 116.2],
  ['self-check', 123.0], ['template', 135.4], ['grow', 148.6], ['fill start', 149.4],
  ['fill done', 158.6], ['legal', 160.2], ['easter', 168.4], ['recap', 175.6], ['credits', 183.4]
];
for(const [name, t] of expected){
  const a = Math.max(0, Math.floor((t - 0.02) / 0.005)), b = Math.min(nfr - 1, Math.floor((t + 0.08) / 0.005));
  let pk = 0; for(let f = a; f <= b; f++) pk = Math.max(pk, fr[f]);
  const pa = Math.max(0, Math.floor((t - 0.15) / 0.005)), pb = Math.max(1, Math.floor((t - 0.03) / 0.005));
  let base = 0; for(let f = pa; f < pb; f++) base += fr[f]; base /= Math.max(1, pb - pa);
  console.log('sync  ' + t.toFixed(2).padStart(6) + 's  ' + name.padEnd(14) + ' hit=' + db(pk).toFixed(1).padStart(6) + ' dBFS  pre=' + db(base).toFixed(1).padStart(6) + ' dBFS  jump=+' + (db(pk) - db(base)).toFixed(1) + ' dB');
}
const seg = (a, b) => { let s = 0, c = 0; for(let i = Math.round(a * SR); i < Math.round(b * SR); i++){ const v = ((outL[i] + outR[i]) * 0.5 * gain * drive); s += v * v; c++; } return db(Math.sqrt(s / Math.max(1, c))); };
console.log('edges: 0.00-0.05s ' + seg(0, 0.05).toFixed(1) + ' dBFS   189.85-190.00s ' + seg(189.85, 190.0).toFixed(1) + ' dBFS');

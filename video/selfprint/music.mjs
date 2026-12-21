// music.mjs — procedural, deterministic 96 s soundtrack for Self-Print (video 05)
// (no samples, no models, no npm)
// Output: out/selfprint-bgm.wav (48 kHz stereo 16-bit PCM, exactly DURATION s)
// Run:    node video/selfprint/music.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DURATION, CUES } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'selfprint-bgm.wav');
const SR = 48000, DUR = DURATION, NS = Math.round(SR * DUR), TAU = Math.PI * 2;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const dry = [new Float32Array(NS), new Float32Array(NS)];
const wet = [new Float32Array(NS), new Float32Array(NS)];
const panGains = (pan) => { const p = clamp(pan, -1, 1); const a = (p + 1) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };

// calm, speech-free bed: pads carry the mix, everything else is sparse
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
    else e = smooth(0, 0.35, u) * (1 - smooth(0.65, 1.25, u));
    const pan = panA + (panB - panA) * clamp(u, 0, 1);
    const [gl, gr] = panGains(pan);
    const v = amp * TRIM.sweep * e * lp2 * 0.8;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

// ---------- score ----------
// A minor / C major; pulse = 0.75 s (80 BPM).
// 6 chapters: C0 0-12, C1 12-25, C2 25-53, C3 53-64, C4 64-78, C5 78-96.
const P = [
  [0.00, 3.25, [45,52,59,64,71], 0.096, { att: 0.14, rel: 0.7, cut: 1050 }],
  [3.10, 8.20, [41,48,57,64,67], 0.088, { att: 0.45, rel: 0.7, cut: 980 }],
  [8.05, 12.00, [48,55,64,67,72], 0.088, { att: 0.35, rel: 0.6, cut: 1120 }],
  [11.90, 15.75, [45,52,60,64,67], 0.088, { att: 0.35, rel: 0.5, cut: 1120 }],
  [15.60, 19.50, [43,50,59,64,69], 0.088, { att: 0.3, rel: 0.5, cut: 1150 }],
  [19.35, 25.10, [48,55,59,64,67], 0.090, { att: 0.3, rel: 0.5, cut: 1200 }],
  [25.00, 29.30, [41,48,57,60,64], 0.092, { att: 0.35, rel: 0.5, cut: 1200 }],
  [29.15, 32.10, [43,50,59,62,67], 0.088, { att: 0.25, rel: 0.45, cut: 1180 }],
  [31.95, 35.20, [45,52,59,64,69], 0.088, { att: 0.25, rel: 0.45, cut: 1180 }],
  [35.05, 38.10, [48,55,64,67,72], 0.088, { att: 0.25, rel: 0.45, cut: 1220 }],
  [37.95, 40.90, [43,50,59,64,69], 0.086, { att: 0.25, rel: 0.45, cut: 1180 }],
  [40.75, 43.70, [41,48,57,64,67], 0.088, { att: 0.25, rel: 0.45, cut: 1200 }],
  [43.55, 46.60, [48,55,64,67,72], 0.088, { att: 0.25, rel: 0.45, cut: 1220 }],
  [46.45, 49.40, [45,52,60,64,67], 0.086, { att: 0.25, rel: 0.45, cut: 1200 }],
  [49.25, 53.20, [43,50,59,62,67], 0.088, { att: 0.25, rel: 0.5, cut: 1180 }],
  [53.15, 56.20, [45,52,59,64,71], 0.088, { att: 0.3, rel: 0.5, cut: 1120 }],
  [56.05, 59.00, [48,55,64,67,72], 0.090, { att: 0.25, rel: 0.45, cut: 1220 }],
  [58.85, 61.70, [43,50,59,64,69], 0.086, { att: 0.25, rel: 0.45, cut: 1180 }],
  [61.55, 64.30, [45,52,59,64,67], 0.086, { att: 0.25, rel: 0.5, cut: 1120 }],
  [64.20, 67.45, [41,48,57,64,67], 0.088, { att: 0.3, rel: 0.5, cut: 1080 }],
  [67.30, 70.75, [43,50,59,62,67], 0.086, { att: 0.25, rel: 0.45, cut: 1120 }],
  [70.60, 74.70, [45,52,60,64,67], 0.090, { att: 0.25, rel: 0.5, cut: 1180 }],
  [74.55, 78.30, [41,48,57,60,64], 0.086, { att: 0.3, rel: 0.55, cut: 1150 }],
  [78.20, 81.15, [48,55,64,67,72], 0.094, { att: 0.3, rel: 0.5, cut: 1250 }],
  [81.00, 83.80, [43,50,59,64,69], 0.090, { att: 0.25, rel: 0.45, cut: 1200 }],
  [83.65, 88.70, [45,52,60,64,67], 0.090, { att: 0.25, rel: 0.5, cut: 1180 }],
  [88.55, 91.55, [41,48,57,64,67], 0.088, { att: 0.3, rel: 0.55, cut: 1150 }],
  [91.40, 94.20, [45,52,60,64,71], 0.092, { att: 0.35, rel: 0.8, cut: 1150 }],
  [93.70, 96.80, [48,55,64,67,72,76], 0.094, { att: 0.45, rel: 1.8, cut: 1200 }]
];
for(const [a, b, notes, amp, o] of P) addPad(a, b, notes, amp, o);

// bass plucks
const bass = [];
const addBassBar = (from, to, rootFn, hi, lo) => {
  for(let k = 0; from + 0.75 * k < to; k++){ const t = from + 0.75 * k; bass.push([t, rootFn(t), k % 2 === 0 ? hi : lo]); }
};
addBassBar(0.30, 2.90, () => 45, 0.058, 0.044);
addBassBar(3.40, 7.90, (t) => ([41,48,45,43][Math.floor((t - 3.4) / 0.75) % 4]), 0.066, 0.048);
addBassBar(8.45, 11.40, (t) => ([48,45,41,43][Math.floor((t - 8.45) / 0.75) % 4]), 0.070, 0.050);
addBassBar(12.55, 15.30, (t) => ([45,41,43,48][Math.floor((t - 12.55) / 0.75) % 4]), 0.070, 0.050);
addBassBar(15.95, 19.05, (t) => ([43,45,48,41][Math.floor((t - 15.95) / 0.75) % 4]), 0.070, 0.050);
addBassBar(19.70, 24.30, (t) => ([48,45,41,43][Math.floor((t - 19.7) / 0.75) % 4]), 0.072, 0.052);
addBassBar(25.25, 28.95, (t) => ([41,48,45,43][Math.floor((t - 25.25) / 0.75) % 4]), 0.072, 0.052);
addBassBar(29.35, 31.70, (t) => ([43,48,45,41][Math.floor((t - 29.35) / 0.75) % 4]), 0.070, 0.052);
addBassBar(32.15, 34.90, (t) => ([45,48,41,43][Math.floor((t - 32.15) / 0.75) % 4]), 0.072, 0.052);
addBassBar(35.25, 37.80, (t) => ([48,45,41,43][Math.floor((t - 35.25) / 0.75) % 4]), 0.072, 0.052);
addBassBar(38.15, 40.60, (t) => ([43,45,48,41][Math.floor((t - 38.15) / 0.75) % 4]), 0.072, 0.052);
addBassBar(40.95, 43.40, (t) => ([41,43,45,48][Math.floor((t - 40.95) / 0.75) % 4]), 0.070, 0.050);
addBassBar(43.75, 46.30, (t) => ([48,45,41,43][Math.floor((t - 43.75) / 0.75) % 4]), 0.072, 0.052);
addBassBar(46.65, 49.10, (t) => ([45,43,48,41][Math.floor((t - 46.65) / 0.75) % 4]), 0.070, 0.050);
addBassBar(49.45, 52.60, (t) => ([43,45,41,48][Math.floor((t - 49.45) / 0.75) % 4]), 0.072, 0.052);
addBassBar(53.50, 55.85, (t) => ([45,48,41,43][Math.floor((t - 53.5) / 0.75) % 4]), 0.070, 0.050);
addBassBar(56.30, 58.65, (t) => ([48,45,41,43][Math.floor((t - 56.3) / 0.75) % 4]), 0.072, 0.052);
addBassBar(59.10, 61.35, (t) => ([43,45,48,41][Math.floor((t - 59.1) / 0.75) % 4]), 0.070, 0.050);
addBassBar(61.80, 63.75, (t) => ([45,41,43,48][Math.floor((t - 61.8) / 0.75) % 4]), 0.068, 0.048);
addBassBar(64.45, 67.00, (t) => ([41,48,45,43][Math.floor((t - 64.45) / 0.75) % 4]), 0.064, 0.046);
addBassBar(67.55, 70.35, (t) => ([43,45,48,41][Math.floor((t - 67.55) / 0.75) % 4]), 0.066, 0.048);
addBassBar(70.80, 74.30, (t) => ([45,48,41,43][Math.floor((t - 70.8) / 0.75) % 4]), 0.070, 0.050);
addBassBar(74.75, 77.60, (t) => ([41,45,43,48][Math.floor((t - 74.75) / 0.75) % 4]), 0.064, 0.046);
addBassBar(78.45, 80.80, (t) => ([48,45,41,43][Math.floor((t - 78.45) / 0.75) % 4]), 0.072, 0.052);
addBassBar(81.15, 83.40, (t) => ([48,43,45,41][Math.floor((t - 81.15) / 0.75) % 4]), 0.072, 0.052);
addBassBar(83.85, 88.20, (t) => ([45,48,41,43][Math.floor((t - 83.85) / 0.75) % 4]), 0.072, 0.052);
addBassBar(88.65, 91.10, (t) => ([41,43,45,48][Math.floor((t - 88.65) / 0.75) % 4]), 0.070, 0.050);
addBassBar(91.55, 93.70, (t) => ([45,48,41,43][Math.floor((t - 91.55) / 0.75) % 4]), 0.066, 0.048);
addBassBar(93.95, 95.20, (t) => ([48,45,41,43][Math.floor((t - 93.95) / 0.75) % 4]), 0.060, 0.044);
for(const [t, m, a] of bass) addPluck(t, m, a * 0.5, { decay: 0.34, send: 0.22 });

// ---------- C0 accents (0-12): title, source card, nine-group grid ----------
addBoom(0.10, 0.15, { hi: 74, lo: 46, dec: 0.30 });
addBell(0.24, 76, 0.050, { decay: 0.75, pan: -0.18 });
addBell(0.74, 81, 0.044, { decay: 0.72, pan: 0.18 });
addBell(1.24, 84, 0.040, { decay: 0.70, pan: 0 });
addNoiseSweep(0.02, 0.55, 0.030, { kind: 'whoosh', f0: 380, f1: 1600, panFrom: -0.3, panTo: 0.3 });
// source card (3.1) + 6 syntax features (3.7 + 0.45 k)
addNoiseSweep(2.98, 0.46, 0.032, { kind: 'whoosh', f0: 700, f1: 2000, panFrom: -0.25, panTo: 0.25 });
addBell(3.16, 72, 0.032, { decay: 0.58, pan: -0.16 });
const featNotes = [72,74,76,79,81,84];
for(let i = 0; i < 6; i++){
  const t = 3.70 + i * 0.45;
  addBell(t, featNotes[i], 0.022, { decay: 0.44, pan: i % 2 ? 0.18 : -0.18 });
  addTick(t + 0.002, 0.007, { f: 2150 + i * 70, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
}
// nine-group grid (8.2) + 9 cards (8.35 + 0.14 k)
addNoiseSweep(8.06, 0.44, 0.034, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.28, panTo: 0.28 });
addBell(8.24, 79, 0.034, { decay: 0.62, pan: -0.16 });
addBell(8.55, 84, 0.028, { decay: 0.58, pan: 0.16 });
for(let i = 0; i < 9; i++) addTick(8.36 + i * 0.14, 0.007, { f: 2100 + (i % 4) * 80, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
addNoiseSweep(11.05, 0.62, 0.056, { kind: 'riser', f0: 420, f1: 3800, panFrom: -0.25, panTo: 0.25 });
addBoom(12.02, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C1 accents (12-25): rules, probe printout, translation flow ----------
addNoiseSweep(12.12, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
const ruleNotes = [69,72,74];
for(let i = 0; i < 3; i++){
  const t = 12.50 + i * 0.34;
  addBell(t, ruleNotes[i], 0.030, { decay: 0.54, pan: i % 2 ? 0.18 : -0.18 });
  addTick(t + 0.002, 0.008, { f: 2200 + i * 80, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(12.97, 79, 0.028, { decay: 0.56, pan: 0.10 });
// probe source + runtime output (15.62)
addNoiseSweep(15.46, 0.44, 0.034, { kind: 'whoosh', f0: 650, f1: 2000, panFrom: -0.22, panTo: 0.22 });
addBell(15.70, 76, 0.032, { decay: 0.54, pan: -0.14 });
addBell(16.60, 79, 0.028, { decay: 0.52, pan: 0.14 });
for(let i = 0; i < 5; i++) addTick(16.10 + i * 0.30, 0.007, { f: 2100 + i * 70, decay: 0.012, pan: i % 2 ? 0.2 : -0.2 });
// translation flow (19.42) + 4 diff cards (19.95 + 0.18 ci)
addNoiseSweep(19.26, 0.44, 0.034, { kind: 'whoosh', f0: 680, f1: 2050, panFrom: -0.22, panTo: 0.22 });
for(let i = 0; i < 5; i++) addTick(19.58 + i * 0.13, 0.007, { f: 2100 + i * 70, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
const diffNotes = [72,76,79,81];
for(let i = 0; i < 4; i++){
  const t = 19.95 + i * 0.18;
  addBell(t, diffNotes[i], 0.026, { decay: 0.46, pan: i % 2 ? 0.18 : -0.18 });
}
addBell(22.10, 76, 0.028, { decay: 0.56, pan: -0.14 });
addNoiseSweep(24.05, 0.60, 0.058, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.25, panTo: 0.25 });
addBoom(25.05, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C2 accents (25-53): nine portraits, one per pipeline ----------
addNoiseSweep(25.15, 0.40, 0.034, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
const segA = [CUES.C2.bun, CUES.C2.deno, CUES.C2.node, CUES.C2.tsc, CUES.C2.esbuild, CUES.C2.swc, CUES.C2.tsx, CUES.C2.babel, CUES.C2.minify];
const segNotes = [72, 74, 76, 79, 81, 79, 84, 79, 76];
for(let i = 0; i < segA.length; i++){
  const a = segA[i];
  addNoiseSweep(a - 0.10, 0.34, 0.028, { kind: 'whoosh', f0: 700, f1: 1900, panFrom: i % 2 ? 0.25 : -0.25, panTo: i % 2 ? -0.15 : 0.15 });
  addBell(a + 0.06, segNotes[i], 0.030, { decay: 0.50, pan: i % 2 ? 0.16 : -0.16 });
  addTick(a + 0.062, 0.007, { f: 2200 + (i % 4) * 80, decay: 0.012, pan: i % 2 ? 0.2 : -0.2 });
}
// node error + strip: two soft ticks
addBell(33.05, 69, 0.026, { decay: 0.50, pan: 0.14 });
addTick(33.12, 0.007, { f: 2000, decay: 0.013, pan: -0.2 });
// esbuild field move: two ticks
addTick(39.20, 0.007, { f: 2100, decay: 0.012, pan: -0.18 });
addTick(39.45, 0.007, { f: 2200, decay: 0.012, pan: 0.18 });
// tsx single-line + __name: one high bell
addBell(44.70, 84, 0.028, { decay: 0.54, pan: 0.14 });
// minify: two cards
addTick(50.00, 0.007, { f: 2100, decay: 0.012, pan: -0.18 });
addTick(50.25, 0.007, { f: 2200, decay: 0.012, pan: 0.18 });
addBell(50.30, 79, 0.028, { decay: 0.54, pan: 0.12 });
addNoiseSweep(52.05, 0.66, 0.056, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.22, panTo: 0.22 });
addBoom(53.32, 0.11, { hi: 64, lo: 40, dec: 0.36 });

// ---------- C3 accents (53-64): fingerprint quiz ----------
addNoiseSweep(53.34, 0.38, 0.034, { kind: 'whoosh', f0: 700, f1: 2000, panFrom: -0.25, panTo: 0.25 });
addBell(53.48, 76, 0.030, { decay: 0.52, pan: -0.16 });
for(let i = 0; i < 3; i++) addTick(53.62 + i * 0.30, 0.007, { f: 2100 + i * 80, decay: 0.012, pan: i % 2 ? 0.2 : -0.2 });
// reveal tsx at 56.1
addNoiseSweep(55.38, 0.70, 0.060, { kind: 'riser', f0: 460, f1: 3600, panFrom: -0.22, panTo: 0.22 });
addBoom(56.10, 0.12, { hi: 64, lo: 40, dec: 0.38 });
addBell(56.18, 84, 0.038, { decay: 0.66, pan: 0 });
addBell(56.70, 81, 0.030, { decay: 0.58, pan: 0.14 });
addBell(57.35, 79, 0.028, { decay: 0.56, pan: -0.14 });
// tsc at 58.9
addBell(58.98, 79, 0.032, { decay: 0.56, pan: -0.16 });
addTick(59.04, 0.007, { f: 2200, decay: 0.013, pan: 0.2 });
addBell(60.05, 76, 0.026, { decay: 0.52, pan: 0.14 });
// node strip at 61.6
addBell(61.68, 76, 0.032, { decay: 0.54, pan: 0.14 });
addTick(61.74, 0.007, { f: 2150, decay: 0.013, pan: -0.2 });
addBell(62.55, 72, 0.026, { decay: 0.52, pan: -0.12 });
addNoiseSweep(63.15, 0.62, 0.050, { kind: 'riser', f0: 420, f1: 3200, panFrom: -0.2, panTo: 0.2 });

// ---------- C4 accents (64-78): self-portrait != quine, fixed point, matrix ----------
addNoiseSweep(64.30, 0.42, 0.032, { kind: 'whoosh', f0: 620, f1: 1800, panFrom: -0.28, panTo: 0.28 });
addBell(64.42, 74, 0.032, { decay: 0.60, pan: -0.16 });
addBell(65.30, 72, 0.028, { decay: 0.58, pan: 0.16 });
addBell(66.20, 71, 0.026, { decay: 0.58, pan: -0.10 });
// source card (67.32)
addNoiseSweep(67.18, 0.42, 0.032, { kind: 'whoosh', f0: 650, f1: 1900, panFrom: -0.22, panTo: 0.22 });
addBell(67.42, 76, 0.032, { decay: 0.56, pan: 0.14 });
addBell(68.35, 79, 0.028, { decay: 0.54, pan: -0.14 });
addBell(69.35, 81, 0.026, { decay: 0.54, pan: 0.12 });
// matrix (71.9 + 0.055 i) + fail panel (74.6)
addNoiseSweep(70.50, 0.40, 0.032, { kind: 'whoosh', f0: 680, f1: 2000, panFrom: -0.24, panTo: 0.24 });
addBell(70.72, 72, 0.030, { decay: 0.52, pan: -0.14 });
for(let i = 0; i < 6; i++) addTick(71.94 + i * 0.06, 0.007, { f: 2100 + (i % 4) * 80, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
addBell(72.60, 79, 0.030, { decay: 0.54, pan: 0.14 });
addBell(73.35, 81, 0.028, { decay: 0.54, pan: -0.14 });
addBoom(74.60, 0.09, { hi: 56, lo: 38, dec: 0.34 });
addBell(74.72, 72, 0.032, { decay: 0.56, pan: 0.14 });
addBell(75.55, 69, 0.028, { decay: 0.56, pan: -0.14 });
addBell(76.35, 71, 0.026, { decay: 0.56, pan: 0.10 });
addNoiseSweep(76.80, 0.62, 0.058, { kind: 'riser', f0: 420, f1: 3800, panFrom: -0.22, panTo: 0.22 });
addBoom(78.34, 0.13, { hi: 66, lo: 40, dec: 0.40 });

// ---------- C5 accents (78-96): CLI, command cards, check terminal, boundary, closing ----------
addNoiseSweep(78.36, 0.42, 0.036, { kind: 'whoosh', f0: 720, f1: 2200, panFrom: -0.3, panTo: 0.3 });
addBell(78.46, 84, 0.040, { decay: 0.68, pan: 0 });
addBell(78.80, 79, 0.030, { decay: 0.60, pan: 0.14 });
addBell(79.55, 76, 0.030, { decay: 0.58, pan: -0.14 });
addBell(80.35, 72, 0.028, { decay: 0.56, pan: 0.12 });
// command cards (81.05 + 0.14 i)
addNoiseSweep(80.88, 0.36, 0.032, { kind: 'whoosh', f0: 700, f1: 2000, panFrom: -0.22, panTo: 0.22 });
for(let i = 0; i < 4; i++) addTick(81.08 + i * 0.14, 0.008, { f: 2150 + i * 80, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
const cmdNotes = [72,76,79,81];
for(let i = 0; i < 4; i++) addBell(81.10 + i * 0.30, cmdNotes[i], 0.028, { decay: 0.48, pan: i % 2 ? 0.16 : -0.16 });
// check terminal: three blocks at 83.75 / 84.95 / 86.15
addNoiseSweep(83.58, 0.38, 0.034, { kind: 'whoosh', f0: 680, f1: 1950, panFrom: -0.2, panTo: 0.2 });
const termNotes = [74,76,72];
for(let k = 0; k < 3; k++){
  const a = 83.75 + k * 1.20;
  addBell(a + 0.06, termNotes[k], 0.032, { decay: 0.54, pan: k % 2 ? 0.14 : -0.14 });
  for(let j = 0; j < 3; j++) addTick(a + 0.10 + j * 0.16, 0.007, { f: 2100 + j * 80, decay: 0.012, pan: j % 2 ? 0.2 : -0.2 });
}
addBell(87.25, 79, 0.028, { decay: 0.54, pan: 0.12 });
// boundary cards (88.54 + 0.1 i)
addNoiseSweep(88.38, 0.42, 0.034, { kind: 'whoosh', f0: 650, f1: 1900, panFrom: -0.24, panTo: 0.24 });
for(let i = 0; i < 4; i++){
  const t = 88.62 + i * 0.10;
  addBell(t, [76,74,72,71][i], 0.028, { decay: 0.52, pan: i % 2 ? 0.16 : -0.16 });
  addTick(t + 0.002, 0.007, { f: 2100 + i * 70, decay: 0.012, pan: i % 2 ? 0.2 : -0.2 });
}
addBell(90.05, 69, 0.026, { decay: 0.56, pan: 0.12 });
// closing (91.42) + credits (93.7)
addNoiseSweep(91.28, 1.55, 0.034, { kind: 'air', f0: 300, f1: 1500, panFrom: -0.4, panTo: 0.4 });
const closingBells = [[91.52, 72, -0.22], [91.78, 76, -0.08], [92.04, 79, 0.08], [92.30, 84, 0.22]];
for(const [t, m, p] of closingBells) addBell(t, m, 0.034, { decay: 0.60, pan: p });
const endBells = [[93.72, 76, 0.044, -0.20], [94.42, 81, 0.042, 0.18], [95.08, 84, 0.038, -0.14]];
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
  ['open boom', 0.10], ['title bells', 0.24], ['source card', 3.16], ['feature 1', 3.70], ['name 6', 5.95],
  ['nine grid', 8.24], ['C1 rules', 12.50], ['probe print', 15.70], ['flow', 19.58], ['diff cards', 19.95],
  ['C2 intro', 25.15], ['Bun', 26.20], ['Deno', 29.20], ['Node', 32.00], ['tsc', 35.10], ['esbuild', 38.00],
  ['swc', 40.80], ['tsx', 43.60], ['Babel', 46.50], ['minify', 49.30], ['C3 quiz', 53.48], ['tsx reveal', 56.10],
  ['tsc print', 58.98], ['node strip', 61.68], ['C4 boundary', 64.42], ['quine card', 67.42], ['matrix', 71.94],
  ['fail panel', 74.60], ['C5 CLI', 78.46], ['cmd cards', 81.08], ['check 1', 83.75], ['check 3', 86.15],
  ['boundary', 88.62], ['closing', 91.52], ['credits', 93.72]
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
console.log('sections RMS: C0 ' + seg(0.5, 11.5).toFixed(1) + '  C1 ' + seg(12.5, 24.5).toFixed(1) + '  C2 ' + seg(25.5, 52.5).toFixed(1) + '  C3 ' + seg(53.5, 63.8).toFixed(1) + '  C4 ' + seg(64.5, 77.5).toFixed(1) + '  C5 ' + seg(78.5, 95.5).toFixed(1) + ' dBFS');

// music.mjs — procedural, deterministic BGM for Media Relay (video 04)
// (no samples, no models, no npm)
// Output: out/media-relay-bgm.wav (48 kHz stereo 16-bit PCM, exactly DURATION s)
// The MIDI window (92–98.5 s, see timeline.mjs) is left empty on purpose:
// mix-audio.mjs drops the slowed, softened 08_qr.mid excerpt into that gap.
// Run:    node video/media-relay/music.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DURATION, MIDI_WINDOW } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'media-relay-bgm.wav');
const SR = 48000, DUR = DURATION, NS = SR * DUR, TAU = Math.PI * 2;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const dry = [new Float32Array(NS), new Float32Array(NS)];
const wet = [new Float32Array(NS), new Float32Array(NS)];
const panGains = (pan) => { const p = clamp(pan, -1, 1); const a = (p + 1) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };

// calm speech-free bed: pads carry the mix, everything else is sparse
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
// 7 chapters: C0 0-18, C1 18-34, C2 34-50, C3 50-80, C4 80-106, C5 106-122, C6 122-134.
// The pad and bass stop before MIDI_WINDOW (92-98.5 s) and resume afterwards.
const pads = [
  [0.00, 4.20, [45,52,59,64,71], 0.095, { att: 0.12, rel: 0.8, cut: 1050 }],
  [4.00, 10.60, [41,48,57,64,67], 0.088, { att: 0.5, rel: 0.7, cut: 980 }],
  [10.40, 17.40, [45,52,60,64,67], 0.086, { att: 0.4, rel: 0.6, cut: 1080 }],
  [17.20, 24.60, [43,50,59,64,69], 0.088, { att: 0.35, rel: 0.6, cut: 1100 }],
  [24.40, 33.80, [48,55,64,67,72], 0.088, { att: 0.3, rel: 0.5, cut: 1200 }],
  [33.60, 41.20, [45,52,57,64,69], 0.088, { att: 0.3, rel: 0.5, cut: 1150 }],
  [41.00, 49.80, [43,50,59,64,69], 0.086, { att: 0.3, rel: 0.5, cut: 1180 }],
  [49.60, 57.80, [48,55,64,67,72], 0.088, { att: 0.3, rel: 0.5, cut: 1250 }],
  [57.60, 65.40, [43,50,59,62,67], 0.086, { att: 0.3, rel: 0.5, cut: 1200 }],
  [65.20, 73.40, [45,52,60,64,67], 0.088, { att: 0.3, rel: 0.5, cut: 1150 }],
  [73.20, 81.00, [50,57,62,65,69], 0.090, { att: 0.3, rel: 0.5, cut: 1200 }],
  [80.80, 87.60, [45,52,60,64,67], 0.090, { att: 0.3, rel: 0.5, cut: 1150 }],
  [87.40, 91.55, [43,50,57,62,65], 0.086, { att: 0.3, rel: 0.45, cut: 1180 }],
  [98.40, 107.80, [48,55,64,67,72], 0.090, { att: 0.5, rel: 0.6, cut: 1200 }],
  [107.60, 116.80, [50,57,62,65,69], 0.090, { att: 0.3, rel: 0.6, cut: 1200 }],
  [116.60, 124.60, [45,52,60,64,67], 0.092, { att: 0.4, rel: 0.8, cut: 1150 }],
  [124.40, 134.60, [45,52,60,64,71], 0.094, { att: 0.4, rel: 1.8, cut: 1150 }]
];
for(const [a, b, notes, amp, o] of pads) addPad(a, b, notes, amp, o);

// bass plucks (silent inside MIDI_WINDOW)
const bass = [];
const addBassBar = (from, to, rootFn, hi, lo) => {
  for(let k = 0; from + 1.5 * k < to; k++){ const t = from + 1.5 * k; bass.push([t, rootFn(t), k % 2 === 0 ? hi : lo]); }
};
addBassBar(0.00, 4.00, () => 45, 0.060, 0.046);
addBassBar(6.00, 16.40, (t) => ([45,41,43,48][Math.floor((t - 6.0) / 1.5) % 4]), 0.070, 0.050);
addBassBar(18.00, 33.40, (t) => ([48,45,41,43][Math.floor((t - 18.0) / 1.5) % 4]), 0.072, 0.052);
addBassBar(35.00, 49.40, (t) => ([45,48,41,43][Math.floor((t - 35.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(50.00, 59.40, (t) => ([45,48,41,43][Math.floor((t - 50.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(60.00, 70.40, (t) => ([43,45,48,41][Math.floor((t - 60.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(72.00, 80.00, (t) => ([45,48,41,43][Math.floor((t - 72.0) / 1.5) % 4]), 0.075, 0.054);
addBassBar(80.40, 90.00, (t) => ([45,48,41,43][Math.floor((t - 80.4) / 1.5) % 4]), 0.075, 0.054);
addBassBar(98.80, 107.10, (t) => ([48,45,41,43][Math.floor((t - 98.8) / 1.5) % 4]), 0.072, 0.052);
addBassBar(107.20, 115.20, (t) => ([50,48,45,43][Math.floor((t - 107.2) / 1.5) % 4]), 0.074, 0.054);
addBassBar(115.60, 121.00, (t) => ([48,45,41,43][Math.floor((t - 115.6) / 1.5) % 4]), 0.072, 0.052);
addBassBar(122.00, 132.00, (t) => ([45,48,41,43][Math.floor((t - 122.0) / 1.5) % 4]), 0.060, 0.044);
for(const [t, m, a] of bass) addPluck(t, m, a * 0.5, { decay: 0.34, send: 0.22 });

// ---------- C0 accents (0-18): Piet PNG cold open ----------
addBoom(0.10, 0.15, { hi: 74, lo: 46, dec: 0.30 });
addBell(0.12, 76, 0.050, { decay: 0.75, pan: -0.18 });
addBell(0.62, 81, 0.044, { decay: 0.72, pan: 0.18 });
addBell(1.12, 84, 0.040, { decay: 0.70, pan: 0 });
addNoiseSweep(0.02, 0.55, 0.030, { kind: 'whoosh', f0: 380, f1: 1600, panFrom: -0.3, panTo: 0.3 });
// zoom panel (3.3)
addNoiseSweep(3.02, 0.50, 0.032, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.25, panTo: 0.25 });
addBell(3.45, 79, 0.032, { decay: 0.60, pan: -0.18 });
addBell(4.15, 76, 0.028, { decay: 0.58, pan: 0.16 });
// terminal npiet (7.4) and result (8.3)
addNoiseSweep(6.90, 0.48, 0.030, { kind: 'whoosh', f0: 650, f1: 1900, panFrom: -0.2, panTo: 0.2 });
addBell(7.40, 74, 0.034, { decay: 0.52, pan: -0.14 });
addTick(7.42, 0.008, { f: 2200, decay: 0.014 });
addBell(8.35, 81, 0.034, { decay: 0.62, pan: 0.18 });
addBell(9.05, 84, 0.030, { decay: 0.60, pan: -0.16 });
addBell(9.75, 79, 0.026, { decay: 0.58, pan: 0.12 });
addTick(10.30, 0.008, { f: 2300, decay: 0.014, pan: 0.18 });
addTick(10.85, 0.008, { f: 2350, decay: 0.014, pan: -0.18 });
// ring title (12.7) + 8 nodes lighting (12.85 + 0.26 k) + chips
addNoiseSweep(12.00, 0.68, 0.060, { kind: 'riser', f0: 420, f1: 3800, panFrom: -0.3, panTo: 0.3 });
addBoom(12.70, 0.13, { hi: 64, lo: 40, dec: 0.38 });
const nodeNotes = [69,72,74,76,77,79,81,84];
for(let k = 0; k < 8; k++){
  const t = 12.85 + k * 0.26;
  addBell(t, nodeNotes[k], 0.026, { decay: 0.48, pan: k % 2 ? 0.20 : -0.20 });
  addTick(t + 0.002, 0.007, { f: 2200 + (k % 4) * 90, decay: 0.013, pan: k % 2 ? 0.22 : -0.22 });
}
addBell(13.20, 84, 0.032, { decay: 0.70, pan: 0 });
addNoiseSweep(17.20, 0.58, 0.060, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.25, panTo: 0.25 });
addBoom(18.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C1 accents (18-34): medium inventory (5 rows + note) ----------
addNoiseSweep(18.10, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
const c1Notes = [69,72,74,79,76];
for(let i = 0; i < 5; i++){
  const t = 19.00 + i * 1.20;
  addBell(t, c1Notes[i], 0.028, { decay: 0.50, pan: i % 2 ? 0.18 : -0.18 });
  addTick(t + 0.002, 0.007, { f: 2150 + i * 70, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(29.65, 81, 0.034, { decay: 0.62, pan: -0.14 });
addBell(30.45, 84, 0.030, { decay: 0.60, pan: 0.14 });
addBell(31.20, 79, 0.026, { decay: 0.58, pan: 0 });
addNoiseSweep(33.30, 0.58, 0.060, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.25, panTo: 0.25 });
addBoom(34.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C2 accents (34-50): 8-hop ring + sizes ----------
addNoiseSweep(34.10, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
for(let i = 0; i < 8; i++){
  addTick(34.92 + i * 0.55, 0.007, { f: 2100 + (i % 4) * 90, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(35.20, 72, 0.034, { decay: 0.55, pan: -0.18 });
for(let k = 0; k < 8; k++){
  const t = 35.20 + k * 0.22;
  addBell(t, nodeNotes[7 - k], 0.022, { decay: 0.44, pan: k % 2 ? 0.18 : -0.18 });
}
addBell(39.30, 84, 0.040, { decay: 0.68, pan: 0 });
addBell(42.50, 76, 0.028, { decay: 0.56, pan: -0.14 });
addBell(46.00, 79, 0.028, { decay: 0.56, pan: 0.14 });
addNoiseSweep(49.25, 0.62, 0.062, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(50.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C3 accents (50-80): measured 01-04 + Piet PNG ----------
addNoiseSweep(50.10, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
for(let i = 0; i < 4; i++){
  addTick(50.62 + i * 0.35, 0.008, { f: 2100 + i * 80, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(50.62, 72, 0.028, { decay: 0.50, pan: -0.16 });
addBell(51.32, 76, 0.026, { decay: 0.50, pan: 0.16 });
// 02/03 detail (55.0)
addBell(55.05, 74, 0.032, { decay: 0.55, pan: -0.18 });
addBell(56.40, 77, 0.028, { decay: 0.54, pan: 0.18 });
addBell(57.10, 79, 0.026, { decay: 0.54, pan: -0.12 });
// Piet PNG image (61.7) + zoom (62.5) + 11 byte columns (64.4 + 0.11 i)
addNoiseSweep(61.40, 0.44, 0.036, { kind: 'whoosh', f0: 650, f1: 2000, panFrom: -0.2, panTo: 0.2 });
addBell(61.75, 79, 0.034, { decay: 0.58, pan: 0.14 });
addNoiseSweep(62.22, 0.48, 0.030, { kind: 'whoosh', f0: 750, f1: 2200, panFrom: -0.25, panTo: 0.25 });
addBell(62.55, 76, 0.030, { decay: 0.56, pan: -0.14 });
for(let i = 0; i < 11; i++){
  const t = 64.40 + i * 0.11;
  addTick(t, 0.007, { f: 2150 + (i % 5) * 70, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(64.80, 84, 0.026, { decay: 0.52, pan: 0.12 });
// decode (66.5) / cmd (69.5) / out (72.0) / tail (76.5)
addBell(66.55, 81, 0.034, { decay: 0.60, pan: -0.16 });
addBell(67.60, 74, 0.028, { decay: 0.56, pan: 0.16 });
addBell(69.55, 76, 0.032, { decay: 0.54, pan: -0.14 });
for(let i = 0; i < 3; i++) addTick(69.70 + i * 0.55, 0.008, { f: 2200 + i * 80, decay: 0.014, pan: i % 2 ? 0.22 : -0.22 });
addBell(72.05, 84, 0.038, { decay: 0.66, pan: 0.10 });
addBell(73.60, 79, 0.028, { decay: 0.56, pan: -0.14 });
addBell(76.50, 72, 0.030, { decay: 0.58, pan: 0.14 });
addBell(77.40, 76, 0.028, { decay: 0.58, pan: -0.12 });
addBell(78.20, 79, 0.026, { decay: 0.58, pan: 0.12 });
addNoiseSweep(79.30, 0.66, 0.064, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(80.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C4 accents (80-112): measured 05-08, MIDI window, Vlt.exe ----------
addNoiseSweep(80.10, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
for(let i = 0; i < 4; i++){
  addTick(80.62 + i * 0.30, 0.008, { f: 2100 + i * 80, decay: 0.013, pan: i % 2 ? 0.22 : -0.22 });
}
addBell(80.62, 72, 0.028, { decay: 0.50, pan: -0.16 });
addBell(81.22, 76, 0.026, { decay: 0.50, pan: 0.16 });
// Vala card (85.0) + 6 facts (87.4 + 0.5 i)
addBell(85.05, 74, 0.032, { decay: 0.55, pan: -0.18 });
const factNotes2 = [72,74,76,79,81,84];
for(let i = 0; i < 6; i++){
  const t = 87.40 + i * 0.50;
  addBell(t, factNotes2[i], 0.026, { decay: 0.46, pan: i % 2 ? 0.18 : -0.18 });
  addTick(t + 0.002, 0.007, { f: 2150 + i * 70, decay: 0.012, pan: i % 2 ? 0.22 : -0.22 });
}
// pre-roll (90.5): last BGM gesture, then a soft riser into the slow MIDI replay
addNoiseSweep(90.18, 0.40, 0.032, { kind: 'whoosh', f0: 650, f1: 1800, panFrom: -0.2, panTo: 0.2 });
addBell(90.52, 76, 0.030, { decay: 0.50, pan: -0.14 });
addNoiseSweep(91.05, 0.90, 0.046, { kind: 'riser', f0: 500, f1: 2600, panFrom: -0.25, panTo: 0.25 });
// NOTE: 92.0 - 98.5 is kept quiet; the slowed 08_qr.mid excerpt plays there.
// Vlt.exe (98.9) + close (102.6)
addBell(99.00, 72, 0.034, { decay: 0.58, pan: -0.16 });
addBell(99.75, 76, 0.028, { decay: 0.56, pan: 0.16 });
addBell(100.60, 79, 0.028, { decay: 0.56, pan: -0.12 });
addBell(101.45, 81, 0.026, { decay: 0.58, pan: 0.12 });
addBell(102.65, 84, 0.040, { decay: 0.66, pan: 0 });
addBell(103.80, 76, 0.028, { decay: 0.58, pan: -0.14 });
addNoiseSweep(105.32, 0.66, 0.064, { kind: 'riser', f0: 420, f1: 4200, panFrom: -0.2, panTo: 0.2 });
addBoom(106.00, 0.12, { hi: 64, lo: 40, dec: 0.38 });

// ---------- C5 accents (106-122): closed ring + second lap ----------
addNoiseSweep(106.10, 0.42, 0.036, { kind: 'whoosh', f0: 700, f1: 2100, panFrom: -0.3, panTo: 0.3 });
for(let i = 0; i < 8; i++){
  addTick(106.52 + i * 0.18, 0.008, { f: 2150 + (i % 4) * 80, decay: 0.014, pan: i % 2 ? 0.24 : -0.24 });
}
addBell(106.55, 72, 0.030, { decay: 0.52, pan: -0.16 });
addBell(109.42, 84, 0.038, { decay: 0.64, pan: 0 });
addBell(110.85, 79, 0.032, { decay: 0.58, pan: 0.16 });
for(let i = 0; i < 3; i++) addTick(110.90 + i * 0.42, 0.008, { f: 2200 + i * 90, decay: 0.014, pan: i % 2 ? 0.22 : -0.22 });
addBell(112.30, 76, 0.028, { decay: 0.58, pan: -0.14 });
addBell(114.40, 81, 0.030, { decay: 0.60, pan: 0.14 });
addBell(116.80, 72, 0.028, { decay: 0.58, pan: -0.16 });
addBell(118.60, 76, 0.028, { decay: 0.60, pan: 0.16 });
addNoiseSweep(121.25, 0.68, 0.062, { kind: 'riser', f0: 420, f1: 4000, panFrom: -0.2, panTo: 0.2 });
addBoom(122.00, 0.13, { hi: 64, lo: 40, dec: 0.42 });

// ---------- C6 accents (122-134): card + closing + credits ----------
addBell(122.35, 72, 0.036, { decay: 0.70, pan: -0.18 });
addBell(123.40, 76, 0.030, { decay: 0.62, pan: 0.16 });
addBell(124.65, 79, 0.034, { decay: 0.64, pan: -0.14 });
addBell(125.30, 84, 0.030, { decay: 0.62, pan: 0.14 });
// closing badge (128.4): stop here, no future teaser
addNoiseSweep(128.20, 1.60, 0.034, { kind: 'air', f0: 300, f1: 1500, panFrom: -0.4, panTo: 0.4 });
const closingBells = [[128.50, 72, -0.22], [128.75, 76, -0.08], [129.00, 79, 0.08], [129.25, 84, 0.22]];
for(const [t, m, p] of closingBells) addBell(t, m, 0.034, { decay: 0.60, pan: p });
const endBells = [[129.95, 76, 0.044, -0.20], [130.80, 81, 0.042, 0.18], [131.60, 84, 0.038, -0.14]];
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
  ['open dong', 0.12], ['zoom panel', 3.45], ['npiet cmd', 7.4], ['ring title', 12.7],
  ['C1 inventory', 18.0], ['C1 note', 29.65], ['C2 ring', 34.0], ['C2 total', 39.3],
  ['C3 table', 50.0], ['C3 detail', 55.05], ['Piet image', 61.75], ['decode', 66.55],
  ['C3 cmd', 69.55], ['C4 table', 80.0], ['Vala card', 85.05], ['MIDI facts', 87.4],
  ['pre-roll', 90.52], ['Vlt.exe', 99.0], ['ring close', 102.65], ['C5 table', 106.0],
  ['lap 2', 110.85], ['outro', 122.0], ['closing', 128.5]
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
console.log('MIDI gap ' + MIDI_WINDOW.a + '-' + MIDI_WINDOW.b + 's RMS ' + seg(MIDI_WINDOW.a + 0.2, MIDI_WINDOW.b - 0.2).toFixed(1) + ' dBFS (must be far below the MIDI layer)');

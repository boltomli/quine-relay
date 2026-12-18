// music.mjs — procedural, deterministic 30 s soundtrack for 《Uroboros》 (no samples, no models, no npm)
// Output: out/uroboros-bgm.wav (48 kHz stereo 16-bit PCM, exactly 30.000 s)
// Run:    node music.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'uroboros-bgm.wav');
const SR = 48000, DUR = 30, NS = SR * DUR, TAU = Math.PI * 2;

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
    const v = amp * e * s;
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
    const v = amp * e * (Math.sin(TAU * ph) + 0.5 * lp);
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
    const v = amp * e * lp2 * 1.8;
    const idx = i0 + i; if(idx >= NS) break;
    dry[0][idx] += v * gl; dry[1][idx] += v * gr;
    wet[0][idx] += v * gl * send; wet[1][idx] += v * gr * send;
  }
}

// ---------- score ----------
// A minor / C major, 80 BPM (pulse = 0.75 s), pulse grid anchored at 8.0 s so hero beats land on 8.0 + 1.5k.
const pads = [
  [0.00, 3.00, [45, 52, 60, 71], 0.078, { att: 1.35, rel: 1.1, cut: 850 }],
  [3.00, 5.35, [41, 48, 57, 64, 67], 0.086, { att: 0.9, rel: 1.0, cut: 1050 }],
  [5.25, 8.05, [43, 50, 59, 64, 69], 0.090, { att: 0.75, rel: 0.8, cut: 1200 }],
  [8.00, 11.00, [45, 52, 60, 64, 71], 0.088, { att: 0.22, rel: 0.5, cut: 1300 }],
  [11.00, 14.00, [41, 48, 57, 64, 67], 0.088, { att: 0.22, rel: 0.5, cut: 1300 }],
  [14.00, 17.00, [48, 55, 64, 67, 74], 0.088, { att: 0.22, rel: 0.5, cut: 1300 }],
  [17.00, 20.00, [43, 50, 59, 64, 69], 0.092, { att: 0.22, rel: 0.5, cut: 1350 }],
  [20.00, 22.55, [41, 48, 57, 64, 67], 0.078, { att: 0.5, rel: 0.7, cut: 1000 }],
  [22.50, 25.05, [48, 55, 64, 67, 74], 0.088, { att: 0.35, rel: 0.6, cut: 1150 }],
  [25.00, 27.55, [41, 48, 57, 64, 72], 0.084, { att: 0.45, rel: 0.7, cut: 1100 }],
  [27.50, 30.00, [48, 55, 60, 64, 67, 72], 0.090, { att: 0.4, rel: 1.4, cut: 1050 }],
];
for(const [a, b, notes, amp, o] of pads) addPad(a, b, notes, amp, o);

// bass plucks
const bass = [[6.50, 43, 0.070], [7.25, 43, 0.080]];
const rootAt = (t) => t < 11.0 ? 45 : t < 14.0 ? 41 : t < 17.0 ? 36 : t < 20.0 ? 43 : t < 22.5 ? 41 : t < 25.0 ? 36 : t < 27.5 ? 41 : 36;
for(let k = 0; k < 16; k++){
  const t = 8.0 + 0.75 * k;
  bass.push([t, rootAt(t), k % 2 === 0 ? 0.155 : 0.125]);
}
bass.push([20.00, 41, 0.085], [21.50, 41, 0.065], [22.50, 36, 0.125], [23.75, 36, 0.075], [25.00, 41, 0.105], [26.25, 41, 0.070], [27.50, 36, 0.115], [29.00, 36, 0.060]);
for(const [t, m, a] of bass) addPluck(t, m, a, { decay: 0.32, send: 0.22 });

// eighth-note ticks (0.375 s) through the ring section, plus a few soft ones in the terminal section
for(let q = 0; 8.0 + 0.375 * q <= 19.3; q++){
  const t = 8.0 + 0.375 * q;
  const beat = q % 4 === 0, quarter = q % 2 === 0;
  const pickup = q % 4 === 1; // soften the off-beat tick right before each hero bell so the bell reads as the downbeat accent
  addTick(t + 0.0005, pickup ? 0.008 : beat ? 0.050 : quarter ? 0.032 : 0.019, { f: beat ? 2900 : 2250, decay: 0.019, pan: q % 2 ? -0.28 : 0.28 });
}
for(const t of [20.0, 20.75, 21.5]) addTick(t, 0.020, { f: 2100, decay: 0.018, pan: 0 });

// typing ticks (S1: 10 chars over 0.82 s from 0.30 s, Enter at 1.28 s)
for(let k = 0; k < 10; k++) addTick(0.30 + 0.082 * k, 0.028, { f: 1900, decay: 0.011, pan: -0.12 + 0.024 * k, send: 0.10 });
addTick(1.28, 0.046, { f: 1500, decay: 0.016, pan: 0, send: 0.14 });

// title slam 1.45 s
addBoom(1.45, 0.30, { hi: 64, lo: 40, dec: 0.42 });
addNoiseSweep(1.45, 0.5, 0.10, { kind: 'whoosh', f0: 300, f1: 900, send: 0.3 });
addBell(1.47, 81, 0.026, { decay: 0.9, pan: -0.25 });
addBell(1.47, 88, 0.018, { decay: 0.8, pan: 0.25 });

// S2: gather air 3.0-5.0, push-in whoosh 5.25-6.75, excerpt card chime 6.5, riser 6.6-8.0
addNoiseSweep(3.0, 2.0, 0.032, { kind: 'air', f0: 260, f1: 900, panFrom: -0.3, panTo: 0.3 });
addNoiseSweep(5.25, 1.5, 0.070, { kind: 'whoosh', f0: 480, f1: 2400, panFrom: -0.45, panTo: 0.45 });
addBell(6.50, 76, 0.038, { decay: 0.55, pan: -0.25 });
addBell(6.58, 84, 0.028, { decay: 0.55, pan: 0.25 });
addNoiseSweep(6.60, 1.40, 0.085, { kind: 'riser', f0: 380, f1: 5200, panFrom: 0.15, panTo: -0.15 });
addBoom(8.00, 0.15, { hi: 70, lo: 44, dec: 0.34 });

// S3: 8 hero beats — fly whoosh at 8.0+1.5k (0.45 s), bell at dwell start 8.45+1.5k
const melody = [76, 81, 84, 81, 79, 86, 83, 79];
const melPan = [-0.30, 0.25, -0.20, 0.20, -0.25, 0.30, -0.15, 0.20];
for(let k = 0; k < 8; k++){
  addNoiseSweep(8.0 + 1.5 * k, 0.45, 0.050, { kind: 'whoosh', f0: 900, f1: 2800, panFrom: -0.3, panTo: 0.3, send: 0.35 });
  addBell(8.45 + 1.5 * k, melody[k], k === 3 ? 0.075 : 0.112, { decay: 0.60, pan: melPan[k] });
}

// MIDI hero (12.95-14.0): music-box arpeggio using the real Vala_Velato sequence (9 notes per byte, pitches 60+v)
// a = {0,9,7,4,5,c/100*7/6+1,c%100/10*7/6+1,c%10*7/6+1,7}; c from the first bytes of QR.rb (newlines stripped)
const qrStream = fs.readFileSync(path.join(here, '..', '..', 'QR.rb'), 'latin1').replace(/\r?\n/g, '');
const velatoPitches = [];
for(const ch of qrStream.slice(0, 2)){
  const c = ch.charCodeAt(0) & 255;
  const d0 = Math.floor(c / 100), d1 = Math.floor((c % 100) / 10), d2 = c % 10;
  const seq = [0, 9, 7, 4, 5, Math.floor(d0 * 7 / 6) + 1, Math.floor(d1 * 7 / 6) + 1, Math.floor(d2 * 7 / 6) + 1, 7];
  for(const v of seq) velatoPitches.push(60 + v);
}
for(let j = 0; j < velatoPitches.length; j++){
  addBell(12.98 + 0.048 * j, velatoPitches[j] + 12, 0.016, { decay: 0.16, dur: 0.8, pan: j % 2 ? 0.35 : -0.35, send: 0.5 });
}

// loop closure 19.0 s (pulses at 19.00 and 19.14)
addNoiseSweep(18.60, 0.45, 0.050, { kind: 'riser', f0: 700, f1: 5200, panFrom: -0.2, panTo: 0.2 });
addBell(19.00, 81, 0.050, { decay: 1.1, pan: 0 });
addBell(19.00, 88, 0.068, { decay: 0.9, pan: -0.25 });
addBell(19.14, 93, 0.058, { decay: 0.9, pan: 0.25 });
addBoom(19.00, 0.10, { hi: 66, lo: 42, dec: 0.40 });

// S3 -> S4 transition
addNoiseSweep(19.82, 0.40, 0.058, { kind: 'whoosh', f0: 2200, f1: 560, panFrom: 0.3, panTo: -0.3 });
addBoom(20.00, 0.09, { hi: 62, lo: 40, dec: 0.38 });

// S4: '0' appears at 22.72 s — confirmation bell (C add9), then soft check chime 23.0-23.35
addBell(22.72, 76, 0.082, { decay: 0.70, pan: -0.20 });
addBell(22.81, 79, 0.066, { decay: 0.72, pan: 0.12 });
addBell(22.90, 84, 0.074, { decay: 0.95, pan: 0.26 });
addBell(23.08, 91, 0.030, { decay: 1.0, pan: -0.15 });

// S5: end card 25.0 s — echo of the hero melody over Fmaj7 -> C
addNoiseSweep(24.50, 0.55, 0.036, { kind: 'riser', f0: 500, f1: 4200, panFrom: 0.2, panTo: -0.2 });
addBoom(25.00, 0.10, { hi: 64, lo: 41, dec: 0.42 });
const endBells = [[25.12, 76, 0.062, -0.22], [25.62, 81, 0.056, 0.20], [26.12, 84, 0.058, -0.14], [26.62, 81, 0.048, 0.24], [27.62, 79, 0.056, -0.18], [28.25, 84, 0.048, 0.20], [29.15, 76, 0.040, 0]];
for(const [t, m, a, p] of endBells) addBell(t, m, a, { decay: 0.75, pan: p });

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
const WET = 0.30;

// ---------- master: high-pass 25 Hz, fades, normalize, WAV ----------
const hpA = 1 / (1 + TAU * 25 / SR);
const outL = new Float32Array(NS), outR = new Float32Array(NS);
let peak = 0, prevInL = 0, prevInR = 0, hpL = 0, hpR = 0;
for(let i = 0; i < NS; i++){
  const t = i / SR;
  const inL = dry[0][i] + rvL[i] * WET, inR = dry[1][i] + rvR[i] * WET;
  hpL = hpA * (hpL + inL - prevInL); prevInL = inL;
  hpR = hpA * (hpR + inR - prevInR); prevInR = inR;
  const fade = smooth(0, 0.06, t) * (1 - smooth(29.10, 29.80, t));
  const l = hpL * fade, r = hpR * fade;
  outL[i] = l; outR[i] = r;
  const p = Math.max(Math.abs(l), Math.abs(r));
  if(p > peak) peak = p;
}
// target: peak about -2.5 dBFS; soft-limit only if above
const TARGET_PEAK = 0.75;
const gain = Math.min(4.0, TARGET_PEAK / peak);
const wav = Buffer.alloc(44 + NS * 4);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + NS * 4, 4); wav.write('WAVE', 8);
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(NS * 4, 40);
const rndD = mulberry32(12345);
let off = 44;
for(let i = 0; i < NS; i++){
  const dl = (rndD() - rndD()) / 32768, dr = (rndD() - rndD()) / 32768;
  let l = clamp(outL[i] * gain + dl, -0.9999, 0.9999);
  let r = clamp(outR[i] * gain + dr, -0.9999, 0.9999);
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
  for(let i = a; i < a + hop; i++){ const v = (outL[i] + outR[i]) * 0.5 * gain; s += v * v; }
  fr[f] = Math.sqrt(s / hop);
}
const db = (x) => 20 * Math.log10(Math.max(x, 1e-7));
const expected = [['title slam', 1.45], ['ring start', 8.0], ['hero 0 (Rust)', 8.45], ['hero 1 (Scheme)', 9.95], ['hero 2 (S-Lang)', 11.45], ['hero 3 (MIDI)', 12.95], ['hero 4 (Ook)', 14.45], ['hero 5 (PNG)', 15.95], ['hero 6 (R)', 17.45], ['hero 7 (QR.rb)', 18.95], ['loop chime', 19.0], ['terminal in', 20.0], ['zero 0', 22.72], ['end card', 25.0]];
for(const [name, t] of expected){
  const a = Math.max(0, Math.floor((t - 0.02) / 0.005)), b = Math.min(nfr - 1, Math.floor((t + 0.08) / 0.005));
  let pk = 0; for(let f = a; f <= b; f++) pk = Math.max(pk, fr[f]);
  const pa = Math.max(0, Math.floor((t - 0.15) / 0.005)), pb = Math.max(1, Math.floor((t - 0.03) / 0.005));
  let base = 0; for(let f = pa; f < pb; f++) base += fr[f]; base /= Math.max(1, pb - pa);
  console.log('sync  ' + t.toFixed(2).padStart(5) + 's  ' + name.padEnd(16) + ' hit=' + db(pk).toFixed(1).padStart(6) + ' dBFS  pre=' + db(base).toFixed(1).padStart(6) + ' dBFS  jump=+' + (db(pk) - db(base)).toFixed(1) + ' dB');
}
const seg = (a, b) => { let s = 0, c = 0; for(let i = Math.round(a * SR); i < Math.round(b * SR); i++){ const v = ((outL[i] + outR[i]) * 0.5 * gain); s += v * v; c++; } return db(Math.sqrt(s / Math.max(1, c))); };
console.log('loop edges: 0.00-0.05s ' + seg(0, 0.05).toFixed(1) + ' dBFS   29.90-30.00s ' + seg(29.9, 30.0).toFixed(1) + ' dBFS');

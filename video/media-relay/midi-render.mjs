// midi-render.mjs — parse 08_qr.mid and synthesise a slowed, softened arrangement
// of its opening characters for the video soundtrack.
//
// The video does not play the MIDI at its raw 960 notes/second (that is a
// dense data stream, harsh on the ear). It takes the real note sequence of the
// first MIDI_SLOW.chars characters (9 notes each) and replays it slowly:
// one note every MIDI_SLOW.noteDt seconds, MIDI_SLOW.groupGap between
// characters, with a soft bell-like timbre, gentle stereo spread and a short
// reverb, plus a ring-out tail (MIDI_PLAY = 6.5 s). The pitches are exactly
// the MIDI's own notes — nothing is composed on top.
//
// Zero external assets: tiny Standard MIDI File parser + additive sine
// synthesis, rendered to a 48 kHz stereo 16-bit WAV. Deterministic.
//
//   node video/media-relay/midi-render.mjs [--midi <file>] [--out <wav>]
//
// Outputs:
//   video/media-relay/out/08_qr-midi.wav   slow/soft video excerpt (MIDI_PLAY s)
//   video/media-relay/out/08_qr-midi.json  parsed facts + slow notes + RMS frames
//
// Exports parseMidi / renderMidi / renderSlow / buildSlowNotes / writeWav for extract-data.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIDI_PLAY, MIDI_SLOW } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const SR = 48000;
const VIDEO_FPS = 30;

export function parseMidi(buf) {
  if (buf.length < 14 || buf.toString('ascii', 0, 4) !== 'MThd') throw new Error('not a MIDI file (missing MThd)');
  const headerLength = buf.readUInt32BE(4);
  const format = buf.readUInt16BE(8);
  const tracks = buf.readUInt16BE(10);
  const division = buf.readUInt16BE(12);
  if (buf[12] & 0x80) throw new Error('SMPTE time division is not supported');
  let off = 8 + headerLength;
  const notes = [];
  const active = new Map();
  let tempoUs = 500000;
  let lastTick = 0;
  let trackIndex = 0;
  while (off + 8 <= buf.length) {
    const tag = buf.toString('ascii', off, off + 4);
    const len = buf.readUInt32BE(off + 4);
    if (tag !== 'MTrk') throw new Error('unexpected chunk ' + tag);
    const data = buf.subarray(off + 8, off + 8 + len);
    let p = 0;
    let tick = 0;
    let status = 0;
    while (p < data.length) {
      let delta = 0;
      for (;;) {
        const c = data[p++];
        delta = (delta << 7) | (c & 0x7f);
        if (!(c & 0x80)) break;
      }
      tick += delta;
      let b = data[p];
      if (b & 0x80) {
        status = b;
        p++;
      }
      if (status === 0xff) {
        const type = data[p++];
        let l = 0;
        for (;;) {
          const c = data[p++];
          l = (l << 7) | (c & 0x7f);
          if (!(c & 0x80)) break;
        }
        if (type === 0x51 && l === 3) tempoUs = (data[p] << 16) | (data[p + 1] << 8) | data[p + 2];
        p += l;
        if (type === 0x2f) break;
      } else if (status === 0xf0 || status === 0xf7) {
        let l = 0;
        for (;;) {
          const c = data[p++];
          l = (l << 7) | (c & 0x7f);
          if (!(c & 0x80)) break;
        }
        p += l;
      } else {
        const kind = status & 0xf0;
        const n = (kind === 0xc0 || kind === 0xd0) ? 1 : 2;
        const a = data[p];
        const b2 = n === 2 ? data[p + 1] : 0;
        p += n;
        if (kind === 0x90 && b2 > 0) {
          const key = status & 0x0f;
          if (!active.has(key)) active.set(key, []);
          active.get(key).push({ tick: tick, note: a, vel: b2 });
        } else if (kind === 0x80 || (kind === 0x90 && b2 === 0)) {
          const key = status & 0x0f;
          const q = active.get(key);
          if (q && q.length) {
            const on = q.shift();
            notes.push({ start: on.tick, end: Math.max(tick, on.tick + 1), note: on.note, vel: on.vel });
          }
        }
      }
      lastTick = Math.max(lastTick, tick);
    }
    off += 8 + len;
    trackIndex++;
  }
  notes.sort(function (x, y) { return x.start - y.start || x.note - y.note; });
  return {
    format: format,
    tracks: tracks,
    division: division,
    tempoUs: tempoUs,
    trackBytes: buf.length - 8 - headerLength - 8,
    lastTick: lastTick,
    notes: notes
  };
}

function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

export function renderMidi(midi, opts) {
  opts = opts || {};
  const sr = opts.sr || SR;
  const secPerTick = midi.tempoUs / 1e6 / midi.division;
  const ticks = midi.lastTick || (midi.notes.length ? midi.notes[midi.notes.length - 1].end : 0);
  const duration = ticks * secPerTick;
  const total = Math.round(duration * sr);
  const L = new Float32Array(total);
  const R = new Float32Array(total);
  const rel = 0.004; // release tail (s) so 1-tick notes decay instead of clicking
  const attS = 0.0002;
  const relS = 0.0014;
  for (const n of midi.notes) {
    const f = mtof(n.note);
    const t0 = n.start * secPerTick;
    const hold = (n.end - n.start) * secPerTick;
    const i0 = Math.round(t0 * sr);
    const nHold = Math.max(1, Math.round(hold * sr));
    const nRel = Math.round(rel * sr);
    const len = nHold + nRel;
    const amp = 0.22 * (n.vel / 127);
    const pan = ((n.note - 65.5) / 12) * 0.5;
    const gl = Math.cos((pan + 1) * Math.PI / 4);
    const gr = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < len; i++) {
      const idx = i0 + i;
      if (idx >= total) break;
      let e;
      const t = i / sr;
      const att = i < attS * sr ? i / (attS * sr) : 1;
      if (i < nHold) {
        e = att * (0.72 + 0.28 * Math.exp(-t / relS));
      } else {
        const tr = (i - nHold) / sr;
        e = Math.exp(-tr / relS) * Math.max(0, 1 - (i - nHold) / nRel);
      }
      const ph = (i / sr) * f * 2 * Math.PI;
      const s = Math.sin(ph) + 0.34 * Math.sin(2 * ph) + 0.16 * Math.sin(3 * ph);
      const v = amp * e * s;
      L[idx] += v * gl;
      R[idx] += v * gr;
    }
  }
  // normalise to a fixed peak, then 3 ms fade at both ends of the whole track
  let peak = 0;
  for (let i = 0; i < total; i++) {
    const a = Math.abs(L[i]), b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const gain = peak > 0 ? 0.55 / peak : 1;
  const fade = Math.round(0.003 * sr);
  for (let i = 0; i < total; i++) {
    let g = gain;
    if (i < fade) g *= i / fade;
    if (i >= total - fade) g *= (total - 1 - i) / fade;
    L[i] *= g;
    R[i] *= g;
  }
  return { sr: sr, L: L, R: R, duration: duration, secPerTick: secPerTick, ticks: ticks, peakOut: peak * gain };
}

// Slowed, softened presentation of the MIDI's opening characters.
export function slowGroupSpan() { return 9 * MIDI_SLOW.noteDt + MIDI_SLOW.groupGap; }

export function buildSlowNotes(midi, chars) {
  const span = slowGroupSpan();
  const out = [];
  const count = Math.min(midi.notes.length, chars * 9);
  for (let i = 0; i < count; i++) {
    const n = midi.notes[i];
    const ci = Math.floor(i / 9), k = i % 9;
    out.push({
      ci: ci, k: k,
      t: +(ci * span + k * MIDI_SLOW.noteDt).toFixed(4),
      note: n.note, pitch: n.note - 60, vel: n.vel
    });
  }
  return out;
}

function schroeder(chan, spread) {
  const n = chan.length;
  const out = new Float32Array(n);
  const combs = [1694, 1760, 1623, 1548].map(function (d) { return d + spread; });
  for (const d of combs) {
    const buf = new Float32Array(d); let idx = 0, filt = 0;
    for (let i = 0; i < n; i++) {
      const y = buf[idx];
      filt = y * 0.74 + filt * 0.26;
      buf[idx] = chan[i] + filt * 0.80;
      out[i] += y;
      if (++idx >= d) idx = 0;
    }
  }
  const aps = [245 + spread, 605 + spread];
  for (const d of aps) {
    const buf = new Float32Array(d); let idx = 0;
    for (let i = 0; i < n; i++) {
      const b = buf[idx];
      const y = -out[i] + b;
      buf[idx] = out[i] + b * 0.5;
      out[i] = y;
      if (++idx >= d) idx = 0;
    }
  }
  return out;
}

export function renderSlow(midi, slowNotes, opts) {
  opts = opts || {};
  const sr = opts.sr || SR;
  const total = Math.round(MIDI_PLAY * sr);
  const TAU = Math.PI * 2;
  const dryL = new Float32Array(total), dryR = new Float32Array(total);
  const wetL = new Float32Array(total), wetR = new Float32Array(total);
  for (const n of slowNotes) {
    const f = mtof(n.note);
    const pan = ((n.pitch - 5.5) / 11) * 0.58;
    const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    const accent = n.k === 0 ? 1.0 : (n.k === 8 ? 0.84 : 0.80);
    const amp = 0.16 * accent * (n.vel / 127);
    const i0 = Math.round(n.t * sr);
    const dec = 0.30, att = 0.010, dur = 0.72;
    const len = Math.round(dur * sr);
    const det = 1 + ((n.ci % 2) ? 0.0014 : -0.0014);
    for (let i = 0; i < len; i++) {
      const idx = i0 + i; if (idx >= total) break;
      const t = i / sr;
      const u = t < att ? t / att : 1;
      const e = (u * u * (3 - 2 * u)) * Math.exp(-t / dec);
      const vib = 1 + 0.0016 * Math.sin(TAU * 4.6 * t) * Math.min(1, t / 0.18);
      const ph = TAU * f * det * vib * t;
      const s = Math.sin(ph)
        + 0.22 * Math.sin(2 * ph) * Math.exp(-t / (dec * 0.45))
        + 0.07 * Math.sin(3 * ph) * Math.exp(-t / (dec * 0.22));
      const v = amp * e * s;
      dryL[idx] += v * gl; dryR[idx] += v * gr;
      wetL[idx] += v * gl * 0.36; wetR[idx] += v * gr * 0.36;
    }
  }
  const rvL = schroeder(wetL, 0), rvR = schroeder(wetR, 23);
  const WET = 0.30;
  const L = new Float32Array(total), R = new Float32Array(total);
  let peak = 0;
  for (let i = 0; i < total; i++) {
    L[i] = dryL[i] + rvL[i] * WET;
    R[i] = dryR[i] + rvR[i] * WET;
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    if (a > peak) peak = a;
  }
  const target = 0.42;
  const gain = peak > 0 ? target / peak : 1;
  const fadeIn = Math.round(0.02 * sr), fadeOut = Math.round(0.42 * sr);
  for (let i = 0; i < total; i++) {
    let g = gain;
    if (i < fadeIn) g *= i / fadeIn;
    if (i >= total - fadeOut) { const x = (total - 1 - i) / fadeOut; g *= x * x * (3 - 2 * x); }
    L[i] *= g; R[i] *= g;
  }
  return { sr: sr, L: L, R: R, duration: MIDI_PLAY, peakOut: peak * gain };
}

export function writeWav(file, sr, L, R) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  let off = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i]));
    const r = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(file, buf);
  return buf.length;
}

export function frameRms(L, R, sr, fps) {
  const hop = Math.round(sr / fps);
  const nfr = Math.floor(L.length / hop);
  const out = [];
  for (let f = 0; f < nfr; f++) {
    let s = 0;
    const a = f * hop;
    for (let i = a; i < a + hop; i++) {
      const v = (L[i] + R[i]) * 0.5;
      s += v * v;
    }
    out.push(Math.sqrt(s / hop));
  }
  return out;
}

export function buildMidiReport(midi, renderedSlow, slowNotes) {
  const notes = midi.notes;
  const pitchSet = Array.from(new Set(notes.map(function (n) { return n.note; }))).sort(function (a, b) { return a - b; });
  const secPerTick = midi.tempoUs / 1e6 / midi.division;
  const fullTicks = midi.lastTick || (notes.length ? notes[notes.length - 1].end : 0);
  const duration = fullTicks * secPerTick;
  const rms = frameRms(renderedSlow.L, renderedSlow.R, renderedSlow.sr, VIDEO_FPS);
  const rmsPeak = Math.max.apply(null, rms);
  const rmsNorm = rms.map(function (v) { return +(v / (rmsPeak || 1)).toFixed(4); });
  const span = slowGroupSpan();
  let noteRms = 0;
  for (let i = 0; i < renderedSlow.L.length; i++) {
    const v = (renderedSlow.L[i] + renderedSlow.R[i]) * 0.5;
    noteRms += v * v;
  }
  noteRms = Math.sqrt(noteRms / Math.max(1, renderedSlow.L.length));
  return {
    sr: renderedSlow.sr,
    fps: VIDEO_FPS,
    duration: duration,
    ticks: fullTicks,
    division: midi.division,
    format: midi.format,
    tracks: midi.tracks,
    tempoUs: midi.tempoUs,
    secPerTick: secPerTick,
    noteCount: notes.length,
    firstNoteTick: notes.length ? notes[0].start : 0,
    lastNoteEndTick: notes.length ? notes[notes.length - 1].end : 0,
    pitches: pitchSet,
    pitchMin: pitchSet.length ? pitchSet[0] : 0,
    pitchMax: pitchSet.length ? pitchSet[pitchSet.length - 1] : 0,
    notesPerSecond: Math.round(1 / secPerTick),
    slow: {
      chars: MIDI_SLOW.chars,
      noteCount: slowNotes.length,
      noteDt: MIDI_SLOW.noteDt,
      groupGap: MIDI_SLOW.groupGap,
      groupSpan: +span.toFixed(4),
      duration: MIDI_PLAY,
      peak: +renderedSlow.peakOut.toFixed(4),
      rmsDb: +(20 * Math.log10(Math.max(1e-7, noteRms))).toFixed(2),
      notes: slowNotes.map(function (n) { return { ci: n.ci, k: n.k, t: n.t, p: n.pitch }; })
    },
    peak: +renderedSlow.peakOut.toFixed(4),
    rmsFrames: rmsNorm.length,
    rms: rmsNorm,
    rmsDb: rms.map(function (v) { return +(20 * Math.log10(Math.max(1e-6, v))).toFixed(1); })
  };
}

async function main() {
  let midiPath = path.join(root, 'demo', 'media-relay', 'run', 'media', '08_qr.mid');
  if (!fs.existsSync(midiPath)) midiPath = path.join(here, 'fixtures', '08_qr.mid');
  let outWav = path.join(here, 'out', '08_qr-midi.wav');
  let outJson = path.join(here, 'out', '08_qr-midi.json');
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--midi') midiPath = path.resolve(argv[++i]);
    else if (argv[i] === '--out') outWav = path.resolve(argv[++i]);
    else throw new Error('unknown arg ' + argv[i]);
  }
  if (!fs.existsSync(midiPath)) {
    console.error('missing MIDI: ' + midiPath + ' (run demo/media-relay/run.mjs and copy run/media back first)');
    process.exit(1);
  }
  const midi = parseMidi(fs.readFileSync(midiPath));
  const slowNotes = buildSlowNotes(midi, MIDI_SLOW.chars);
  const rendered = renderSlow(midi, slowNotes);
  fs.mkdirSync(path.dirname(outWav), { recursive: true });
  const wavBytes = writeWav(outWav, rendered.sr, rendered.L, rendered.R);
  const report = buildMidiReport(midi, rendered, slowNotes);
  fs.writeFileSync(outJson, JSON.stringify(report) + '\n');
  const p = report.pitches;
  console.log('midi: format=' + midi.format + ' tracks=' + midi.tracks + ' division=' + midi.division
    + ' notes=' + report.noteCount + ' pitches=' + (p.length ? p[0] + '..' + p[p.length - 1] : '-')
    + ' fullDuration=' + report.duration.toFixed(5) + 's');
  console.log('slow: chars=' + report.slow.chars + ' notes=' + report.slow.noteCount
    + ' dt=' + report.slow.noteDt + 's gap=' + report.slow.groupGap + 's duration=' + report.slow.duration + 's'
    + ' peak=' + report.slow.peak + ' rms=' + report.slow.rmsDb + ' dBFS');
  console.log('wav:  ' + path.relative(process.cwd(), outWav) + '  ' + (wavBytes / 1024 / 1024).toFixed(2) + ' MB  '
    + rendered.duration.toFixed(5) + ' s @ ' + rendered.sr + ' Hz stereo  peak=' + rendered.peakOut.toFixed(3));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(function (e) { console.error('MIDI RENDER FAILED:', e.message); process.exitCode = 1; });
}

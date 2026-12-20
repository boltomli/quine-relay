// mix-audio.mjs — lay the slowed, softened 08_qr.mid excerpt over the procedural BGM.
//
// The MIDI excerpt (MIDI_PLAY seconds) plays at MIDI_WINDOW.a inside C4. The BGM
// is ducked inside that window (and music.mjs already leaves it empty), the
// MIDI audio keeps its own level and is faded in/out at the window edges.
//
//   node video/media-relay/music.mjs            # out/media-relay-bgm.wav
//   node video/media-relay/midi-render.mjs      # out/08_qr-midi.wav
//   node video/media-relay/mix-audio.mjs        # out/media-relay-soundtrack.wav
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DURATION, MIDI_PLAY, MIDI_WINDOW } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out', 'media-relay-soundtrack.wav');
const BGM = path.join(here, 'out', 'media-relay-bgm.wav');
const MIDI = path.join(here, 'out', '08_qr-midi.wav');
const SR = 48000;
const NS = SR * DURATION;
const MIDI_GAIN = 1.0;
const BGM_DUCK = 0.55;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function readWav(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not WAV: ' + file);
  let off = 12, fmt = null, data = null;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4);
    const len = b.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = { format: b.readUInt16LE(off + 8), ch: b.readUInt16LE(off + 10), sr: b.readUInt32LE(off + 12), bits: b.readUInt16LE(off + 22) };
    else if (id === 'data') data = b.subarray(off + 8, off + 8 + len);
    off += 8 + len + (len & 1);
  }
  if (!fmt || !data) throw new Error('missing fmt/data in ' + file);
  if (fmt.format !== 1 || fmt.bits !== 16 || fmt.ch !== 2) throw new Error('expected 16-bit stereo PCM WAV: ' + file);
  const n = Math.floor(data.length / 4);
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = data.readInt16LE(i * 4) / 32768;
    R[i] = data.readInt16LE(i * 4 + 2) / 32768;
  }
  return { sr: fmt.sr, L, R };
}
function writeWav(file, L, R) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  let off = 44;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(clamp(L[i], -1, 1) * 32767), off);
    buf.writeInt16LE(Math.round(clamp(R[i], -1, 1) * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(file, buf);
  return buf.length;
}
function segRms(L, R, a, b) {
  let s = 0, c = 0;
  for (let i = Math.round(a * SR); i < Math.round(b * SR) && i < L.length; i++) {
    const v = (L[i] + R[i]) * 0.5;
    s += v * v; c++;
  }
  return Math.sqrt(s / Math.max(1, c));
}
const db = (x) => 20 * Math.log10(Math.max(x, 1e-7));

function main() {
  const bgm = readWav(BGM);
  const midi = readWav(MIDI);
  if (bgm.sr !== SR) throw new Error('bgm sample rate ' + bgm.sr);
  if (midi.sr !== SR) throw new Error('midi sample rate ' + midi.sr);
  const n = Math.min(NS, bgm.L.length);
  if (n !== NS) throw new Error('bgm length ' + (n / SR) + 's != ' + DURATION + 's');
  const mLen = Math.min(midi.L.length, Math.round(MIDI_PLAY * SR));
  const outL = new Float32Array(NS), outR = new Float32Array(NS);
  const wA = MIDI_WINDOW.a, wB = MIDI_WINDOW.a + MIDI_PLAY;
  const fadeIn = 0.010, fadeOut = 0.080;
  const midiOnlyL = new Float32Array(NS), midiOnlyR = new Float32Array(NS);
  for (let i = 0; i < NS; i++) {
    const t = i / SR;
    let duck = 1;
    if (t >= wA - 0.5 && t <= wB + 0.5) {
      const up = smooth(wA - 0.5, wA, t);
      const down = 1 - smooth(wB, wB + 0.5, t);
      duck = 1 - (1 - BGM_DUCK) * Math.min(up, down);
    }
    const bL = bgm.L[i] * duck, bR = bgm.R[i] * duck;
    let mg = 0;
    const k = i - Math.round(wA * SR);
    if (k >= 0 && k < mLen) {
      mg = MIDI_GAIN;
      const tk = k / SR;
      if (tk < fadeIn) mg *= tk / fadeIn;
      if (tk > MIDI_PLAY - fadeOut) mg *= clamp((MIDI_PLAY - tk) / fadeOut, 0, 1);
    }
    const mL = k >= 0 && k < mLen ? midi.L[k] * mg : 0;
    const mR = k >= 0 && k < mLen ? midi.R[k] * mg : 0;
    midiOnlyL[i] = mL; midiOnlyR[i] = mR;
    outL[i] = bL + mL;
    outR[i] = bR + mR;
  }
  // safety: if peaks exceed 0.98 scale everything down (deterministic)
  let peak = 0;
  for (let i = 0; i < NS; i++) peak = Math.max(peak, Math.abs(outL[i]), Math.abs(outR[i]));
  const gain = peak > 0.98 ? 0.98 / peak : 1;
  if (gain !== 1) {
    for (let i = 0; i < NS; i++) { outL[i] *= gain; outR[i] *= gain; midiOnlyL[i] *= gain; midiOnlyR[i] *= gain; }
  }
  const bytes = writeWav(OUT, outL, outR);
  const midiRms = segRms(midiOnlyL, midiOnlyR, wA + 0.2, wB - 0.2);
  const bgmA = segRms(bgm.L, bgm.R, wA + 0.2, wB - 0.2);
  const mixWin = segRms(outL, outR, wA + 0.2, wB - 0.2);
  const bgmAll = segRms(outL, outR, 0, wA - 1);
  const tail = segRms(outL, outR, wB + 1, DURATION);
  console.log('wrote ' + path.relative(process.cwd(), OUT) + '  ' + (NS / SR).toFixed(3) + 's  ' + (bytes / 1024 / 1024).toFixed(1) + ' MB  peak=' + (peak * gain).toFixed(3));
  console.log('MIDI window ' + wA.toFixed(2) + '-' + wB.toFixed(2) + 's: midi=' + db(midiRms).toFixed(1) + ' dBFS  bgm=' + db(bgmA).toFixed(1) + ' dBFS  mix=' + db(mixWin).toFixed(1) + ' dBFS  (mix - bgm = +' + (db(mixWin) - db(bgmA)).toFixed(1) + ' dB)');
  console.log('before window ' + db(bgmAll).toFixed(1) + ' dBFS   after window ' + db(tail).toFixed(1) + ' dBFS');
  if (db(mixWin) < -35) throw new Error('MIDI window is too quiet: ' + db(mixWin).toFixed(1) + ' dBFS');
  if (db(mixWin) - db(bgmA) < 8) throw new Error('MIDI is not clearly above the ducked BGM');
  // whole seconds inside the window must be non-silent (guard against an all-gap render)
  const fullBlocks = Math.floor(MIDI_PLAY + 1e-9);
  for (let s = 0; s < fullBlocks; s++) {
    const r = db(segRms(midiOnlyL, midiOnlyR, wA + s, wA + s + 1));
    if (r < -40) throw new Error('MIDI silent at ' + (wA + s) + 's: ' + r.toFixed(1) + ' dBFS');
  }
  console.log('MIDI window check: ' + fullBlocks + '/' + fullBlocks + ' one-second blocks above -40 dBFS');
}
main();

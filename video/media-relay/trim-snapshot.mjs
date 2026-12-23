// Trims demo/media-relay/run/report.json into the committed snapshot used by
// video/media-relay/extract-data.mjs, and refreshes the tracked fixtures.
//
//   node demo/media-relay/run.mjs          # or run inside the demo container
//   node video/media-relay/midi-render.mjs # writes out/08_qr-midi.json
//   node video/media-relay/trim-snapshot.mjs
//
// Copies the medium carriers (04_qr.png, 02_qr.pdf, 08_qr.mid) and the derived
// MIDI report (out/08_qr-midi.json) into video/media-relay/fixtures/, rasterizes
// 02_qr.pdf into fixtures/02_qr-page.png with gs, and records byte sizes and
// sha256 for every fixture so extract-data.mjs can assert them without needing
// demo/media-relay/run/ or gs at site-build time.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const runDir = path.join(root, 'demo', 'media-relay', 'run');
const reportPath = path.join(runDir, 'report.json');
const fixturesDir = path.join(here, 'fixtures');

if (!fs.existsSync(reportPath)) {
  console.error('missing ' + path.relative(process.cwd(), reportPath) + ' — run demo/media-relay/run.mjs first');
  process.exit(1);
}
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
if (!report.ok) throw new Error('media-relay report not ok');
if (!report.lap2 || report.lap2.match !== true) throw new Error('media-relay lap2 not ok');
if (!Array.isArray(report.hops) || report.hops.length !== 8) throw new Error('media-relay hops length');

const hopKeys = ['hop', 'key', 'name', 'medium', 'tool', 'input', 'prints', 'closes', 'bytes', 'sha256', 'stages', 'match', 'pngCheck', 'pdfCheck', 'midiCheck'];
function pick(obj, keys) {
  const out = {};
  for (const k of keys) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}
function fixtureInfo(name, buf) {
  return { file: 'video/media-relay/fixtures/' + name, bytes: buf.length, sha256: sha256(buf) };
}
function copyCarrier(rel) {
  const abs = path.join(runDir, 'media', rel);
  if (!fs.existsSync(abs)) throw new Error('missing media carrier: ' + path.relative(root, abs));
  fs.mkdirSync(fixturesDir, { recursive: true });
  const buf = fs.readFileSync(abs);
  fs.writeFileSync(path.join(fixturesDir, rel), buf);
  return fixtureInfo(rel, buf);
}

const snap = {
  generatedAt: report.generatedAt,
  ok: report.ok,
  order: report.order,
  generatorBytes: report.generatorBytes,
  totalBytes: report.totalBytes,
  lap2: report.lap2,
  sizes: report.sizes,
  hops: report.hops.map(function (h) {
    const r = pick(h, hopKeys);
    const artifacts = {};
    if (h.artifacts && h.artifacts.png) artifacts.png = h.artifacts.png;
    if (h.artifacts && h.artifacts.pdf) artifacts.pdf = h.artifacts.pdf;
    if (h.artifacts && h.artifacts.midi) artifacts.midi = h.artifacts.midi;
    r.artifacts = artifacts;
    return r;
  }),
  media: {
    png: copyCarrier('04_qr.png'),
    pdf: copyCarrier('02_qr.pdf'),
    midi: copyCarrier('08_qr.mid')
  }
};

// PostScript printed page: rasterize 02_qr.pdf into fixtures/02_qr-page.png with gs.
// The site build itself does not need gs — it reads the committed fixture.
const pageFile = '02_qr-page.png';
const pageAbs = path.join(fixturesDir, pageFile);
const gr = spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=png16m', '-r160', '-dFirstPage=1', '-dLastPage=1', '-sOutputFile=' + pageAbs, path.join(fixturesDir, '02_qr.pdf')], { encoding: 'utf8' });
if (gr.error || gr.status !== 0) {
  if (fs.existsSync(pageAbs)) {
    console.warn('gs unavailable — keeping existing fixtures/' + pageFile);
  } else {
    throw new Error('gs rasterize failed and no existing fixtures/' + pageFile + ': ' + (gr.error ? String(gr.error) : String(gr.stderr || '').slice(0, 300)));
  }
}
const pageBuf = fs.readFileSync(pageAbs);
snap.media.page = fixtureInfo(pageFile, pageBuf);

// Derived MIDI report written by midi-render.mjs.
const midiJsonSrc = path.join(here, 'out', '08_qr-midi.json');
if (!fs.existsSync(midiJsonSrc)) {
  console.error('missing ' + path.relative(process.cwd(), midiJsonSrc) + ' — run video/media-relay/midi-render.mjs first');
  process.exit(1);
}
const midiJsonBuf = fs.readFileSync(midiJsonSrc);
fs.mkdirSync(fixturesDir, { recursive: true });
fs.writeFileSync(path.join(fixturesDir, '08_qr-midi.json'), midiJsonBuf);
snap.media.midiJson = fixtureInfo('08_qr-midi.json', midiJsonBuf);

const outPath = path.join(here, 'run-snapshot.json');
fs.writeFileSync(outPath, JSON.stringify(snap, null, 2) + '\n');
console.log('wrote ' + path.relative(process.cwd(), outPath));
console.log('  hops=' + snap.hops.length + '  generator=' + snap.generatorBytes + 'B  total=' + snap.totalBytes + 'B');
console.log('  png=' + snap.media.png.bytes + 'B (' + snap.media.png.sha256.slice(0, 12) + ')  pdf=' + snap.media.pdf.bytes + 'B (' + snap.media.pdf.sha256.slice(0, 12) + ')  midi=' + snap.media.midi.bytes + 'B (' + snap.media.midi.sha256.slice(0, 12) + ')');
console.log('  page=' + snap.media.page.bytes + 'B (' + snap.media.page.sha256.slice(0, 12) + ')  midiJson=' + snap.media.midiJson.bytes + 'B (' + snap.media.midiJson.sha256.slice(0, 12) + ')');

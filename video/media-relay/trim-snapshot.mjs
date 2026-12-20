// Trims demo/media-relay/run/report.json into the committed snapshot used by
// video/media-relay/extract-data.mjs.
//
//   node demo/media-relay/run.mjs          # or run inside the demo container
//   node video/media-relay/trim-snapshot.mjs
//
// Also records the medium carriers (04_qr.png, 02_qr.pdf, 08_qr.mid) with byte
// size and sha256 so extract-data.mjs can assert them.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const runDir = path.join(root, 'demo', 'media-relay', 'run');
const reportPath = path.join(runDir, 'report.json');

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
function mediaInfo(rel) {
  const abs = path.join(runDir, 'media', rel);
  if (!fs.existsSync(abs)) throw new Error('missing media carrier: ' + path.relative(root, abs));
  const buf = fs.readFileSync(abs);
  return { file: 'demo/media-relay/run/media/' + rel, bytes: buf.length, sha256: sha256(buf) };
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
    png: mediaInfo('04_qr.png'),
    pdf: mediaInfo('02_qr.pdf'),
    midi: mediaInfo('08_qr.mid')
  }
};

const outPath = path.join(here, 'run-snapshot.json');
fs.writeFileSync(outPath, JSON.stringify(snap, null, 2) + '\n');
console.log('wrote ' + path.relative(process.cwd(), outPath));
console.log('  hops=' + snap.hops.length + '  generator=' + snap.generatorBytes + 'B  total=' + snap.totalBytes + 'B');
console.log('  png=' + snap.media.png.bytes + 'B (' + snap.media.png.sha256.slice(0, 12) + ')  pdf=' + snap.media.pdf.bytes + 'B (' + snap.media.pdf.sha256.slice(0, 12) + ')  midi=' + snap.media.midi.bytes + 'B (' + snap.media.midi.sha256.slice(0, 12) + ')');

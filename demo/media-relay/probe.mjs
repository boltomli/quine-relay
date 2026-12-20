// Media Relay — single-medium probes (P1 / P2).
//
//   node demo/media-relay/probe.mjs p1   # image hop: PHP -> Piet PNG -> npiet
//   node demo/media-relay/probe.mjs p2   # audio hop: Vala -> MIDI -> Vlt.exe
//   node demo/media-relay/probe.mjs all
//
// Each probe takes the real step source produced by the generator for that
// hop, runs only that hop, and checks its output byte-for-byte against the
// next step source, plus the medium's own structural invariants (PNG size,
// MIDI header / track length). This is the P1 / P2 gate before the full ring.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildMediaRelayGenerator } from './media-relay.mjs';
import { execHop, formatStages } from './hops.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const probeRoot = path.join(here, 'run', 'probe');
const mediaDir = path.join(probeRoot, 'media');

const which = process.argv[2] || 'all';
if (process.argv.length > 3 || ['p1', 'p2', 'all'].indexOf(which) < 0) {
  console.error('usage: node demo/media-relay/probe.mjs [p1|p2|all]');
  process.exit(2);
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function report(kind, title, inputName, nextName, res, expected, extraChecks) {
  const out = res.out;
  const match = out.equals(expected);
  const checks = Object.assign({
    'prints next source': match
  }, extraChecks);
  const ok = Object.keys(checks).every(function (k) { return checks[k]; });
  console.log('');
  console.log('probe ' + kind + ' — ' + title);
  console.log('  input : ' + path.relative(process.cwd(), path.join(probeRoot, inputName)));
  console.log('  prints: ' + nextName + ' (' + out.length + ' B, sha256 ' + sha256(out).slice(0, 12) + ')');
  console.log('  stages: ' + formatStages(res.stages));
  if (res.artifacts.png) {
    const p = res.artifacts.png;
    console.log('  png   : run/probe/media/04_qr.png  ' + p.width + 'x' + p.height
      + '  sig=' + (p.signature ? 'ok' : 'bad') + ' ihdr=' + (p.ihdr ? 'ok' : 'bad')
      + ' iend=' + (p.iend ? 'ok' : 'bad') + '  ' + p.bytes + ' B');
  }
  if (res.artifacts.midi) {
    const m = res.artifacts.midi;
    console.log('  midi  : run/probe/media/08_qr.mid  format=' + m.format + ' tracks=' + m.tracks
      + ' division=' + m.division + ' trackBytes=' + m.trackBytes + '  ' + m.bytes + ' B');
  }
  for (const k of Object.keys(checks)) {
    console.log('  ' + (checks[k] ? 'ok  ' : 'FAIL') + '  ' + k + (k === 'prints next source'
      ? '  (expected ' + expected.length + ' B, sha256 ' + sha256(expected).slice(0, 12) + ')' : ''));
  }
  console.log('  result: ' + (ok ? 'OK' : 'FAIL'));
  return ok;
}

const gen = buildMediaRelayGenerator();
fs.mkdirSync(probeRoot, { recursive: true });
fs.mkdirSync(mediaDir, { recursive: true });

let allOk = true;

if (which === 'p1' || which === 'all') {
  const inputName = '04_qr.php';
  const inputFile = path.join(probeRoot, inputName);
  fs.writeFileSync(inputFile, gen.steps[inputName], 'utf8');
  const expected = Buffer.from(gen.steps['05_wrap.py'], 'utf8');
  try {
    const res = execHop('php_piet', inputFile, mediaDir);
    const png = res.artifacts.png;
    allOk = report('p1', 'image hop: PHP -> Piet PNG -> npiet', inputName, '05_wrap.py', res, expected, {
      'png signature': png.signature,
      'png IHDR + IEND': png.ihdr && png.iend,
      'png height = 128': png.height === 128,
      'png width = strlen(next)*3+2': png.width === expected.length * 3 + 2
    }) && allOk;
  } catch (err) {
    allOk = false;
    console.error('probe p1 failed: ' + (err && err.message ? err.message : String(err)));
    const cause = err && err.cause ? err.cause : null;
    if (cause && cause.stderr && cause.stderr.length) console.error(String(cause.stderr.toString('utf8')).slice(0, 4000));
  }
}

if (which === 'p2' || which === 'all') {
  const inputName = '08_qr.vala';
  const inputFile = path.join(probeRoot, inputName);
  fs.writeFileSync(inputFile, gen.steps[inputName], 'utf8');
  const expected = Buffer.from(gen.steps['01_gen.js'], 'utf8');
  try {
    const res = execHop('vala_velato', inputFile, mediaDir);
    const midi = res.artifacts.midi;
    allOk = report('p2', 'audio hop: Vala -> MIDI -> Velato (Vlt.exe)', inputName, '01_gen.js', res, expected, {
      'midi MThd header': midi.header && midi.headerLength === 6,
      'midi format=0 tracks=1 division=480': midi.format === 0 && midi.tracks === 1 && midi.division === 480,
      'midi MTrk tag': midi.trackTag,
      'midi track length = strlen(next)*72+4': midi.trackBytes === expected.length * 72 + 4
    }) && allOk;
  } catch (err) {
    allOk = false;
    console.error('probe p2 failed: ' + (err && err.message ? err.message : String(err)));
    const cause = err && err.cause ? err.cause : null;
    if (cause && cause.stderr && cause.stderr.length) console.error(String(cause.stderr.toString('utf8')).slice(0, 4000));
  }
}

console.log('');
console.log('probe ' + which + ': ' + (allOk ? 'OK' : 'FAIL'));
process.exit(allOk ? 0 : 1);

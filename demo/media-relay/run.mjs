// Media Relay — 8-hop ring runner.
//
//   node demo/media-relay/run.mjs
//
// One JavaScript generator rebuilds its own source with f.toString(); every
// other hop is a literal or medium wrapper that prints the next program's
// full source. Every hop is executed for real and compared byte-for-byte with
// the expected next source; the last hop (Vala -> MIDI -> Velato) must
// reproduce the generator source exactly; the generator is then run a second
// time to verify lap 2.
//
// Artifacts: steps/<source> holds every hop's program source; run/media keeps
// 04_qr.png and 08_qr.mid (the two medium carriers), 02_qr.pdf (the PostScript
// page written by gs -sDEVICE=pdfwrite) plus the compiled 08_qr and 08_qr.exe;
// run/report.json records the full result.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MEDIA_RELAY_ORDER, STEP_FILES, buildMediaRelayGenerator } from './media-relay.mjs';
import { execHop, formatStages } from './hops.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const stepsRoot = path.join(here, 'steps');
const runRoot = path.join(here, 'run');
const mediaDir = path.join(runRoot, 'media');

const STEPS = [
  { key: 'javascript', name: 'JavaScript generator', medium: 'text', tool: 'node', note: 'f.toString() self-source' },
  { key: 'postscript', name: 'PostScript', medium: 'document', tool: 'gs', note: 'print stdout + pdfwrite page' },
  { key: 'ruby', name: 'Ruby', medium: 'text', tool: 'ruby', note: 'heredoc' },
  { key: 'php_piet', name: 'PHP → Piet PNG', medium: 'image', tool: 'php + npiet', note: 'PHP writes PNG, npiet runs it' },
  { key: 'python', name: 'Python 3', medium: 'text', tool: 'python3', note: 'sys.stdout.write' },
  { key: 'xslt', name: 'XSLT', medium: 'document', tool: 'xsltproc', note: 'CDATA + output method=text' },
  { key: 'perl', name: 'Perl 5', medium: 'text', tool: 'perl', note: 'heredoc' },
  { key: 'vala_velato', name: 'Vala → MIDI → Velato', medium: 'audio', tool: 'valac + mono', note: 'Vala writes MIDI, Vlt.exe compiles it' }
];

if (STEPS.length !== MEDIA_RELAY_ORDER.length || STEPS.some(function (s, i) { return s.key !== MEDIA_RELAY_ORDER[i]; })) {
  throw new Error('step table does not match ring order');
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

const gen = buildMediaRelayGenerator();
const genBuf = Buffer.from(gen.source, 'utf8');

fs.mkdirSync(stepsRoot, { recursive: true });
fs.mkdirSync(mediaDir, { recursive: true });
const genPath = path.join(stepsRoot, STEP_FILES.javascript);
fs.writeFileSync(genPath, gen.source, 'utf8');

const sizes = {};
for (const s of STEPS) sizes[s.key] = Buffer.byteLength(gen.steps[STEP_FILES[s.key]], 'utf8');
const hops = [];
let failed = false;
let firstOut = null;
let curBytes = undefined;

for (let k = 0; k < STEPS.length; k++) {
  const step = STEPS[k];
  const next = STEPS[(k + 1) % STEPS.length];
  const isLast = k === STEPS.length - 1;
  const inputFile = path.join(stepsRoot, STEP_FILES[step.key]);

  let res;
  try {
    res = execHop(step.key, inputFile, mediaDir);
  } catch (err) {
    console.error(err && err.message ? err.message : String(err));
    const cause = err && err.cause ? err.cause : null;
    if (cause && cause.stderr && cause.stderr.length) {
      console.error(String(cause.stderr.toString('utf8')).slice(0, 4000));
    }
    process.exit(1);
  }

  const expected = isLast ? genBuf : Buffer.from(gen.steps[STEP_FILES[next.key]], 'utf8');
  const match = res.out.equals(expected);
  if (k === 0) firstOut = res.out;

  const record = {
    hop: k + 1,
    key: step.key,
    name: step.name,
    medium: step.medium,
    tool: step.tool,
    input: 'steps/' + STEP_FILES[step.key],
    prints: STEP_FILES[next.key],
    closes: isLast,
    bytes: res.out.length,
    sha256: sha256(res.out).slice(0, 12),
    stages: res.stages,
    artifacts: res.artifacts,
    match: match
  };
  if (res.artifacts && res.artifacts.png) {
    const png = res.artifacts.png;
    record.pngCheck = {
      signature: png.signature,
      ihdr: png.ihdr,
      iend: png.iend,
      width: png.width,
      height: png.height,
      expectedWidth: expected.length * 3 + 2,
      expectedHeight: 128,
      widthMatches: png.width === expected.length * 3 + 2,
      heightMatches: png.height === 128
    };
  }
  if (res.artifacts && res.artifacts.pdf) {
    const p = res.artifacts.pdf;
    record.pdfCheck = {
      header: p.header,
      eof: p.eof,
      pages: p.pages,
      width: p.width,
      height: p.height,
      singlePage: p.pages === 1,
      landscape: p.width === 792 && p.height === 612
    };
  }
  if (res.artifacts && res.artifacts.midi) {
    const midi = res.artifacts.midi;
    record.midiCheck = {
      header: midi.header,
      format: midi.format,
      tracks: midi.tracks,
      division: midi.division,
      trackTag: midi.trackTag,
      trackBytes: midi.trackBytes,
      expectedTrackBytes: expected.length * 72 + 4,
      trackBytesMatch: midi.trackBytes === expected.length * 72 + 4
    };
  }
  hops.push(record);

  if (!match) {
    const at = firstDiff(res.out, expected);
    console.error('MISMATCH: hop ' + (k + 1) + ' (' + step.name + ') did not print ' + next.name
      + ' at byte ' + at + ' (got ' + res.out.length + ' bytes, expected ' + expected.length + ')');
    failed = true;
    break;
  }

  if (isLast) {
    fs.writeFileSync(path.join(runRoot, 'closing_' + STEP_FILES[next.key]), res.out);
    curBytes = res.out;
  } else {
    fs.writeFileSync(path.join(stepsRoot, STEP_FILES[next.key]), res.out);
    curBytes = res.out;
  }
}

let lap2 = null;
if (!failed && hops.length === STEPS.length) {
  const closingPath = path.join(runRoot, 'closing_' + STEP_FILES.javascript);
  const res2 = execHop('javascript', closingPath, mediaDir);
  lap2 = {
    target: STEP_FILES[STEPS[1].key],
    bytes: res2.out.length,
    sha256: sha256(res2.out).slice(0, 12),
    stages: res2.stages,
    match: res2.out.equals(firstOut)
  };
}

const ok = !failed && hops.length === STEPS.length && hops.every(function (h) { return h.match; }) && lap2 !== null && lap2.match;
const totalBytes = STEPS.reduce(function (sum, s) { return sum + (sizes[s.key] || 0); }, 0);

console.log('');
console.log('media-relay — 8-hop ring (text <-> document / image / audio)');
console.log('ring: ' + STEPS.map(function (s) { return s.name; }).join(' -> ') + ' -> ' + STEPS[0].name);
console.log('generator: JavaScript, f.toString() self-source; all other hops print the next source');
console.log('');

const header = ['#', 'medium', 'hop', 'tool', 'runs', 'prints', 'bytes', 'sha256', 'match'];
const rows = hops.map(function (h) {
  return [
    String(h.hop).padStart(2),
    h.medium.padEnd(8),
    h.name.padEnd(24),
    h.tool.padEnd(14),
    h.input.padEnd(24),
    (h.prints + (h.closes ? '  (closes ring)' : '')).padEnd(34),
    String(h.bytes).padStart(6),
    h.sha256,
    h.match ? 'OK' : 'DIFF'
  ];
});
const widths = header.map(function (h, i) {
  let w = h.length;
  for (const r of rows) w = Math.max(w, r[i].length);
  return w;
});
function fmt(cols) {
  return cols.map(function (c, i) { return i === cols.length - 1 ? c : c.padEnd(widths[i]); }).join('  ');
}
console.log(fmt(header));
console.log(widths.map(function (w) { return '-'.repeat(w); }).join('  '));
for (const r of rows) console.log(fmt(r));

for (const h of hops) {
  if (h.pngCheck) {
    const p = h.pngCheck;
    console.log('png: ' + p.width + 'x' + p.height + ' (expected ' + p.expectedWidth + 'x' + p.expectedHeight + ')'
      + ' sig=' + (p.signature ? 'ok' : 'bad') + ' ihdr=' + (p.ihdr ? 'ok' : 'bad') + ' iend=' + (p.iend ? 'ok' : 'bad')
      + ' width=' + (p.widthMatches ? 'ok' : 'DIFF') + ' height=' + (p.heightMatches ? 'ok' : 'DIFF'));
  }
  if (h.pdfCheck) {
    const p = h.pdfCheck;
    console.log('pdf: ' + p.pages + ' page ' + p.width + 'x' + p.height
      + ' header=' + (p.header ? 'ok' : 'bad') + ' eof=' + (p.eof ? 'ok' : 'bad')
      + ' single=' + (p.singlePage ? 'ok' : 'DIFF') + ' landscape=' + (p.landscape ? 'ok' : 'DIFF'));
  }
  if (h.midiCheck) {
    const m = h.midiCheck;
    console.log('midi: format=' + m.format + ' tracks=' + m.tracks + ' division=' + m.division
      + ' trackBytes=' + m.trackBytes + ' (expected ' + m.expectedTrackBytes + ')'
      + ' header=' + (m.header ? 'ok' : 'bad') + ' length=' + (m.trackBytesMatch ? 'ok' : 'DIFF'));
  }
}
if (lap2) {
  console.log('lap 2: generator printed ' + lap2.target + ' again (sha256 ' + lap2.sha256 + '), ' + (lap2.match ? 'OK' : 'DIFF'));
}
console.log('');
console.log('source sizes (Q-free, no shared table)');
for (let i = 0; i < STEPS.length; i++) {
  const s = STEPS[i];
  console.log('  ' + String(i + 1).padStart(2) + '  ' + s.medium.padEnd(9) + s.name.padEnd(23)
    + String(sizes[s.key] || 0).padStart(7) + ' B  (' + STEP_FILES[s.key] + ')');
}
console.log('  ' + 'total'.padEnd(34) + String(totalBytes).padStart(7) + ' B');
console.log('');

const reportPath = path.join(runRoot, 'report.json');
fs.writeFileSync(reportPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  ok: ok,
  order: STEPS.map(function (s) { return s.name; }),
  generatorBytes: sizes.javascript,
  totalBytes: totalBytes,
  lap2: lap2,
  sizes: STEPS.map(function (s) { return { key: s.key, name: s.name, file: STEP_FILES[s.key], bytes: sizes[s.key] || 0 }; }),
  hops: hops
}, null, 2) + '\n');

console.log('report: ' + path.relative(process.cwd(), reportPath) + '  ok=' + ok);
process.exit(ok ? 0 : 1);

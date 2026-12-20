// Trims demo/chrono-relay/run/qfree/report-qfree.json into the committed
// snapshot used by extract-data.mjs.
//
//   node demo/chrono-relay/run-qfree.mjs
//   node video/chrono-relay/trim-snapshot.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const reportPath = path.join(root, 'demo', 'chrono-relay', 'run', 'qfree', 'report-qfree.json');
const qfree = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const langMod = await import(pathToFileURL(path.join(root, 'demo', 'chrono-relay', 'langs.mjs')).href);
const RING = langMod.RING;

if (!qfree.ok) throw new Error('qfree report not ok');
if (!qfree.lap2 || qfree.lap2.match !== true) throw new Error('qfree lap2 not ok');

const hopKeys = ['hop', 'year', 'lang', 'tool', 'target', 'closes', 'bytes', 'sha256', 'compileMs', 'runMs', 'match'];
function pick(obj, keys) {
  const out = {};
  for (const k of keys) out[k] = obj[k];
  return out;
}

const snap = {
  generatedAt: qfree.generatedAt,
  languages: RING.map(function (l) {
    return { key: l.key, name: l.name, year: l.year, tool: l.tool, file: l.file };
  }),
  qfree: {
    ok: qfree.ok,
    sequence: qfree.sequence,
    generatorBytes: qfree.generatorBytes,
    totalBytes: qfree.totalBytes,
    sizes: qfree.sizes,
    hops: qfree.hops.map(function (h) { return pick(h, hopKeys); }),
    lap2: qfree.lap2
  }
};

const outPath = path.join(here, 'run-snapshot.json');
fs.writeFileSync(outPath, JSON.stringify(snap, null, 2) + '\n');
console.log('wrote ' + path.relative(process.cwd(), outPath) + '  languages=' + snap.languages.length
  + '  qfree hops=' + snap.qfree.hops.length + '  generator=' + snap.qfree.generatorBytes + 'B');

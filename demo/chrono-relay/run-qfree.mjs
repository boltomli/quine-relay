// Chrono-Relay — Q-free ring (no shared table).
//
//   node demo/chrono-relay/run-qfree.mjs
//
// One JavaScript generator rebuilds its own source with f.toString(); every
// other language is a plain literal wrapper that prints the next program.
// Every hop is executed for real and compared byte-for-byte; the last hop
// must reproduce the generator source exactly; the generator is then run a
// second time to verify lap 2. This is the only implementation in the demo:
// no shared table Q is generated or shipped here.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RING } from './langs.mjs';
import { QFREE_ORDER, buildQfreeGenerator } from './qfree.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const stepsRoot = path.join(here, 'steps', 'qfree');
const runRoot = path.join(here, 'run', 'qfree');
const args = process.argv.slice(2);
if (args.length) throw new Error('unknown arg ' + args[0]);

function toPosix(p) { return p.replace(/\\/g, '/'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
const childEnv = Object.assign({}, process.env, { LC_ALL: 'C' });

const BY_KEY = {};
for (const l of RING) BY_KEY[l.key] = l;

const TOOLS = {
  c: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'gcc', args: ['-std=c11', '-O0', '-w', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  awk: {
    run: function (file) { return { cmd: 'awk', args: ['-f', file] }; }
  },
  cpp: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'g++', args: ['-std=c++17', '-O0', '-w', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  perl: {
    run: function (file) { return { cmd: 'perl', args: [file] }; }
  },
  bash: {
    run: function (file) { return { cmd: 'bash', args: [toPosix(file)] }; }
  },
  python: {
    run: function (file) { return { cmd: 'python3', args: [file] }; }
  },
  javascript: {
    run: function (file) { return { cmd: 'node', args: [file] }; }
  },
  ruby: {
    run: function (file) { return { cmd: 'ruby', args: [file] }; }
  },
  go: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'go', args: ['build', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  rust: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'rustc', args: ['-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  typescript: {
    run: function (file) { return { cmd: 'node', args: [file] }; }
  },
  zig: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'zig', args: ['build-exe', file, '-femit-bin=' + exe], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  }
};

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

function execHop(key, inputFile, binDir, tagName) {
  const tool = TOOLS[key];
  if (!tool) throw new Error('no runner for ' + key);
  let program = inputFile;
  let compileMs = 0;
  if (tool.compile) {
    const c = tool.compile(inputFile, { dir: binDir, name: tagName });
    const t0 = performance.now();
    const r = spawnSync(c.cmd, c.args, { cwd: binDir, encoding: 'utf8', timeout: 600000, env: childEnv });
    compileMs = performance.now() - t0;
    if (r.error || r.status !== 0) {
      console.error('compile failed: ' + tagName);
      console.error(r.error ? String(r.error) : String(r.stderr || '').slice(0, 4000));
      process.exit(1);
    }
    program = c.exe;
  }
  const spec = tool.run(program);
  const t1 = performance.now();
  const res = spawnSync(spec.cmd, spec.args, { cwd: binDir, maxBuffer: 64 * 1024 * 1024, timeout: 300000, env: childEnv });
  const runMs = performance.now() - t1;
  if (res.error || res.status !== 0) {
    console.error('run failed: ' + tagName);
    console.error(res.error ? String(res.error) : String(res.stderr ? res.stderr.toString('utf8') : '').slice(0, 4000));
    process.exit(1);
  }
  return { out: res.stdout, compileMs: Math.round(compileMs), runMs: Math.round(runMs) };
}

const gen = buildQfreeGenerator();
const genBuf = Buffer.from(gen.source, 'utf8');
const order = QFREE_ORDER.slice();
const i0 = order.indexOf('javascript');
if (i0 < 0) throw new Error('qfree order must contain javascript');
const seq = order.slice(i0).concat(order.slice(0, i0));

fs.mkdirSync(stepsRoot, { recursive: true });
fs.mkdirSync(runRoot, { recursive: true });
const binDir = path.join(runRoot, 'bin');
fs.mkdirSync(binDir, { recursive: true });
const genPath = path.join(stepsRoot, BY_KEY.javascript.file);
fs.writeFileSync(genPath, gen.source, 'utf8');

const sizes = {};
sizes.javascript = Buffer.byteLength(gen.source, 'utf8');
const hops = [];
let curFile = genPath;
let curBytes = Buffer.from(gen.source, 'utf8');
let failed = false;
let firstOut = null;
let lane = [];
for (let k = 0; k < seq.length; k++) {
  const key = seq[k];
  const lang = BY_KEY[key];
  const isLast = k === seq.length - 1;
  const nextKey = seq[(k + 1) % seq.length];
  const nextLang = BY_KEY[nextKey];
  const res = execHop(key, curFile, binDir, 'qfree_' + key);
  if (k === 0) firstOut = res.out;
  const targetPath = path.join(runRoot, (isLast ? 'closing_' : '') + nextLang.file);
  fs.writeFileSync(targetPath, res.out);
  const match = isLast ? (res.out.length === genBuf.length && res.out.equals(genBuf)) : true;
  sizes[nextKey] = res.out.length;
  hops.push({
    hop: k + 1,
    year: lang.year,
    lang: lang.name,
    tool: lang.tool,
    input: path.relative(here, curFile).replace(/\\/g, '/'),
    target: nextLang.file,
    closes: isLast,
    bytes: res.out.length,
    sha256: sha256(res.out).slice(0, 12),
    compileMs: res.compileMs,
    runMs: res.runMs,
    match: match
  });
  if (!match) {
    const at = firstDiff(res.out, genBuf);
    console.error('MISMATCH: final hop (' + lang.name + ') did not reproduce generator source at byte ' + at
      + ' (got ' + res.out.length + ' bytes, expected ' + genBuf.length + ')');
    failed = true;
    break;
  }
  curFile = targetPath;
  curBytes = res.out;
}

let lap2 = null;
const qfreeTotal = RING.reduce(function (sum, l) { return sum + (sizes[l.key] || 0); }, 0);
if (!failed && hops.length === seq.length) {
  const res2 = execHop('javascript', curFile, binDir, 'qfree_lap2');
  lap2 = {
    target: hops[0].target,
    bytes: res2.out.length,
    sha256: sha256(res2.out).slice(0, 12),
    match: res2.out.length === firstOut.length && res2.out.equals(firstOut)
  };
}
const ok = !failed && hops.length === seq.length && hops.every(function (h) { return h.match; }) && lap2 !== null && lap2.match;

console.log('');
console.log('chrono-relay — Q-free ring (no shared table)');
console.log('ring: ' + RING.map(function (l) { return l.name; }).join(' -> ') + ' -> ' + RING[0].name);
console.log('generator: JavaScript, f.toString() self-source; all other steps are literal wrappers');
console.log('');
const detailHeader = ['#', 'year', 'language', 'tool', 'runs', 'prints', 'bytes', 'sha256', 'match'];
const detailRows = hops.map(function (h) {
  return [
    String(h.hop).padStart(2),
    h.year.padEnd(4),
    h.lang.padEnd(13),
    h.tool.padEnd(11),
    h.input.padEnd(38),
    (h.target + (h.closes ? '  (closes ring)' : '')).padEnd(42),
    String(h.bytes).padStart(6),
    h.sha256,
    h.match ? 'OK' : 'DIFF'
  ];
});
const dw = detailHeader.map(function (h, i) { let w = h.length; for (const r of detailRows) w = Math.max(w, r[i].length); return w; });
function dfmt(cols) { return cols.map(function (c, i) { return i === cols.length - 1 ? c : c.padEnd(dw[i]); }).join('  '); }
console.log(dfmt(detailHeader));
console.log(dw.map(function (w) { return '-'.repeat(w); }).join('  '));
for (const r of detailRows) console.log(dfmt(r));
if (lap2) console.log('lap 2: generator printed ' + lap2.target + ' again (sha256 ' + lap2.sha256 + '), ' + (lap2.match ? 'OK' : 'DIFF'));
console.log('');
console.log('source sizes (Q-free, no shared table)');
for (let i = 0; i < RING.length; i++) {
  const l = RING[i];
  console.log('  ' + String(i + 1).padStart(2) + ' ' + l.year + '  ' + l.name.padEnd(12) + l.tool.padEnd(11)
    + String(sizes[l.key] || 0).padStart(7) + ' B');
}
console.log('  ' + 'total'.padEnd(30) + String(qfreeTotal).padStart(7) + ' B');
console.log('');

fs.writeFileSync(path.join(runRoot, 'report-qfree.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  ok: ok,
  order: RING.map(function (l) { return l.name; }),
  sequence: seq.map(function (k) { return BY_KEY[k].name; }),
  generatorBytes: sizes.javascript,
  totalBytes: qfreeTotal,
  lap2: lap2,
  sizes: RING.map(function (l) { return { key: l.key, name: l.name, bytes: sizes[l.key] || 0 }; }),
  hops: hops
}, null, 2) + '\n');

console.log('report: ' + path.relative(process.cwd(), path.join(runRoot, 'report-qfree.json')) + '  ok=' + ok);
process.exit(ok ? 0 : 1);

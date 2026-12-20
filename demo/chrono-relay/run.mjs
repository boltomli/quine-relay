// Chrono-Relay — run the zero-install chronological ring stage by stage.
//
//   node demo/chrono-relay/run.mjs          # 12 insertion stages + middle-edge control
//   node demo/chrono-relay/run.mjs --ring   # only the final 12-language ring
//   node demo/chrono-relay/run.mjs --control # only the non-closing-edge control stage
//
// Every hop executes the real language, compares stdout byte-for-byte with the
// next source file, and records bytes/sha256/compileMs/runMs in run/report.json.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RING } from './langs.mjs';
import { buildRing } from './build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const stepsRoot = path.join(here, 'steps');
const runRoot = path.join(here, 'run');
const args = process.argv.slice(2);
const RING_ONLY = args.includes('--ring');
const CONTROL_ONLY = args.includes('--control');

function toPosix(p) { return p.replace(/\\/g, '/'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
const childEnv = Object.assign({}, process.env, { LC_ALL: 'C' });

const TOOLS = {
  c: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'clang', args: ['-std=c11', '-O0', '-w', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  awk: {
    run: function (file) { return { cmd: 'awk', args: ['-f', file] }; }
  },
  cpp: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'clang++', args: ['-std=c++17', '-O0', '-w', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  perl: {
    run: function (file) { return { cmd: 'perl', args: [file] }; }
  },
  bash: {
    run: function (file) { return { cmd: 'bash', args: [file] }; }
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

function showBytes(buf, at) {
  const from = Math.max(0, at - 24);
  const to = Math.min(buf.length, at + 24);
  let text = '';
  for (const byte of buf.subarray(from, to)) {
    text += byte === 10 ? '\\n' : byte === 13 ? '\\r' : byte < 32 || byte > 126 ? '?' : String.fromCharCode(byte);
  }
  return text;
}

function execHop(step, inputFile, binDir, tagName) {
  const tool = TOOLS[step.key];
  if (!tool) {
    console.error('no runner for ' + step.key);
    process.exit(1);
  }
  let program = inputFile;
  let compileMs = 0;
  if (tool.compile) {
    const c = tool.compile(inputFile, { dir: binDir, name: tagName });
    const t0 = performance.now();
    const r = spawnSync(c.cmd, c.args, { cwd: binDir, encoding: 'utf8', timeout: 600000, env: childEnv });
    compileMs = performance.now() - t0;
    if (r.error || r.status !== 0) {
      console.error('compile failed: ' + step.name + ' (' + step.file + ')');
      console.error(r.error ? String(r.error) : String(r.stderr || '').slice(0, 8000));
      process.exit(1);
    }
    program = c.exe;
  }
  const spec = tool.run(program);
  const t1 = performance.now();
  const res = spawnSync(spec.cmd, spec.args, { cwd: binDir, maxBuffer: 64 * 1024 * 1024, timeout: 300000, env: childEnv });
  const runMs = performance.now() - t1;
  if (res.error || res.status !== 0 || res.signal) {
    console.error('run failed: ' + step.name + ' (' + spec.cmd + ' ' + spec.args.join(' ') + ')');
    console.error(res.error ? String(res.error) : String(res.stderr ? res.stderr.toString('utf8') : '').slice(0, 8000));
    process.exit(1);
  }
  return { out: res.stdout, compileMs: Math.round(compileMs), runMs: Math.round(runMs) };
}

const STAGES = RING.map(function (lang, i) {
  const order = RING.slice(0, i + 1).map(function (l) { return l.key; });
  const prev = i === 0 ? lang.name : RING[i - 1].name;
  return {
    id: 'stage' + String(i + 1).padStart(2, '0'),
    title: i === 0 ? '1 种：C 打印它自己（quine）' : (i + 1) + ' 种：插入 ' + lang.name + '（' + lang.year + '）',
    insert: i === 0
      ? lang.name + ' 打印它自己（quine）'
      : (i === 1
        ? RING[0].name + ' -> ' + RING[0].name + ' 改为 ' + RING[0].name + ' -> ' + lang.name + ' -> ' + RING[0].name
        : '插到闭合边 ' + prev + ' -> ' + RING[0].name + ' 之间'),
    order: order
  };
});

// Middle-edge control kept from the original insert-language prototype:
// insert Zig between C and AWK instead of on the closing edge. Order is no
// longer chronological, but every hop must still close byte-for-byte.
const CONTROL = {
  id: 'control',
  title: '对照：把 Zig 插到环的中间（非闭合边）',
  insert: 'C 与 AWK 之间插入 Zig（非闭合边）',
  order: ['c', 'zig', 'awk', 'cpp', 'perl', 'bash', 'python', 'javascript', 'ruby', 'go', 'rust', 'typescript']
};

function runStage(stage) {
  const stepsDir = path.join(stepsRoot, stage.id);
  const runDir = path.join(runRoot, stage.id);
  const binDir = path.join(runDir, 'bin');
  fs.mkdirSync(binDir, { recursive: true });
  const built = buildRing(stepsDir, stage.order);
  const steps = built.steps;
  const n = steps.length;
  const hops = [];
  let failed = false;
  let curFile = steps[0].path;

  for (let i = 0; i < n; i++) {
    const step = steps[i];
    const next = steps[(i + 1) % n];
    const tagName = path.basename(step.file).replace(/\.[^.]+$/, '');
    const res = execHop(step, curFile, binDir, stage.id + '_' + tagName);
    const expected = fs.readFileSync(next.path);
    const capturedPath = path.join(runDir, (i === n - 1 ? 'closing_' : '') + next.file);
    fs.writeFileSync(capturedPath, res.out);
    const match = res.out.length === expected.length && res.out.equals(expected);
    hops.push({
      hop: i + 1,
      year: step.year,
      lang: step.name,
      runtime: step.runtime,
      input: path.relative(here, curFile).replace(/\\/g, '/'),
      output: path.relative(here, capturedPath).replace(/\\/g, '/'),
      target: next.file,
      closes: i === n - 1,
      bytes: res.out.length,
      expectedBytes: expected.length,
      match: match,
      sha256: sha256(res.out).slice(0, 12),
      compileMs: res.compileMs,
      runMs: res.runMs
    });
    if (!match) {
      const at = firstDiff(res.out, expected);
      console.error('MISMATCH in ' + stage.id + ' hop ' + (i + 1) + ' (' + step.name + '): first difference at byte ' + at
        + ' (got ' + res.out.length + ' bytes, expected ' + expected.length + ')');
      console.error('  got:      ' + showBytes(res.out, at));
      console.error('  expected: ' + showBytes(expected, at));
      failed = true;
      break;
    }
    curFile = capturedPath;
  }

  // second lap for the final ring: re-run the captured "back to first" file
  let lap2 = null;
  if (!failed && n === RING.length) {
    const res2 = execHop(steps[0], curFile, binDir, stage.id + '_lap2');
    const expected2 = fs.readFileSync(steps[1].path);
    const match2 = res2.out.length === expected2.length && res2.out.equals(expected2);
    fs.writeFileSync(path.join(runDir, 'lap2_' + steps[1].file), res2.out);
    lap2 = { target: steps[1].file, bytes: res2.out.length, match: match2, sha256: sha256(res2.out).slice(0, 12) };
    if (!match2) failed = true;
  }

  const ok = !failed && hops.length === n && hops.every(function (h) { return h.match; })
    && (n !== RING.length || (lap2 && lap2.match));
  return {
    id: stage.id,
    title: stage.title,
    insert: stage.insert,
    order: steps.map(function (s) { return s.name; }),
    tableBytes: built.table.length,
    hops: hops,
    lap2: lap2,
    ok: ok
  };
}

const stagesToRun = RING_ONLY
  ? [STAGES[STAGES.length - 1]]
  : CONTROL_ONLY
    ? [CONTROL]
    : STAGES.concat([CONTROL]);
const results = stagesToRun.map(runStage);
const finalRing = results.find(function (r) { return r.id === STAGES[STAGES.length - 1].id; });

console.log('');
console.log('chrono-relay — zero-install chronological ring (shared table Q)');
console.log(process.platform + ' / ' + process.arch + ' / node ' + process.version);
console.log('');
const stageHeader = ['stage', 'ring', 'insertion', 'shared table', 'hops', 'result'];
const stageRows = results.map(function (r) {
  return [
    r.id.padEnd(7),
    r.order.join(' -> ').padEnd(72),
    r.insert.padEnd(36),
    String(r.tableBytes).padStart(6) + ' B',
    String(r.hops.filter(function (h) { return h.match; }).length + '/' + r.hops.length).padStart(5),
    r.ok ? (r.hops.length === 1 ? 'OK (self-print)' : 'OK (ring closed)') : 'FAILED'
  ];
});
const sw = stageHeader.map(function (h, i) { let w = h.length; for (const r of stageRows) w = Math.max(w, r[i].length); return w; });
function sfmt(cols) { return cols.map(function (c, i) { return i === cols.length - 1 ? c : c.padEnd(sw[i]); }).join('  '); }
console.log(sfmt(stageHeader));
console.log(sw.map(function (w) { return '-'.repeat(w); }).join('  '));
for (const r of stageRows) console.log(sfmt(r));
console.log('');

if (finalRing) {
  console.log('detail: ' + finalRing.title);
  const detailHeader = ['#', 'year', 'language', 'runtime', 'runs', 'prints', 'bytes', 'sha256', 'match'];
  const detailRows = finalRing.hops.map(function (h) {
    return [
      String(h.hop).padStart(2),
      h.year.padEnd(4),
      h.lang.padEnd(13),
      h.runtime.padEnd(11),
      h.input.padEnd(40),
      (h.target + (h.closes ? '  (closes ring)' : '')).padEnd(42),
      String(h.bytes).padStart(5),
      h.sha256,
      h.match ? 'OK' : 'DIFF'
    ];
  });
  const dw = detailHeader.map(function (h, i) { let w = h.length; for (const r of detailRows) w = Math.max(w, r[i].length); return w; });
  function dfmt(cols) { return cols.map(function (c, i) { return i === cols.length - 1 ? c : c.padEnd(dw[i]); }).join('  '); }
  console.log(dfmt(detailHeader));
  console.log(dw.map(function (w) { return '-'.repeat(w); }).join('  '));
  for (const r of detailRows) console.log(dfmt(r));
  if (finalRing.lap2) {
    console.log('lap 2: captured first step printed ' + finalRing.lap2.target + ' again (sha256 ' + finalRing.lap2.sha256 + '), ' + (finalRing.lap2.match ? 'OK' : 'DIFF'));
  }
  console.log('');
}

const ok = results.every(function (r) { return r.ok; });
fs.mkdirSync(runRoot, { recursive: true });
const report = {
  generatedAt: new Date().toISOString(),
  platform: process.platform,
  arch: process.arch,
  node: process.version,
  mode: RING_ONLY ? 'ring' : (CONTROL_ONLY ? 'control' : 'stages'),
  languages: RING.map(function (l) { return { key: l.key, name: l.name, year: l.year, runtime: l.runtime, file: l.file }; }),
  results: results
};
fs.writeFileSync(path.join(runRoot, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('report: ' + path.relative(process.cwd(), path.join(runRoot, 'report.json')) + '  ok=' + ok);
process.exit(ok ? 0 : 1);

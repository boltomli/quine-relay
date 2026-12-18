import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildRing } from './build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const stepsRoot = path.join(here, 'steps');
const runRoot = path.join(here, 'run');

function toPosix(p) { return p.replace(/\\/g, '/'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

const TOOLS = {
  c: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'zig', args: ['cc', '-std=c11', '-O0', '-o', exe, file], exe: exe };
    },
    run: function (exe) { return { cmd: exe, args: [] }; }
  },
  bash: {
    run: function (file) { return { cmd: 'bash', args: [toPosix(file)] }; }
  },
  java: {
    run: function (file) { return { cmd: 'java', args: [file] }; }
  },
  javascript: {
    run: function (file) { return { cmd: 'node', args: [file] }; }
  },
  go: {
    compile: function (file, tag) {
      const exe = path.join(tag.dir, tag.name + '.exe');
      return { cmd: 'go', args: ['build', '-o', exe, file], exe: exe };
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
  let program = inputFile;
  let compileMs = 0;
  if (tool.compile) {
    const c = tool.compile(inputFile, { dir: binDir, name: tagName });
    const t0 = performance.now();
    const r = spawnSync(c.cmd, c.args, { cwd: binDir, encoding: 'utf8', timeout: 600000 });
    compileMs = performance.now() - t0;
    if (r.error || r.status !== 0) {
      console.error('compile failed: ' + step.name);
      console.error(r.error ? String(r.error) : String(r.stderr || '').slice(0, 4000));
      process.exit(1);
    }
    program = c.exe;
  }
  const spec = tool.run(program);
  const t1 = performance.now();
  const res = spawnSync(spec.cmd, spec.args, { cwd: binDir, encoding: null, maxBuffer: 64 * 1024 * 1024, timeout: 300000 });
  const runMs = performance.now() - t1;
  if (res.error || res.status !== 0) {
    console.error('run failed: ' + step.name);
    console.error(res.error ? String(res.error) : Buffer.concat([res.stderr || Buffer.alloc(0), res.stdout || Buffer.alloc(0)]).toString('utf8').slice(0, 4000));
    process.exit(1);
  }
  return { out: res.stdout, compileMs: Math.round(compileMs), runMs: Math.round(runMs) };
}

// The induction: start from a 1-language self-print, then insert one language
// at a time. The last stage is the chronological 5-language ring; the stage
// before it checks that inserting into the middle of the ring works too.
const STAGES = [
  { id: 'stage1', title: '1 种：起点 = 自打印', insert: 'C 打印它自己（quine）', order: ['c'] },
  { id: 'stage2', title: '2 种：把 Bash 插进自打印中间', insert: 'C -> C 改为 C -> Bash -> C', order: ['c', 'bash'] },
  { id: 'stage3', title: '3 种：插入 Java', insert: '插到闭合边 Bash -> C 之间', order: ['c', 'bash', 'java'] },
  { id: 'stage4', title: '4 种：插入 JavaScript', insert: '插到闭合边 Java -> C 之间', order: ['c', 'bash', 'java', 'javascript'] },
  { id: 'stage5', title: '5 种：插入 Go（按年份的完整环）', insert: '插到闭合边 JavaScript -> C 之间', order: ['c', 'bash', 'java', 'javascript', 'go'] },
  { id: 'stage6', title: '对照：把 Go 插到环的中间', insert: 'C 与 Bash 之间插入 Go（非闭合边）', order: ['c', 'go', 'bash', 'java', 'javascript'] }
];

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

  // second lap for the chronological ring: run the captured "back to C" file
  let lap2 = null;
  if (!failed && stage.id === 'stage5') {
    const res2 = execHop(steps[0], curFile, binDir, stage.id + '_lap2');
    const expected2 = fs.readFileSync(steps[1].path);
    const match2 = res2.out.length === expected2.length && res2.out.equals(expected2);
    fs.writeFileSync(path.join(runDir, 'lap2_' + steps[1].file), res2.out);
    lap2 = { target: steps[1].file, bytes: res2.out.length, match: match2, sha256: sha256(res2.out).slice(0, 12) };
    if (!match2) failed = true;
  }

  const ok = !failed && hops.length === n && hops.every(function (h) { return h.match; }) && (!stage.id || stage.id !== 'stage5' || (lap2 && lap2.match));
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

const results = STAGES.map(runStage);
const chronological = results.find(function (r) { return r.id === 'stage5'; });

console.log('');
console.log('chrono relay ring: insert a new language into a self-print');
console.log(process.platform + ' / node ' + process.version);
console.log('');
const stageHeader = ['stage', 'ring', 'insertion', 'shared table', 'hops', 'result'];
const stageRows = results.map(function (r) {
  return [
    r.id.padEnd(6),
    r.order.join(' -> ').padEnd(44),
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

if (chronological) {
  console.log('detail: ' + chronological.title);
  const detailHeader = ['#', 'year', 'language', 'runs', 'prints', 'bytes', 'sha256', 'match'];
  const detailRows = chronological.hops.map(function (h) {
    return [
      String(h.hop).padStart(2),
      h.year.padEnd(4),
      h.lang.padEnd(11),
      h.input.padEnd(38),
      (h.target + (h.closes ? '  (closes ring)' : '')).padEnd(40),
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
  if (chronological.lap2) {
    console.log('lap 2: captured C printed ' + chronological.lap2.target + ' again (sha256 ' + chronological.lap2.sha256 + '), ' + (chronological.lap2.match ? 'OK' : 'DIFF'));
  }
  console.log('');
}

const ok = results.every(function (r) { return r.ok; });
fs.writeFileSync(path.join(runRoot, 'report.json'), JSON.stringify({ platform: process.platform, node: process.version, ok: ok, stages: results }, null, 2) + '\n', 'utf8');

if (ok) {
  console.log('OK: ' + results.length + ' stages, every hop byte-identical: self-print -> 2 -> 3 -> 4 -> 5 language ring, plus a middle insertion.');
  console.log('report: ' + path.join('demo', 'chrono-relay', 'run', 'report.json'));
} else {
  console.log('FAILED.');
  process.exitCode = 1;
}

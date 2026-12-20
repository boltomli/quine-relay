// Extracts data for the Chrono-Relay video scene (video/chrono-relay).
// Reads:
//   - video/chrono-relay/run-snapshot.json   (trimmed real run from demo/chrono-relay)
//   - demo/chrono-relay/langs.mjs          (deterministic ring sources, recomputed here)
// Writes video/chrono-relay/data.js (window.CR) and video/chrono-relay/out/chrono-relay.srt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }

const snap = JSON.parse(fs.readFileSync(path.join(here, 'run-snapshot.json'), 'utf8'));
const langMod = await import(pathToFileURL(path.join(root, 'demo', 'chrono-relay', 'langs.mjs')).href);
const RING = langMod.RING;
const built = langMod.buildRingSources();

// --- 1. verify snapshot against the deterministic generator ---
assert(RING.length === 12, 'RING length ' + RING.length);
assert(snap.languages.length === 12, 'snapshot languages ' + snap.languages.length);
RING.forEach(function (l, i) {
  const s = snap.languages[i];
  assert(s.key === l.key && s.name === l.name && s.year === l.year, 'language mismatch at ' + i);
});
assert(built.table.length === snap.final.tableBytes, 'table bytes mismatch');
assert(snap.final.hops.length === 12, 'final hops length');
assert(snap.final.ok === true, 'final run not ok');
assert(snap.final.lap2 && snap.final.lap2.match === true, 'lap2 not ok');
assert(snap.stages.length === 12 && snap.stages.every(function (s) { return s.ok; }), 'stages not all ok');

const n = RING.length;
const steps = built.steps;
const hopRows = snap.final.hops.map(function (h, i) {
  const next = steps[(i + 1) % n];
  assert(h.hop === i + 1, 'hop number ' + h.hop);
  assert(h.match === true, 'hop not matched: ' + h.hop);
  assert(h.bytes === Buffer.byteLength(next.source, 'utf8'), 'bytes mismatch at hop ' + h.hop);
  assert(h.target === next.file, 'target mismatch at hop ' + h.hop);
  return {
    hop: h.hop,
    year: h.year,
    lang: h.lang,
    runtime: h.runtime,
    file: steps[i].file,
    target: h.target,
    closes: h.closes,
    bytes: h.bytes,
    sha256: h.sha256,
    compileMs: h.compileMs,
    runMs: h.runMs,
    match: h.match
  };
});

const languages = RING.map(function (l, i) {
  const h = snap.final.hops[i];
  const source = steps[i].source;
  return {
    key: l.key,
    name: l.name,
    year: +l.year,
    yearText: l.year,
    runtime: l.runtime,
    file: l.file,
    sourceBytes: Buffer.byteLength(source, 'utf8'),
    outputBytes: h.bytes,
    outputSha: h.sha256,
    sourceSha: requireHash(source),
    compileMs: h.compileMs,
    runMs: h.runMs
  };
});

function requireHash(s) {
  // small deterministic hash for display only; sha256 of the real hop output is in hopRows
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// --- 2. real generated source snippets, with Q collapsed ---
const Q = built.table;
function humanLines(source, picks) {
  const lines = source.split('\n').map(function (line) {
    return line.includes(Q) ? line.replace(Q, '<Q · ' + Q.length + ' B>') : line;
  }).filter(function (l) { return l.length > 0; });
  if (!picks) return lines;
  return lines.filter(function (l) { return picks.some(function (p) { return l.indexOf(p) >= 0; }); });
}
const cAll = humanLines(steps[0].source);
const cSnippet = cAll.filter(function (l) {
  return l.indexOf('const char *q =') >= 0 || l.indexOf('seg(q,') >= 0 || l.indexOf('fputs(q') >= 0 || l.indexOf('return 0') >= 0;
});
assert(cSnippet.length >= 5, 'C snippet lines ' + cSnippet.length);
const pyAll = humanLines(steps[5].source);
assert(pyAll.length >= 3, 'Python snippet lines ' + pyAll.length);

// --- 3. subtitles (21? no: 15) ---
const SUBS = [
  [0.20, 4.50, '片尾说的「年代重排」，现在真的跑起来了：\n12 种语言，全部本机零安装。'],
  [4.70, 9.20, 'Chrono-Relay：按每种语言的首次出现年份，\n排成一个首尾相接的闭环。'],
  [10.20, 14.10, '1972 年 C，1977 年 AWK，1985 年 C++ ——\n每个年代都有新面孔。'],
  [14.30, 18.10, '1987 Perl，1989 Bash，1991 Python，\n脚本语言接连登场。'],
  [18.30, 22.30, '1995 JavaScript 与 Ruby 同年，\n2009 Go，2010 Rust。'],
  [22.50, 27.00, '最后是 2012 TypeScript 与 2016 Zig：\n12 棒全部本机现成，0 次 brew install。'],
  [28.30, 33.20, '机制沿用共享表 Q：每个程序都带同一张表，\n按索引取出下一棒的模板。'],
  [33.40, 37.80, '它先打印下一棒的 pre，再打印整张 Q，\n最后打印 post —— 拼起来就是下一棒源码。'],
  [38.00, 43.30, '从 1 棒的 C 自打印开始，新语言插到闭合边上，\n共享表 Q 从 1,199 字节涨到 8,947 字节。'],
  [43.50, 50.00, '1 棒、2 棒……到 12 棒，\n每次插入都重新生成整个环，并且仍然闭合。'],
  [51.30, 57.50, '实测：12 跳全部逐字节相等，\n最后一棒 Zig 打印回 C，第二圈仍然一致。'],
  [57.70, 64.20, '源码 9–10 KB，纯 ASCII + LF；\nC/C++、Go、Rust、Zig 现场编译，其余直接执行。'],
  [64.40, 72.80, '这才是「年代重排」的第一版：\n不装环境、不改 QR.rb，只验证闭环本身。'],
  [74.20, 79.80, '下一步，片尾预告的后半句：换介质接力——\n让 PNG、PostScript 也来传一棒。'],
  [80.00, 86.80, 'Chrono-Relay MVP · 12 种语言 · 1972 → 2016\n全部结果与源码在仓库里。']
];

const CHAPTERS = [
  { id: 'C0', name: '引子', a: 0, b: 10 },
  { id: 'C1', name: '年代轴', a: 10, b: 28 },
  { id: 'C2', name: '闭环机制', a: 28, b: 51 },
  { id: 'C3', name: '实测 12/12', a: 51, b: 74 },
  { id: 'C4', name: '收尾', a: 74, b: 90 }
];

const stages = snap.stages.map(function (s) {
  return { id: s.id, title: s.title, insert: s.insert, order: s.order, tableBytes: s.tableBytes, hops: s.hops, ok: s.ok };
});

const D = {
  fps: 30,
  duration: 90,
  chapters: CHAPTERS,
  subs: SUBS.map(function (s, i) { return { i: i + 1, a: s[0], b: s[1], zh: s[2] }; }),
  meta: {
    generatedAt: snap.generatedAt,
    platform: snap.platform,
    arch: snap.arch,
    node: snap.node,
    tableBytes: snap.final.tableBytes,
    tableSegments: 24,
    sourceMin: Math.min.apply(null, languages.map(function (l) { return l.sourceBytes; })),
    sourceMax: Math.max.apply(null, languages.map(function (l) { return l.sourceBytes; })),
    installs: 0
  },
  languages: languages,
  stages: stages,
  hops: hopRows,
  lap2: snap.final.lap2,
  samples: {
    c: cSnippet,
    allC: cAll.slice(0, 14),
    python: pyAll.slice(0, 6)
  }
};

fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'data.js'), 'window.CR = ' + JSON.stringify(D) + ';\n');

function tc(sec) {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  const whole = Math.floor(s);
  const ms = Math.round((s - whole) * 1000);
  return '00:' + String(m).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + ',' + String(ms).padStart(3, '0');
}
fs.writeFileSync(path.join(here, 'out', 'chrono-relay.srt'), SUBS.map(function (s, i) {
  return (i + 1) + '\n' + tc(s[0]) + ' --> ' + tc(s[1]) + '\n' + s[2] + '\n';
}).join('\n'));

console.log('OK chrono-relay: ' + RING.length + ' languages, table=' + Q.length + 'B, hops=' + hopRows.length
  + ', source ' + D.meta.sourceMin + '-' + D.meta.sourceMax + 'B, subs=' + SUBS.length);
console.log('C snippet:\n  ' + cSnippet.join('\n  '));
console.log('Python snippet:\n  ' + pyAll.join('\n  '));

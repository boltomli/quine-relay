// Extracts data for the Chrono-Relay video scene (video/chrono-relay).
// Reads:
//   - video/chrono-relay/run-snapshot.json   (trimmed real Q-free run from demo/chrono-relay)
//   - demo/chrono-relay/langs.mjs           (language metadata, recomputed here)
//   - demo/chrono-relay/qfree.mjs           (deterministic Q-free generator, recomputed here)
// Writes video/chrono-relay/data.js (window.CR) and video/chrono-relay/out/chrono-relay.srt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }

const snap = JSON.parse(fs.readFileSync(path.join(here, 'run-snapshot.json'), 'utf8'));
const langMod = await import(pathToFileURL(path.join(root, 'demo', 'chrono-relay', 'langs.mjs')).href);
const qfreeMod = await import(pathToFileURL(path.join(root, 'demo', 'chrono-relay', 'qfree.mjs')).href);
const RING = langMod.RING;
const qgen = qfreeMod.buildQfreeGenerator();

// --- 1. verify snapshot against the deterministic Q-free generator ---
assert(RING.length === 12, 'RING length ' + RING.length);
assert(snap.languages.length === 12, 'snapshot languages ' + snap.languages.length);
RING.forEach(function (l, i) {
  const s = snap.languages[i];
  assert(s.key === l.key && s.name === l.name && s.year === l.year, 'language mismatch at ' + i);
  assert(s.tool === l.tool, 'tool mismatch at ' + i + ': ' + s.tool + ' != ' + l.tool);
});
assert(snap.qfree && snap.qfree.ok === true, 'qfree run not ok');
assert(snap.qfree.sequence.length === 12 && snap.qfree.hops.length === 12, 'qfree hops length');
assert(snap.qfree.hops.every(function (h) { return h.match === true; }), 'qfree hop not matched');
assert(snap.qfree.generatorBytes === Buffer.byteLength(qgen.source, 'utf8'), 'qfree generator bytes mismatch');
assert(snap.qfree.totalBytes === snap.qfree.sizes.reduce(function (a, s) { return a + s.bytes; }, 0), 'qfree total mismatch');
assert(snap.qfree.lap2 && snap.qfree.lap2.match === true, 'qfree lap2 not ok');

// Expected sequence: QFREE_ORDER rotated to start at JavaScript.
const order = qfreeMod.QFREE_ORDER.slice();
const i0 = order.indexOf('javascript');
const seqKeys = order.slice(i0).concat(order.slice(0, i0));
const BY_KEY = {};
for (const l of RING) BY_KEY[l.key] = l;

const qBytesByKey = {};
for (const s of snap.qfree.sizes) qBytesByKey[s.key] = s.bytes;

const hopRows = snap.qfree.hops.map(function (h, i) {
  const lang = BY_KEY[seqKeys[i]];
  const nextLang = BY_KEY[seqKeys[(i + 1) % seqKeys.length]];
  assert(lang && lang.name === h.lang, 'hop lang mismatch at ' + (i + 1));
  assert(lang.tool === h.tool, 'hop tool mismatch at ' + h.hop);
  assert(h.target === nextLang.file, 'target mismatch at hop ' + h.hop);
  assert(h.bytes === qBytesByKey[seqKeys[(i + 1) % seqKeys.length]], 'bytes mismatch at hop ' + h.hop);
  return {
    hop: h.hop,
    year: h.year,
    lang: h.lang,
    tool: h.tool,
    file: lang.file,
    target: h.target,
    closes: h.closes,
    bytes: h.bytes,
    sha256: h.sha256,
    compileMs: h.compileMs,
    runMs: h.runMs,
    match: h.match
  };
});

const sizesByKey = {};
for (const s of snap.qfree.sizes) sizesByKey[s.key] = s;

const languages = RING.map(function (l) {
  const sz = sizesByKey[l.key];
  const hop = hopRows.find(function (h) { return h.lang === l.name; });
  return {
    key: l.key,
    name: l.name,
    year: +l.year,
    yearText: l.year,
    tool: l.tool,
    file: l.file,
    sourceBytes: sz.bytes,
    outputBytes: hop.bytes,
    outputSha: hop.sha256,
    compileMs: hop.compileMs,
    runMs: hop.runMs
  };
});

// --- 2. real generator source snippet ---
const genLines = qgen.source.split('\n').filter(function (l) { return l.length > 0; });
const genSnippet = genLines.slice(0, 4).concat(['  ...']).concat([genLines[genLines.length - 1]]);
assert(genSnippet.length >= 6, 'generator snippet lines ' + genSnippet.length);

// --- 3. subtitles (26) ---
const SUBS = [
  [0.20, 3.00, '「年代重排」不再只是设想，现在真的跑起来了：\n12 种语言，按首次出现年份首尾相接。'],
  [3.15, 5.80, 'Chrono-Relay：先看前导，再看方案，\n最后跑通 Q-free 闭环。'],
  [6.20, 8.50, '1972 年 C，1977 年 AWK，1985 年 C++ ——\n每个年代都有新面孔。'],
  [8.70, 11.00, '1987 Perl，1989 Bash，1991 Python，\n脚本语言接连登场。'],
  [11.20, 13.40, '1995 JavaScript 与 Ruby 同年，\n2009 Go，2010 Rust。'],
  [13.60, 16.70, '最后是 2012 TypeScript 与 2016 Zig：\n12 种语言集齐，先看前导怎么插入。'],
  [17.20, 21.50, '前导来自视频 02+《在自打印里插进一种语言》：\n原版 QR.rb 用 90 段带 PREV 洞的模板套出 128 棒。'],
  [21.70, 25.80, '13,664 字节压回自己：ABBREV、Re-Pair、\nuroboros.txt 三道压缩把 4.69 MB 收回 13.7 KB。'],
  [26.00, 30.30, '插入一种语言 = 写一个 CodeGen 子类、\n多折叠一层、多过一道 check、重算压缩。'],
  [30.50, 35.00, '128 棒变 129 棒仍然闭合；\n但它只改「多一棒」，这期要把顺序和实现一起换。'],
  [35.20, 39.20, '先比较五种实现方案：\n哪些能闭环，哪些只留在对比表。'],
  [40.20, 44.80, 'A 共享表 Q 要 8,947 B 的表，源码 111,826 B；\nC 纯字面嵌套无法闭环；E 读源文件不算 quine。'],
  [45.00, 49.20, 'D 是前导原版 QR.rb：128 棒 13,664 B；\n这张表里只有 B（Q-free）进入实现。'],
  [49.40, 54.00, 'B 用 3,243 B 的 JS 自打印生成器 + 11 层字面包装，\n源码合计 59,131 B。'],
  [54.20, 60.60, '没有共享表、没有模板索引：\n每棒只负责打印它怀里那一份下一棒源码。'],
  [61.20, 65.40, '机制：每棒是纯字面包装器，\n外壳里原样嵌着下一棒的完整源码。'],
  [65.60, 69.80, '只有 JavaScript 例外：3,243 B 的生成器，\n用 f.toString() 把自己打印出来。'],
  [70.00, 75.00, '包装器从 6,961 B 一路向内收到 3,485 B，\n最后落到生成器，环就合上了。'],
  [75.20, 80.20, '外壳只是 heredoc / raw string / 字符串拼接，\n没有共享表，也没有模板索引。'],
  [80.40, 86.60, '12 棒源码合计 59,131 B，3,243–6,961 B；\n每一棒都能直接读、直接跑。'],
  [87.20, 93.00, '实测：12 跳全部逐字节相等，\n最后一棒 Python 打印回 JS 生成器，第二圈一致。'],
  [93.20, 98.80, '源码纯 ASCII + LF；C/C++ 用 gcc/g++，\nGo、Rust、Zig 现场编译。'],
  [99.00, 104.20, '不改 QR.rb，也不用共享表 Q：\n从零写出的 Q-free 闭环，12/12 闭合。'],
  [104.40, 109.60, '前导、对比、机制、实测——\n这期的实际实现只有一条路。'],
  [110.20, 116.00, '下一步预告：换介质接力——\n让 PNG、PostScript、MIDI 也来传一棒。'],
  [116.20, 123.00, 'Chrono-Relay MVP · 12 种语言 · 1972 → 2016\n全部结果与源码在仓库里。']
];

const CHAPTERS = [
  { id: 'C0', name: '引子', a: 0, b: 6 },
  { id: 'C1', name: '年代轴', a: 6, b: 17 },
  { id: 'C2', name: '前导 · 插入语言', a: 17, b: 40 },
  { id: 'C3', name: '方案对比', a: 40, b: 61 },
  { id: 'C4', name: '闭环机制', a: 61, b: 87 },
  { id: 'C5', name: '实测 12/12', a: 87, b: 110 },
  { id: 'C6', name: '收尾', a: 110, b: 130 }
];

// --- 4. implementation comparison table (A-E): docs/storyboard only ---
const qrBytes = fs.statSync(path.join(root, 'QR.rb')).size;
assert(qrBytes === 13664, 'QR.rb bytes ' + qrBytes);
assert(snap.qfree.totalBytes === 59131, 'qfree total bytes ' + snap.qfree.totalBytes);
const codegenSrc = fs.readFileSync(path.join(root, 'src', 'code-gen.rb'), 'utf8');
const codegenClasses = (codegenSrc.match(/^class\s+\w+\s*<\s*CodeGen\b/gm) || []).length;
assert(codegenClasses === 91, 'code-gen classes ' + codegenClasses);
const LEAD = {
  source: '视频 02+《在自打印里插进一种语言》',
  qrBytes: qrBytes,
  qrLines: 61,
  steps: 128,
  classes: codegenClasses,
  templates: codegenClasses - 1,
  maxBytes: 4694210,
  newSteps: 129
};
const fmtBytes = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
const SCHEMES = [
  {
    id: 'A',
    name: '共享表 Q',
    how: '12 棒共用一张 hex 模板表 Q，按索引取下一棒模板',
    cost: '源码 111,826 B + 表 8,947 B',
    closes: '12/12 闭合',
    role: '历史对照 · 已移除',
    active: false
  },
  {
    id: 'B',
    name: 'Q-free',
    how: 'JS f.toString() 自打印生成器 + 11 层字面包装',
    cost: '源码 ' + fmtBytes(snap.qfree.totalBytes) + ' B（3,243–6,961 B）',
    closes: '12/12 + 第二圈',
    role: '唯一实现 · 主线',
    active: true
  },
  {
    id: 'C',
    name: '纯字面嵌套',
    how: '每层把下一棒源码原样包进字符串，无自打印端点',
    cost: '外层严格大于内层',
    closes: '无法闭环',
    role: '仅对比表',
    active: false
  },
  {
    id: 'D',
    name: '原版 QR.rb',
    how: 'CodeGen/PREV 洞 + inject + 自引用种子 + 压缩',
    cost: '128 棒 ' + fmtBytes(qrBytes) + ' B（三道压缩）',
    closes: '128 棒闭合',
    role: '前导原版 · 未运行',
    active: false
  },
  {
    id: 'E',
    name: '自读源文件',
    how: '执行时打开自己的源文件原样输出',
    cost: '依赖外部文件',
    closes: '非 quine',
    role: '排除',
    active: false
  }
];

const D = {
  fps: 30,
  duration: 130,
  chapters: CHAPTERS,
  subs: SUBS.map(function (s, i) { return { i: i + 1, a: s[0], b: s[1], zh: s[2] }; }),
  meta: {
    generatedAt: snap.generatedAt,
    generatorBytes: snap.qfree.generatorBytes,
    totalBytes: snap.qfree.totalBytes,
    sourceMin: Math.min.apply(null, languages.map(function (l) { return l.sourceBytes; })),
    sourceMax: Math.max.apply(null, languages.map(function (l) { return l.sourceBytes; }))
  },
  languages: languages,
  lead: LEAD,
  schemes: SCHEMES,
  hops: hopRows,
  lap2: snap.qfree.lap2,
  qfree: snap.qfree,
  samples: {
    gen: genSnippet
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

console.log('OK chrono-relay: ' + RING.length + ' languages, ' + D.hops.length + ' qfree hops, generator='
  + D.meta.generatorBytes + 'B, total=' + D.meta.totalBytes + 'B, source ' + D.meta.sourceMin + '-' + D.meta.sourceMax
  + 'B, schemes=' + SCHEMES.length + ', chapters=' + CHAPTERS.length + ', subs=' + SUBS.length);
console.log('Generator snippet:\n  ' + genSnippet.join('\n  '));

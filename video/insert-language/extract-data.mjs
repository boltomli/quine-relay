// Extracts every fact shown in 《在自打印里插进一种语言》 (video 2, second edition).
// Read-only on repo files; writes video/insert-language/data.js and out/insert-language.srt
//
// Numbers from the two local demo runs live in measurements.json (tracked snapshot), because
// demo/*/run/ is gitignored. When the live reports exist they are re-checked against the snapshot.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');

function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }
const R = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const R_norm = (p) => R(p).replace(/\r\n/g, '\n');
const readLines = (p) => R_norm(p).split('\n');

// ---------- 1. measurements snapshot + live cross-check ----------
const M = JSON.parse(R('video/insert-language/measurements.json'));
assert(M.q && M.q.stages.length === 6, 'snapshot: expected 6 shared-Q stages');
assert(M.qfree && M.qfree.stages.length === 6, 'snapshot: expected 6 Q-free stages');

function normQ(report) {
  return report.stages.map(function (s) {
    return {
      id: s.id, title: s.title, insert: s.insert, order: s.order, tableBytes: s.tableBytes,
      hops: s.hops.map(function (h) { return { hop: h.hop, lang: h.lang, year: h.year, bytes: h.bytes, sha256: h.sha256, target: h.target, closes: !!h.closes, match: !!h.match }; }),
      totalBytes: s.hops.reduce(function (a, h) { return a + h.bytes; }, 0),
      lap2: s.lap2 ? { sha256: s.lap2.sha256, match: !!s.lap2.match } : null,
      ok: !!s.ok
    };
  });
}
function normQF(report) {
  return report.stages.map(function (s) {
    return {
      id: s.id, title: s.title, order: s.order, expr: s.expr,
      hops: s.hops.map(function (h) { return { hop: h.hop, lang: h.lang, year: h.year, bytes: h.bytes, sha256: h.sha256, prints: h.prints, match: !!h.match }; }),
      totalBytes: s.hops.reduce(function (a, h) { return a + h.bytes; }, 0),
      ok: !!s.ok
    };
  });
}
let liveChecked = false;
const liveQ = path.join(root, 'demo', 'chrono-relay', 'run', 'report.json');
const liveQF = path.join(root, 'demo', 'qfree-ring', 'run', 'report.json');
if (fs.existsSync(liveQ)) {
  const got = JSON.stringify(normQ(JSON.parse(fs.readFileSync(liveQ, 'utf8'))));
  const exp = JSON.stringify(M.q.stages);
  assert(got === exp, 'live chrono-relay report differs from measurements.json; rerun the demo or refresh the snapshot');
  liveChecked = true;
}
if (fs.existsSync(liveQF)) {
  const got = JSON.stringify(normQF(JSON.parse(fs.readFileSync(liveQF, 'utf8'))));
  const exp = JSON.stringify(M.qfree.stages);
  assert(got === exp, 'live qfree-ring report differs from measurements.json; rerun the demo or refresh the snapshot');
  liveChecked = true;
}
assert(M.q.stages.every(function (s) { return s.ok; }), 'snapshot: shared-Q stage not ok');
assert(M.qfree.stages.every(function (s) { return s.ok; }), 'snapshot: Q-free stage not ok');

// ---------- 2. QR.rb facts ----------
const qrBuf = fs.readFileSync(path.join(root, 'QR.rb'));
const qrText = qrBuf.toString('utf8');
const qrHeadToken = 'eval$s=%q(eval(%w(';
assert(qrText.startsWith(qrHeadToken), 'QR.rb does not start with expected token');
const qrNorm = qrText.replace(/\r\n/g, '\n');
const qrNormBuf = Buffer.from(qrNorm, 'utf8');
const qr = {
  bytes: qrNormBuf.length,
  lines: qrNorm.split('\n').length - 1,
  sha12: crypto.createHash('sha256').update(qrNormBuf).digest('hex').slice(0, 12),
  headToken: qrHeadToken,
  excerpt: qrNorm.split('\n')[0].slice(0, 128)
};
assert(qr.bytes === 13664, 'QR.rb byte size changed: ' + qr.bytes);

// ---------- 3. source snippets (with real line numbers) ----------
function findLine(lines, needle, label) {
  const i = lines.findIndex(function (l) { return l.indexOf(needle) >= 0; });
  assert(i >= 0, 'source line not found: ' + label + ' (' + needle + ')');
  return i + 1;
}
const cg = readLines('src/code-gen.rb');
const gen = readLines('src/QR.rb.gen.rb');

function snip(lines, needle, label, trim) {
  const n = findLine(lines, needle, label);
  return { line: n, text: trim ? lines[n - 1].trim() : lines[n - 1] };
}

const snippets = {
  // src/QR.rb.gen.rb
  inject: snip(gen, "inject('\"eval$s=%q(#$s)\"')", 'inject seed'),
  abbrev: snip(gen, 'ABBREV = {', 'ABBREV'),
  abbrevEntry: snip(gen, '?~ =>', 'ABBREV first entry', true),
  uroboros: snip(gen, 'TEMPLATE = File.read("uroboros.txt")', 'uroboros template'),
  seedComment: snip(gen, 'is what the innermost step prints', 'seed comment'),
  // src/code-gen.rb
  parensDef: snip(cg, 'PARENS   =', 'PARENS definition'),
  byteRangeCheck: snip(cg, 'prev.bytes.all? {|c| c < 128 }', 'byte range check', true),
  psCheck: snip(cg, 'raise unless prev.match?(PARENS)', 'PostScript PARENS check', true),
  jvmCheck: snip(cg, 'raise if prev.bytesize > 65535', 'JVM 65535 check', true),
  rustClass: snip(cg, 'class Rust < CodeGen', 'Rust class'),
  rustCode: snip(cg, 'Code = %q(%(fn main(){print!', 'Rust template'),
  postscriptClass: snip(cg, 'class PostScript', 'PostScript class'),
  genStepsHint: snip(gen, 'GenSteps[0..-2].inject', 'GenSteps fold')
};

// sanity on the line texts we show on screen
assert(snippets.byteRangeCheck.text.indexOf('c < 128') >= 0, 'byte range snippet mismatch');
assert(snippets.psCheck.text.indexOf('prev.match?(PARENS)') >= 0, 'PARENS snippet mismatch');
assert(snippets.jvmCheck.text.indexOf('65535') >= 0, 'JVM snippet mismatch');
assert(snippets.inject.text.indexOf('GenSteps') >= 0, 'inject snippet mismatch');

// ---------- 4. derived comparison numbers ----------
const q5 = M.q.stages[4];
const qf5 = M.qfree.stages[4];
assert(q5.id === 'stage5' && qf5.id === 'q5', 'unexpected stage ids');
const derived = {
  q5Total: q5.totalBytes,
  q5Table: q5.tableBytes,
  q5TableCopies: q5.tableBytes * q5.order.length,
  q5TableSharePct: Math.round((q5.tableBytes * q5.order.length) / q5.totalBytes * 1000) / 10,
  qf5Total: qf5.totalBytes,
  ratioPct: Math.round(qf5.totalBytes / q5.totalBytes * 100),
  qfGeneratorBytes: qf5.hops[qf5.hops.length - 1].bytes
};
assert(derived.q5Total === 21517, 'stage5 total mismatch: ' + derived.q5Total);
assert(derived.qf5Total === 7147, 'q5 total mismatch: ' + derived.qf5Total);
assert(derived.q5Table === 3913, 'stage5 table mismatch: ' + derived.q5Table);

// Q-free chain sizes in ring order starting at the generator (q5): JS source, then printed Go, C, Bash, Java
const qfChain = [];
{
  const hs = qf5.hops;
  const genSize = hs[hs.length - 1].bytes; // last hop prints the JS generator
  qfChain.push({ lang: 'JavaScript', bytes: genSize });
  for (let i = 0; i < hs.length - 1; i++) qfChain.push({ lang: hs[i + 1].lang, bytes: hs[i].bytes });
}

// ---------- 5. chapters + subtitles (single time source) ----------
const CHAPTERS = [
  { id: 'C0', a: 0,   b: 20,  no: '序',   title: '冷开场' },
  { id: 'C1', a: 20,  b: 75,  no: '01',  title: '插入操作' },
  { id: 'C2', a: 75,  b: 115, no: '02',  title: '转义约束' },
  { id: 'C3', a: 115, b: 225, no: '03',  title: 'Q 表是否必需' },
  { id: 'C4', a: 225, b: 260, no: '04',  title: '收尾 · 预告' }
];
const DURATION = 260;

const SUBS = [
  { t0: 0.8,   t1: 5.8,   zh: '一个程序，运行后打印出它自己的源码——逐字节相同。', en: 'A program that prints its own source, byte for byte.' },
  { t0: 6.3,   t1: 11.7,  zh: '这时候在它中间插进另一种语言，它还能打印回自己吗？', en: 'Insert another language in the middle — does it still come back to itself?' },
  { t0: 12.2,  t1: 19.4,  zh: 'Quine Relay 视频系列 02：把 128 层套娃拆开，只讲一个操作——插入。', en: 'Quine Relay series 02 — take the 128-layer doll apart; one operation: insertion.' },

  { t0: 20.6,  t1: 27.6,  zh: '起点：1 个 C 程序打印自己。共享表 Q 里只有 C 的两段模板，1,509 字节。', en: 'Start: one C quine. The shared table Q holds only C’s two templates: 1,509 bytes.' },
  { t0: 28.4,  t1: 39.6,  zh: '把唯一的边 C→C 换成 C→Bash→C：表里加两段，所有程序重算，2 棒全部对上。', en: 'Replace C→C with C→Bash→C: two more segments in Q, all programs regenerated, 2/2 OK.' },
  { t0: 40.4,  t1: 51.6,  zh: '继续插入 Java、JavaScript：3 棒、4 棒，每一步都真实编译运行、逐字节核对。', en: 'Insert Java, then JavaScript: 3/3 and 4/4, each hop really compiled, run and byte-checked.' },
  { t0: 52.4,  t1: 63.6,  zh: '插入 Go：5 棒闭合。Go 打印出 4,667 字节的 C 源码，第二圈仍然成立。', en: 'Insert Go: the 5-hop ring closes. Go prints the 4,667-byte C source; lap 2 matches too.' },
  { t0: 64.4,  t1: 74.5,  zh: '换一条边插：把 Go 插到 C 与 Bash 之间，同样闭合。插入只让 Q 变长。', en: 'Insert on another edge — Go between C and Bash — still closes. Insertion only grows Q.' },

  { t0: 75.6,  t1: 86.6,  zh: '仓库自带的 QR.rb 走另一条路：每种语言一个 CodeGen 子类，模板里留一个 PREV 洞。', en: 'QR.rb takes another route: one CodeGen subclass per language, a PREV hole in each template.' },
  { t0: 87.4,  t1: 99.4,  zh: '塞进字面量前要先过 check：括号平衡、JVM 常量池 ≤ 65,535 字节、只吃 0–127。', en: 'Before it goes into a literal, check: balanced parens, JVM ≤ 65,535 bytes, bytes < 128.' },
  { t0: 100.4, t1: 114.4, zh: '嵌套路线每层都要过一道关。共享表把关卡绕开了——可 Q 是必需的吗？', en: 'Nesting passes a check at every layer. The shared table bypasses them — but is Q necessary?' },

  { t0: 115.5, t1: 129.4, zh: '纯字面嵌套为什么闭不了环：每棒都装着下一棒全文，大小递减，绕一圈就矛盾。', en: 'Why plain literal nesting cannot close: each hop carries the next in full, so sizes strictly fall — contradiction.' },
  { t0: 130.5, t1: 142.4, zh: '去掉 Q 的第一个实测：qfree-ring。JavaScript 在环中心，用 f.toString() 重建自己。', en: 'Q-free test one: qfree-ring. JavaScript sits at the centre and rebuilds itself with f.toString().' },
  { t0: 142.6, t1: 157.4, zh: '其余语言只是字面包装器。5 棒 1,724→1,651→1,336→1,306→1,130 字节；总计 7,147 vs 21,517。', en: 'The rest are literal wrappers. 1,724→1,651→1,336→1,306→1,130 bytes; 7,147 vs 21,517 in total.' },
  { t0: 158.5, t1: 172.4, zh: 'QR.rb 本来就没有 Q：127 层 PREV 嵌套，从自引用种子 eval$s=%q(#$s) 由内向外套起来。', en: 'QR.rb never had a Q: 127 nested PREV layers folded outward from the self-referential seed.' },
  { t0: 172.6, t1: 185.4, zh: '再靠 12 项缩写、Re-Pair 压缩和 uroboros.txt 挖洞，128 种语言压到 13,664 字节。', en: 'Then ABBREV, Re-Pair and the uroboros.txt holes squeeze 128 languages into 13,664 bytes.' },
  { t0: 186.5, t1: 201.4, zh: '四种方案放在同一张桌上：共享表 Q、无 Q 生成器、纯字面嵌套、QR.rb。', en: 'Four schemes on one table: shared Q, Q-free generator, plain literal nesting, QR.rb.' },
  { t0: 202.5, t1: 224.5, zh: 'Q 不是必需品，而是工程折中：用体积换统一插入、每棒可读。要 128 种还压得小，仍靠种子加压缩。', en: 'Q is not required — it trades size for uniform insertion and readable hops. 128 languages still need seed + compression.' },

  { t0: 225.6, t1: 239.4, zh: '一个打印自己的程序，中间插入一种语言，绕一圈打印回自己——共享表可以，自引用也可以。', en: 'A program that prints itself, with another language inserted, still prints itself: with Q, or with self-reference.' },
  { t0: 240.6, t1: 253.4, zh: '片尾预告：Chrono-Relay 年代接力，按首次发布年份排成环，两支原型已在本机跑通。', en: 'End teaser: Chrono-Relay, ordered by first release year; both prototypes run locally.' },
  { t0: 254.4, t1: 259.4, zh: '本机实测：两个 demo 各 6 阶段；源码阅读：QR.rb 128 步（本机无 Ruby，未运行）。', en: 'Measured: both demos, 6 stages each. Source-read only: QR.rb’s 128 steps (no Ruby here).' }
];
for (let i = 0; i < SUBS.length; i++) {
  const s = SUBS[i];
  assert(s.t0 >= 0 && s.t1 <= DURATION && s.t0 < s.t1, 'bad subtitle window at ' + i);
  if (i > 0) assert(s.t0 >= SUBS[i - 1].t1, 'overlapping subtitles at ' + i);
  assert(s.zh.indexOf('\n') < 0, 'multiline zh subtitle at ' + i);
}

function srtTime(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const p = function (n, w) { return String(n).padStart(w, '0'); };
  return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + ',' + p(r, 3);
}
const srt = SUBS.map(function (s, i) { return (i + 1) + '\n' + srtTime(s.t0) + ' --> ' + srtTime(s.t1) + '\n' + s.zh + '\n'; }).join('\n');

// per-language share of the shared table Q, computed from demo/chrono-relay/langs.mjs
const { buildRingSources } = await import(pathToFileURL(path.join(root, 'demo', 'chrono-relay', 'langs.mjs')).href);
const QKEY = { C: 'c', Bash: 'bash', Java: 'java', JavaScript: 'javascript', Go: 'go' };
const qStages = M.q.stages.map(function (s) {
  const built = buildRingSources(s.order.map(function (n) { return QKEY[n]; }));
  assert(built.table.length === s.tableBytes, 'Q table bytes mismatch for ' + s.id + ': ' + built.table.length + ' vs ' + s.tableBytes);
  const seg = built.table.split('|');
  assert(seg.length === s.order.length * 2, 'Q segment count mismatch for ' + s.id);
  const shares = s.order.map(function (_, k) {
    return seg[2 * k].length + seg[2 * k + 1].length + 1 + (k < s.order.length - 1 ? 1 : 0);
  });
  const sum = shares.reduce(function (a, b) { return a + b; }, 0);
  assert(sum === s.tableBytes, 'Q shares sum mismatch for ' + s.id + ': ' + sum + ' vs ' + s.tableBytes);
  return Object.assign({}, s, { qShares: shares });
});
const qOut = { stages: qStages, stage1Head: M.q.stage1Head };

const data = {
  fps: 30,
  duration: DURATION,
  chapters: CHAPTERS,
  subs: SUBS,
  qr: qr,
  q: qOut,
  qfree: M.qfree,
  qfChain: qfChain,
  snippets: snippets,
  derived: derived,
  meta: {
    liveChecked: liveChecked,
    snapshot: M.meta,
    sourceNote: '本机实测：demo/chrono-relay 与 demo/qfree-ring（各 6 阶段，win32 / node ' + M.meta.node + '）；源码阅读：QR.rb 128 步，本机无 Ruby，未运行。'
  }
};

fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'data.js'), '// AUTO-GENERATED by extract-data.mjs. Do not edit.\nwindow.ILI = ' + JSON.stringify(data) + ';\n');
fs.writeFileSync(path.join(here, 'out', 'insert-language.srt'), srt);
console.log('OK steps=128-qr ' + qr.bytes + 'B/' + qr.lines + ' lines qr5=' + derived.q5Total + 'B qf5=' + derived.qf5Total + 'B r=' + derived.ratioPct + '% q5chain=' +
  qfChain.map(function (c) { return c.lang + ':' + c.bytes; }).join('/') + ' liveChecked=' + liveChecked + ' subs=' + SUBS.length + ' chapters=' + CHAPTERS.length);
console.log('srt bytes ' + Buffer.byteLength(srt) + ', data bytes ' + Buffer.byteLength(fs.readFileSync(path.join(here, 'data.js'), 'utf8')));

// Extracts every fact shown in the Uroboros short from the repository.
// Read-only on repo files; writes video/uroboros/data.js and video/uroboros/out/uroboros.srt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');

function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }

// --- 1. 128 steps from Makefile headings: @echo "##  N: A -> B  ##" ---
const mk = fs.readFileSync(path.join(root, 'Makefile'), 'utf8').split(/\r?\n/);
let target = null;
const steps = [];
for (const line of mk) {
  const tm = /^([A-Za-z0-9_][^:\s]*):\s/.exec(line);
  if (tm) target = tm[1];
  const hm = /@echo "##\s+(\d+):\s+(.+?)\s+->\s+(.+?)\s+##"/.exec(line);
  if (hm) steps.push({ n: +hm[1], from: hm[2], to: hm[3], target });
}
assert(steps.length === 128, 'expected 128 steps, got ' + steps.length);
steps.forEach((s, i) => assert(s.n === i + 1, 'step numbering broken at ' + i));
steps.forEach((s) => assert(s.target, 'missing target for step ' + s.n));
assert(steps[0].from === 'Ruby' && steps[0].target === 'QR.rs', 'step 1 mismatch');
assert(steps[127].from === 'REXX' && steps[127].to === 'Ruby' && steps[127].target === 'QR2.rb', 'step 128 mismatch');
for (let i = 1; i < 128; i++) assert(steps[i].from === steps[i - 1].to, 'chain break between ' + i + ' and ' + (i + 1));

// --- 2. QR.rb facts ---
// Measure the canonical git content (LF), not the Windows CRLF working copy.
const qrText = fs.readFileSync(path.join(root, 'QR.rb'), 'utf8').replace(/\r\n/g, '\n');
const qrBytes = Buffer.byteLength(qrText, 'utf8');
const qrNewlines = (qrText.match(/\n/g) || []).length;
const firstLine = qrText.split(/\r?\n/)[0];
const headToken = 'eval$s=%q(eval(%w(';
assert(firstLine.startsWith(headToken), 'QR.rb does not start with the expected head token');
assert(qrBytes === 13664, 'QR.rb byte size changed: ' + qrBytes);
const excerpt = firstLine.slice(0, 96);
const qrLines = qrText.split(/\r?\n/).slice(0, qrNewlines);
assert(qrLines.length === 61, 'QR.rb content lines ' + qrLines.length);

// --- 3. Uroboros mask (src/uroboros.txt) ---
const maskRows = fs.readFileSync(path.join(root, 'src', 'uroboros.txt'), 'utf8')
  .split(/\r?\n/).filter((l) => l.length > 0);
assert(maskRows.length === 59, 'uroboros rows ' + maskRows.length);
assert(maskRows.every((r) => r.length === 211), 'uroboros width');
assert(maskRows.every((r) => /^[# ]+$/.test(r)), 'uroboros alphabet');
const hashCount = maskRows.join('').split('').filter((c) => c === '#').length;

// --- 4. code-gen.rb helpers (real templates behind each hero file) ---
const cg = fs.readFileSync(path.join(root, 'src', 'code-gen.rb'), 'utf8').split(/\r?\n/);
function findLine(re, label) {
  const i = cg.findIndex((l) => re.test(l));
  assert(i >= 0, 'marker not found in src/code-gen.rb: ' + (label || re));
  return i;
}
function normalizeBlock(lines) {
  let indent = Infinity;
  for (const l of lines) if (l.trim().length) indent = Math.min(indent, l.match(/^\s*/)[0].length);
  if (!isFinite(indent)) indent = 0;
  return lines.map((l) => l.replace(/\s+$/, '').slice(Math.min(indent, l.match(/^\s*/)[0].length)));
}
function classEnd(a) {
  let b = a + 1;
  while (b < cg.length && cg[b] !== 'end') b++;
  assert(b < cg.length, 'class end not found for line ' + (a + 1));
  return b;
}
function classBlock(name) {
  const a = findLine(new RegExp('^class ' + name + ' < CodeGen'), 'class ' + name);
  const b = classEnd(a);
  return { line: a + 1, lines: normalizeBlock(cg.slice(a, b + 1)) };
}
function srcRef(re, label) {
  return 'src/code-gen.rb:' + (findLine(re, label) + 1);
}

// --- 5. Hero beats (must match parsed steps exactly) ---
// media: code = real template source from src/code-gen.rb laid out behind the card
//        qr   = the real QR.rb text;  midi/png/ooks = the medium itself (schematic, labelled)
const HERO_CFG = [
  {
    n: 1, media: 'code', ext: 'RS', accent: '#FF8A5B', kindLabel: '真实模板源码', note: null,
    prov: () => srcRef(/^class Rust < CodeGen/, 'Rust') + ' · class Rust（QR.rs 生成模板）',
    block: () => {
      const b = classBlock('Rust');
      const joined = b.lines.join('\n');
      assert(joined.includes('fn main(){print!("{}",#{E[PREV]})}') && joined.includes('rustc QR.rs'), 'Rust block content');
      return { line: b.line, lines: b.lines, hlTexts: ['fn main(){print!("{}",#{E[PREV]})}'] };
    }
  },
  {
    n: 3, media: 'code', ext: 'SCM', accent: '#B48CFF', kindLabel: '真实模板源码', note: null,
    prov: () => srcRef(/^class Scheme < CodeGen/, 'Scheme') + ' · class Scheme（QR.scm 生成模板）',
    block: () => {
      const b = classBlock('Scheme');
      const joined = b.lines.join('\n');
      assert(joined.includes('Code = %q(%((display"#{e[PREV]}")))'), 'Scheme block content');
      return { line: b.line, lines: b.lines, hlTexts: ['((display"#{e[PREV]}"))'] };
    }
  },
  {
    n: 7, media: 'code', ext: 'SL', accent: '#FFD166', kindLabel: '真实模板源码', note: 'Shakespeare：用英语台词写成的程序',
    prov: () => srcRef(/^class Scilab_Sed_Shakespeare_SLang < CodeGen/, 'SLang') + ' · class Scilab_Sed_Shakespeare_SLang',
    block: () => {
      const compA = findLine(/^class Scilab_Sed_Shakespeare_SLang < CodeGen/, 'SLang class');
      const fIdx = cg.findIndex((l, i) => i > compA && /^\s*f\($/.test(l));
      const quitIdx = cg.findIndex((l, i) => i > fIdx && /^\s*quit$/.test(l));
      assert(fIdx > compA && quitIdx > fIdx, 'SLang composite anchors');
      const lines = normalizeBlock(cg.slice(fIdx, quitIdx));
      const joined = lines.join('\n');
      assert(joined.includes('#[Enter Ajax and Ford]'), 'SLang play header');
      assert(joined.includes('Speak thy mind.'), 'SLang speak line');
      assert(joined.includes('variable s=""#{c[s]},v=""#{c[v]},i;'), 'SLang decode line');
      assert(lines.length === 24, 'SLang snippet lines ' + lines.length);
      return {
        line: fIdx + 1, lines,
        hlTexts: ['#The Relay of Quine.', '#Ajax, a man.', '#Ford, a man.', '#Act i: Quine.', '#Scene i: Relay.', '#[Enter Ajax and Ford]', 'Speak thy mind.']
      };
    }
  },
  {
    n: 19, media: 'midi', ext: 'MID', accent: '#6FD3FF', kindLabel: '示意 · 音符即程序', note: 'Velato：程序写在 MIDI 乐谱里',
    prov: () => srcRef(/^class Vala_Velato < CodeGen/, 'Vala_Velato') + ' · class Vala_Velato（写出 QR.mid）',
    caption: '示意 · Velato 的 MIDI 乐谱：音高落在 60–71，每个源字节对应 9 个音符（固定引子 5 个 + 派生 3 个 + 尾音 1 个）'
  },
  {
    n: 111, media: 'ooks', ext: 'OOK', accent: '#FF6F91', kindLabel: '示意 · 程序本体', note: 'Ook! 只有三种词：Ook. Ook? Ook!',
    prov: () => srcRef(/^class Octave_Ook < CodeGen/, 'Octave_Ook') + ' · class Octave_Ook（生成 QR.ook）',
    caption: '示意 · QR.ook 的生成式只用 Ook. 与 Ook! 两种词（Ook! 语言共三种词：Ook. / Ook? / Ook!）'
  },
  {
    n: 118, media: 'png', ext: 'PNG', accent: '#FF5CD6', kindLabel: '示意 · 像素即程序', note: 'Piet 程序是一张 PNG 图片',
    prov: () => srcRef(/^class PHP_Piet < CodeGen/, 'PHP_Piet') + ' · class PHP_Piet（生成 QR.png）',
    caption: '示意 · Piet 程序 = 一张 128 px 高的 PNG 图片：像素色块就是指令（整图仅用 #FFC0C0 / #FF0000 / #FFC0FF 三色与黑）'
  },
  {
    n: 124, media: 'code', ext: 'R', accent: '#7FB2FF', kindLabel: '真实模板源码', note: null,
    prov: () => srcRef(/^class Python_R_Ratfor_Rc_REXX < CodeGen/, 'Python_R') + ' · class Python_R_Ratfor_Rc_REXX（覆盖 5 步）',
    block: () => {
      const clsA = findLine(/^class Python_R_Ratfor_Rc_REXX < CodeGen/, 'Python_R class');
      const defIdx = cg.findIndex((l, i) => i > clsA && /^\s*def code\s*$/.test(l));
      let endIdx = defIdx + 1;
      while (endIdx < cg.length && !/^\s{2}end\s*$/.test(cg[endIdx])) endIdx++;
      assert(defIdx > clsA && endIdx > defIdx, 'Python_R anchors');
      const lines = normalizeBlock(cg.slice(clsA, endIdx + 1));
      const joined = lines.join('\n');
      assert(joined.includes('R --slave -f QR.R > OUTFILE'), 'Python_R R cmd');
      assert(joined.includes("r=fput(char(%d))"), 'Python_R R emit');
      assert(lines.length === 21, 'Python_R snippet lines ' + lines.length);
      return { line: clsA + 1, lines, hlTexts: ['R --slave -f QR.R > OUTFILE', "print('cat(\"')", 'r=fput(char(%d))', "echo 'say ''%s'''"] };
    }
  },
  {
    n: 128, media: 'qr', ext: 'RB', accent: '#FF5C6E', kindLabel: '真实文件原文', note: '最后一棒：回到最初的 Ruby',
    prov: () => 'QR.rb 原文 · ' + qrBytes.toLocaleString('en-US') + ' 字节 · ' + qrNewlines + ' 行（QR2.rb 与之逐字节相同）',
    caption: 'QR.rb 原文 · ' + qrBytes.toLocaleString('en-US') + ' 字节 · ' + qrNewlines + ' 行（画面展示前 26 行）'
  }
];

const heroes = HERO_CFG.map((h) => {
  const s = steps[h.n - 1];
  assert(s, 'hero step missing ' + h.n);
  assert(s.to === steps[h.n % 128].from, 'hero step does not chain: ' + h.n);
  const out = { n: s.n, from: s.from, to: s.to, target: s.target, note: h.note, media: h.media, ext: h.ext, accent: h.accent, kindLabel: h.kindLabel, fileLabel: s.target, prov: h.prov() };
  if (h.block) { const b = h.block(); out.startLine = b.line; out.lines = b.lines; out.hlTexts = b.hlTexts || []; }
  if (h.caption) out.caption = h.caption;
  return out;
});
heroes.forEach((h, i) => {
  if (i > 0) assert(h.n > heroes[i - 1].n, 'heroes must be ordered by step');
  const ext = h.target.split('.').pop().toUpperCase();
  assert(ext === h.ext, 'ext mismatch for ' + h.target + ': ' + ext + ' vs ' + h.ext);
});
assert(heroes.some((h) => h.media === 'midi') && heroes.some((h) => h.media === 'png'), 'midi + png heroes required');

// --- 6. Timeline / subtitles (single source of truth for burned-in captions + SRT) ---
const FPS = 30, DURATION = 30;
const SUBS = [
  { t0: 0.30, t1: 3.00,  zh: '128 种语言，一个环。',        en: '128 languages. One loop.' },
  { t0: 3.00, t1: 8.00,  zh: '一个 Ruby 程序，生成……',     en: 'One Ruby program generates…' },
  { t0: 8.00, t1: 14.00, zh: '每一棒，输出下一棒的源码。',   en: 'Each program prints the source of the next.' },
  { t0: 14.00, t1: 20.00, zh: '128 种语言，一棒接一棒。',   en: '128 languages, one baton after another.' },
  { t0: 20.00, t1: 25.00, zh: '回来了，一模一样。',          en: 'Back to the start — byte for byte.' },
  { t0: 25.00, t1: 29.40, zh: '基于 mame/quine-relay 构建', en: 'github.com/mame/quine-relay · MIT License' },
];

const data = {
  fps: FPS,
  duration: DURATION,
  langs: 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'langs.png')).toString('base64'),
  steps,
  qr: { bytes: qrBytes, lineCount: qrNewlines, excerpt, headToken, stream: qrText.replace(/\r?\n/g, ''), lines: qrLines },
  mask: { w: 211, h: 59, rows: maskRows, hashes: hashCount },
  heroes,
  subs: SUBS,
};
fs.writeFileSync(path.join(here, 'data.js'),
  '// AUTO-GENERATED by extract-data.mjs from Makefile / QR.rb / src/uroboros.txt / src/code-gen.rb. Do not edit.\n' +
  'window.QR_DATA = ' + JSON.stringify(data) + ';\n');

// --- 7. SRT (Chinese + English lines) for later voiceover / subtitles ---
function srtTime(s) {
  const ms = Math.round(s * 1000);
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const r = String(ms % 1000).padStart(3, '0');
  return h + ':' + m + ':' + sec + ',' + r;
}
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
const srt = SUBS.map((s, i) =>
  (i + 1) + '\n' + srtTime(s.t0) + ' --> ' + srtTime(s.t1) + '\n' + s.zh + '\n' + s.en + '\n').join('\n');
fs.writeFileSync(path.join(here, 'out', 'uroboros.srt'), '\ufeff' + srt);

console.log('OK steps=%d heroes=%d hashes=%d qr=%dB/%d lines mask=%dx%d', steps.length, heroes.length, hashCount, qrBytes, qrNewlines, 211, 59);
console.log(heroes.map((h) => '  #' + h.n + ' [' + h.media + '] ' + h.from + ' -> ' + h.to + ' => ' + h.target + '  | ' + h.prov + (h.lines ? '  (' + h.lines.length + ' lines from L' + h.startLine + ')' : h.caption ? '  | ' + h.caption : '')).join('\n'));

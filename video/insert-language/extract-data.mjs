// Extracts every fact shown in 《在自打印里插进一种语言》 (original QR.rb mechanism).
// Read-only on repo files; writes video/insert-language/data.js and out/insert-language.srt
//
// Main sources:
//   Makefile                       — 128-hop chain (step N: From -> To, target file)
//   video/nested-dolls/spoiler-tree.json — real generated file sizes (spoiler branch snapshot)
//   QR.rb                          — 13,664 B / 61 lines / 223 cols, ABBREV restore, mask fill
//   src/code-gen.rb                — CodeGen subclasses, templates with PREV, check methods, rp (Re-Pair) helper
//   src/QR.rb.gen.rb               — inject fold, check hooks, ABBREV, uroboros.txt cut
//   src/uroboros.txt               — 59x211 mask
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');

function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }
const R = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const R_norm = (p) => R(p).replace(/\r\n/g, '\n');
const cps = (s) => [...s].length;
function normBlock(lines) {
  let indent = Infinity;
  for (const l of lines) if (l.trim().length) indent = Math.min(indent, l.match(/^\s*/)[0].length);
  if (!isFinite(indent)) indent = 0;
  return lines.map((l) => l.replace(/\s+$/, '').slice(Math.min(indent, l.match(/^\s*/)[0].length)));
}
function findLine(lines, re, label) {
  const i = lines.findIndex((l) => re.test(l));
  assert(i >= 0, 'marker missing: ' + (label || re));
  return i + 1;
}

const DUR = 228;
const FPS = 30;

// ---------- 1. 128-hop chain from Makefile ----------
const mk = R_norm('Makefile').split('\n');
let target = null;
const steps = [];
for (const line of mk) {
  const tm = /^([A-Za-z0-9_][^:\s]*):\s/.exec(line);
  if (tm) target = tm[1];
  const hm = /@echo "##\s+(\d+):\s+(.+?)\s+->\s+(.+?)\s+##"/.exec(line);
  if (hm) steps.push({ n: +hm[1], from: hm[2], to: hm[3], target });
}
assert(steps.length === 128, 'expected 128 steps, got ' + steps.length);
steps.forEach((s, i) => { assert(s.n === i + 1, 'step numbering at ' + i); assert(s.target, 'target missing at ' + s.n); });
assert(steps[0].from === 'Ruby' && steps[0].to === 'Rust' && steps[0].target === 'QR.rs', 'step 1 mismatch');
assert(steps[127].from === 'REXX' && steps[127].to === 'Ruby' && steps[127].target === 'QR2.rb', 'step 128 mismatch');
for (let i = 1; i < 128; i++) assert(steps[i].from === steps[i - 1].to, 'chain break at ' + i);

// ---------- 2. QR.rb facts (canonical LF content) ----------
const qrRaw = fs.readFileSync(path.join(root, 'QR.rb'), 'utf8');
const qrBytesWork = Buffer.byteLength(qrRaw, 'utf8');
const crlf = (qrRaw.match(/\r\n/g) || []).length;
const qrNorm = qrRaw.replace(/\r\n/g, '\n');
const qrBuf = Buffer.from(qrNorm, 'utf8');
assert(qrBuf.length === 13664, 'QR.rb LF byte size changed: ' + qrBuf.length);
assert(crlf === 0 || crlf === 61, 'unexpected CR count: ' + crlf);
assert(qrBytesWork === qrBuf.length + crlf, 'QR.rb byte accounting');
const qrRows = qrNorm.split('\n'); if (qrRows[qrRows.length - 1] === '') qrRows.pop();
assert(qrRows.length === 61, 'QR.rb rows ' + qrRows.length);
assert(qrRows.every((r) => r.length === 223), 'QR.rb row width');
assert(qrRows[0].startsWith('eval$s=%q(eval(%w('), 'QR.rb head token');
const qr = {
  bytes: qrBuf.length, lines: qrRows.length, cols: qrRows[0].length,
  sha12: crypto.createHash('sha256').update(qrBuf).digest('hex').slice(0, 12),
  headToken: 'eval$s=%q(eval(%w(',
  firstLine: qrRows[0].slice(0, 118),
  secondLine: qrRows[1].slice(0, 118),
  lastRow: qrRows[60]
};
assert(qr.sha12 === '01424c50ff47', 'QR.rb sha changed');

// ---------- 3. real generated sizes from spoiler tree snapshot ----------
const tree = JSON.parse(R('video/nested-dolls/spoiler-tree.json'));
assert(tree.files.length === 128, 'spoiler tree size ' + tree.files.length);
const sizeOf = new Map(tree.files.map((f) => [f.path, f.size]));
const missing = [];
for (const s of steps) {
  if (s.n === 128) { s.size = qr.bytes; continue; }
  if (sizeOf.has(s.target)) s.size = sizeOf.get(s.target);
  else { s.size = null; missing.push(s.n + ':' + s.target); }
}
assert(missing.length === 0, 'unexpected missing spoiler targets: ' + missing.join(' '));
const generated = steps.filter((s) => s.n < 128);
const largest = generated.slice().sort((a, b) => b.size - a.size).slice(0, 4).map((s) => ({ n: s.n, target: s.target, size: s.size, from: s.from, to: s.to }));
const ring = steps.map((s) => s.from);
assert(ring.length === 128 && ring[127] === 'REXX', 'ring length/order');
const uniqueRing = new Set(ring);
assert(uniqueRing.size >= 120, 'ring language names unexpectedly duplicated: ' + (128 - uniqueRing.size));

// ---------- 4. CodeGen classes in src/code-gen.rb ----------
const cg = R_norm('src/code-gen.rb').split('\n');
function classRange(name) {
  const a = cg.findIndex((l) => l.startsWith('class ' + name + ' < CodeGen'));
  assert(a >= 0, 'class not found: ' + name);
  let b = a + 1;
  while (b < cg.length && cg[b] !== 'end') b++;
  assert(b < cg.length, 'class end not found: ' + name);
  return [a, b];
}
function classSnippet(name) {
  const [a, b] = classRange(name);
  return { file: 'src/code-gen.rb', line: a + 1, lines: normBlock(cg.slice(a, b + 1)) };
}
const rustClass = classSnippet('Rust');
assert(rustClass.lines.some((l) => l.includes('fn main(){print!("{}",#{E[PREV]})}')), 'Rust template changed');
const scalaClass = classSnippet('Scala');
assert(scalaClass.lines.some((l) => l.includes('f(PREV,196)')), 'Scala template changed');
const promelaClass = classSnippet('Promela');
const pascalClass = classSnippet('Pascal');

const inheritedLine = findLine(cg, /^  def self\.inherited\(c\)/, 'inherited');
const inheritedBlock = { file: 'src/code-gen.rb', line: inheritedLine, lines: normBlock(cg.slice(inheritedLine - 1, inheritedLine + 2)) };
const codeGenClasses = cg.filter((l) => /^class \w+ < CodeGen/.test(l)).length;
assert(codeGenClasses === 91, 'CodeGen subclass count changed: ' + codeGenClasses);
const foldCount = codeGenClasses - 1; // GenSteps[0..-2]: excludes Ruby_ (QR.rb itself)
assert(foldCount === 90, 'inject template count');
const genStepLine = findLine(cg, /^  def self\.gen_step/, 'gen_step');
const genStepBlock = { file: 'src/code-gen.rb', line: genStepLine, lines: normBlock(cg.slice(genStepLine - 1, genStepLine + 3)) };
const genStepsLine = findLine(cg, /^GenSteps = CodeGen::List\.map/, 'GenSteps');
const genStepsSnip = { file: 'src/code-gen.rb', line: genStepsLine, lines: [cg[genStepsLine - 1].trim()] };
const cgStepStructLine = findLine(cg, /^GenStep = Struct\.new/, 'GenStep struct');
const cgStepStruct = cg[cgStepStructLine - 1];

// ---------- 5. check methods (real code, real line numbers) ----------
const CHECK_DEFS = [
  { cls: 'PostScript', rule: '(...) 字面量会数括号：下一棒括号必须配平', short: '括号配平' },
  { cls: 'Promela', rule: 'spin 会在行尾追加 "1 process created"：下一棒必须以 # 结尾把它注释掉', short: '以 # 结尾' },
  { cls: 'Scala', rule: 'JVM 常量池单项 ≤ 65,535 字节：按 196×255 分块检查', short: 'JVM 常量池' },
  { cls: 'Python_R_Ratfor_Rc_REXX', rule: '字节交给 Fortran 的 char()（只取 0..255）：下一棒只能含 ASCII', short: '仅 ASCII' },
  { cls: 'Pascal', rule: '直接放进 \'...\' 字面量：下一棒不能含单引号和换行', short: '无引号换行' },
  { cls: 'Parser3', rule: '$ 和 ^ 有特殊含义且只转义分号；方括号不能转义', short: '$ ^ 与方括号' }
];
const checks = CHECK_DEFS.map((def) => {
  const [a, b] = classRange(def.cls);
  let i = a + 1;
  while (i < b && !/^\s+def check\(prev\)/.test(cg[i])) i++;
  assert(i < b, 'check method not found in ' + def.cls);
  let j = i + 1;
  while (j < b && cg[j] !== '  end') j++;
  assert(j < b, 'check end not found in ' + def.cls);
  const block = cg.slice(i, j + 1);
  const body = block.slice(1, -1); // drop def / end
  const codeLines = body.filter((l) => l.trim() && !/^\s*#/.test(l)).map((l) => l.trim());
  const comments = body.filter((l) => /^\s*#/.test(l)).map((l) => l.trim().replace(/^#\s?/, ''));
  const firstCodeIdx = body.findIndex((l) => l.trim() && !/^\s*#/.test(l));
  assert(codeLines.length >= 1, 'no code line in check ' + def.cls);
  return {
    cls: def.cls,
    name: (def.cls === 'Python_R_Ratfor_Rc_REXX' ? 'Python→R→Ratfor→rc→REXX' : def.cls),
    file: 'src/code-gen.rb',
    line: (i + 1) + 1 + firstCodeIdx, // 1-based line of first executable line
    rule: def.rule, short: def.short,
    code: codeLines,
    comment: comments.join(' ')
  };
});
// sanity: exact known positions should be stable in this revision
assert(checks[0].code[0].includes('prev.match?(PARENS)'), 'PostScript check changed');
assert(checks[1].code[0].includes('prev.end_with?(?#)'), 'Promela check changed');
assert(checks[2].code.join(' ').includes('65535'), 'Scala check changed');
assert(checks[3].code[0].includes('prev.bytes.all? {|c| c < 128 }'), 'ASCII check changed');
assert(checks[4].code[0].includes("/['\\n]/"), 'Pascal check changed');
assert(checks[5].code[0].includes('prev =~ /[$^]/'), 'Parser3 check changed');

// ---------- 6. src/QR.rb.gen.rb: fold / hooks / strip / run_check ----------
const gen = R_norm('src/QR.rb.gen.rb').split('\n');
const injectLine = findLine(gen, /GenSteps\[0\.\.-2\]\.inject/, 'inject fold');
const foldBlock = { file: 'src/QR.rb.gen.rb', line: injectLine - 2, lines: gen.slice(injectLine - 3, injectLine + 2) };
assert(foldBlock.lines[0].trim() === 's =', 'fold start line changed');
assert(foldBlock.lines[2].includes("inject('\"eval$s=%q(#$s)\"')"), 'seed/fold line changed');
assert(foldBlock.lines[3].includes('gen_step.code.sub("PREV")'), 'PREV sub line changed');
assert(foldBlock.lines[3].includes('check[#{ gen_step.name.dump },#{ code },:check_end]'), 'check hook line changed');
const hookedLine = findLine(gen, /^hooked = s$/, 'hooked');
const stripBlock = { file: 'src/QR.rb.gen.rb', line: hookedLine, lines: gen.slice(hookedLine - 1, hookedLine + 1) };
assert(stripBlock.lines[1].includes('s = s.gsub(/check'), 'strip line changed');
const runCheckStart = findLine(gen, /^def run_check\(src\)/, 'run_check def');
let runCheckEnd = runCheckStart; while (runCheckEnd <= gen.length && gen[runCheckEnd - 1] !== 'end') runCheckEnd++;
const runCheckBlock = { file: 'src/QR.rb.gen.rb', line: runCheckStart, lines: normBlock(gen.slice(runCheckStart - 1, runCheckEnd)) };
const runCheckCallLine = findLine(gen, /^run_check\(/, 'run_check call');
const runCheckCall = { file: 'src/QR.rb.gen.rb', line: runCheckCallLine, text: gen[runCheckCallLine - 1] };

// ---------- 7. ABBREV table (12 entries) ----------
const abbrevStart = findLine(gen, /^ABBREV = \{/, 'ABBREV');
const abbrevStartIdx = abbrevStart - 1;
const abbrevEndIdx = abbrevStartIdx + gen.slice(abbrevStartIdx).findIndex((l) => /^\}/.test(l));
assert(abbrevEndIdx > abbrevStartIdx, 'ABBREV end');
function parseStr(tok) {
  tok = tok.trim();
  let m;
  if ((m = /^%q\((.*)\)$/.exec(tok))) return m[1];
  if ((m = /^"((?:[^"\\]|\\.)*)"$/.exec(tok))) return m[1].replace(/\\(.)/g, '$1');
  if ((m = /^'((?:[^'\\]|\\.)*)'$/.exec(tok))) return m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  if ((m = /^:(\w+)$/.exec(tok))) return ':' + m[1];
  throw new Error('unparsed literal: ' + tok);
}
const abbrev = [];
for (let i = abbrevStartIdx + 1; i < abbrevEndIdx; i++) {
  const l = gen[i];
  if (!l.trim()) continue;
  const m = /^\s*\?(\S)\s*=>\s*\[(.*)\],?\s*$/.exec(l);
  assert(m, 'ABBREV row: ' + l);
  const key = m[1], body = m[2];
  let split = -1;
  if (body.startsWith('"')) split = body.indexOf('",') + 1;
  else if (body.startsWith("'")) split = body.indexOf("',") + 1;
  assert(split > 0, 'ABBREV split: ' + l);
  const seqRaw = body.slice(0, split).trim();
  const exprRaw = body.slice(split + 1).trim().replace(/,$/, '');
  let seq = parseStr(seqRaw);
  if (seqRaw.startsWith("'")) seq = seqRaw.slice(1, -1);
  let exprDisp;
  const qm = /^%q\((.*)\)$/.exec(exprRaw);
  if (qm) exprDisp = qm[1];
  else if (/^"(.*)"$/.test(exprRaw)) exprDisp = exprRaw.slice(1, -1);
  else if (/^'.*'$/.test(exprRaw)) exprDisp = exprRaw;
  else if (/^:\w+$/.test(exprRaw)) exprDisp = exprRaw;
  else throw new Error('unhandled expr: ' + exprRaw);
  abbrev.push({ key, seq, expr: exprDisp, line: i + 1 });
}
assert(abbrev.length === 12, 'ABBREV entries ' + abbrev.length);
const restoreMatch = /\[\$&\.ord%(\d+)%(\d+)\]/.exec(qrNorm);
assert(restoreMatch, 'ABBREV restore expression not found in QR.rb');
const abbrevInfo = {
  file: 'src/QR.rb.gen.rb', line: abbrevStart,
  n: +restoreMatch[1], m: +restoreMatch[2],
  entries: abbrev
};
assert(abbrevInfo.n === 86 && abbrevInfo.m === 20, 'ABBREV N/M changed: ' + abbrevInfo.n + '/' + abbrevInfo.m);
// keys in source order
assert(abbrev.map((a) => a.key).join('') === '~`KJYH^XZGU!', 'ABBREV key order: ' + abbrev.map((a) => a.key).join(''));

// ---------- 8. Re-Pair helper in GenPrologue ----------
const rpLine = findLine(cg, /^\s*rp=->s,r\{/, 'rp helper');
const rpBlock = { file: 'src/code-gen.rb', line: rpLine, lines: normBlock(cg.slice(rpLine - 1, rpLine + 3)) };

// ---------- 9. uroboros mask + fill accounting ----------
const baseRows = R_norm('src/uroboros.txt').split('\n').filter((r, i, a) => !(i === a.length - 1 && r === ''));
assert(baseRows.length === 59 && baseRows.every((r) => r.length === 211), 'base template shape');
assert(baseRows.every((r) => /^[# ]+$/.test(r)), 'base template alphabet');
const borderLine = baseRows.find((r) => /^#*$/.test(r));
assert(borderLine && borderLine.length === 211, 'border line missing');
const expRows = [borderLine, ...baseRows, borderLine].map((r) => '######' + r + '######');
assert(expRows.length === 61 && expRows.every((r) => r.length === 223), 'expanded template shape');
let holes = 0, nonHoleCells = 0, nonHoleBad = 0;
for (let r = 0; r < expRows.length; r++) for (let c = 0; c < expRows[r].length; c++) {
  if (expRows[r][c] === '#') holes++;
  else { nonHoleCells++; if (qrRows[r][c] !== ' ') nonHoleBad++; }
}
assert(nonHoleBad === 0, 'QR.rb non-hole cells not blank: ' + nonHoleBad);
const cells = 61 * 223;
assert(holes + nonHoleCells === cells, 'cell accounting');
assert(holes === 9888, 'holes ' + holes);
assert(cells + 61 === qr.bytes, 'layout bytes != QR.rb bytes');
const mask = {
  rows: 59, cols: 211, expandedRows: 61, expandedCols: 223,
  holes, spaces: nonHoleCells, newlines: 61, total: qr.bytes,
  grid: expRows
};

// ---------- 10. fold layers (outer -> inner) ----------
// The injected template chain runs from QR.rs outward/inward along the language chain.
const layers = [];
for (let i = 0; i < 127; i++) layers.push({ n: i + 1, lang: steps[i].to, target: steps[i].target });
// steps[i].to for i=0..126 gives Rust..?; assert ends with REXX
assert(layers[0].lang === 'Rust', 'layer 0 ' + layers[0].lang);
assert(layers[126].lang === 'REXX', 'layer 126 ' + layers[126].lang);

// ---------- 11. chapters and subtitles ----------
const chapters = [
  { id: 'C0', a: 0, b: 20, no: '序', title: '一个文件咬回自己' },
  { id: 'C1', a: 20, b: 76, no: '01', title: '环是套出来的' },
  { id: 'C2', a: 76, b: 142, no: '02', title: '插入一种语言' },
  { id: 'C3', a: 142, b: 194, no: '03', title: '塞进 13.7 KB' },
  { id: 'C4', a: 194, b: 228, no: '04', title: '咬回自己' }
];
for (let i = 1; i < chapters.length; i++) assert(chapters[i].a === chapters[i - 1].b, 'chapter gap');
assert(chapters[0].a === 0 && chapters[chapters.length - 1].b === DUR, 'chapter bounds');

const SUBS = [
  { t0: 0.4, t1: 4.9, zh: '一个 13.7 KB 的 Ruby 文件，打印出 128 种语言的接力环。', en: 'One 13.7 KB Ruby file prints a relay of 128 languages.' },
  { t0: 5.3, t1: 10.9, zh: '《在自打印里插进一种语言》——回到原版 QR.rb。', en: 'Inserting a Language into a Self-Printer — back to the original QR.rb.' },
  { t0: 11.4, t1: 19.5, zh: '128 棒首尾相接，最后一棒打印回逐字节相同的 QR.rb。', en: 'All 128 hops close the loop; the last prints QR.rb back byte for byte.' },
  { t0: 20.5, t1: 28.4, zh: '原版里，每一棒都是一个 CodeGen 子类：一段带 PREV 洞的模板。', en: 'In the original, every hop is a CodeGen subclass: a template with a PREV hole.' },
  { t0: 28.9, t1: 36.5, zh: '把下一棒源码填进 PREV 并转义，就得到这一棒打印下一棒的程序。', en: 'Fill PREV with the next program source, escaped, and this program prints the next.' },
  { t0: 37.2, t1: 45.9, zh: '90 段模板由内向外套起来：inject 从自引用种子开始，一层层包上去。', en: '90 templates fold outward: inject starts from a self-referential seed and wraps layer by layer.' },
  { t0: 46.4, t1: 54.9, zh: '种子引用外层自己的正文 $s；最内层打印的就是 QR.rb 本身。', en: "The seed references the outer program's own body $s; the innermost step prints QR.rb itself." },
  { t0: 55.4, t1: 65.9, zh: '生成的每一层都套着 check[...] 钩子：生成时检查下一棒能否放进这门语言。', en: 'Each folded layer is wrapped in a check[...] hook: can the next source fit this language?' },
  { t0: 66.4, t1: 75.5, zh: '钩子随后被剥掉；run_check 再把整条链重放一遍，确认每一棒都合法。', en: 'The hooks are stripped; run_check replays the chain to confirm every hop.' },
  { t0: 76.5, t1: 86.2, zh: '想往环里插一种语言？原版的做法：写一个 CodeGen 子类。', en: 'Want to insert a language? In the original, you write one CodeGen subclass.' },
  { t0: 86.7, t1: 96.0, zh: 'File、Cmd、Code：Code 里留一个 PREV，就是下一棒被装进来的位置。', en: 'File, Cmd, Code: a PREV inside Code is where the next hop gets embedded.' },
  { t0: 96.5, t1: 106.8, zh: 'inject 再折叠一次：新的层把上一棒源码放进带 check 钩子的 PREV 洞。', en: 'inject folds once more: the new layer wraps the previous source in a check-hooked PREV.' },
  { t0: 107.3, t1: 118.8, zh: '插入位置由 CodeGen 子类的顺序决定；GenSteps 就是整条链的模板表。', en: 'The insertion position is the subclass order; GenSteps is the template list of the chain.' },
  { t0: 119.3, t1: 130.8, zh: '每门语言都有自己的 check：括号、结尾字符、常量池、ASCII、引号……', en: 'Each language has its own check: parens, trailing char, constant pool, ASCII, quotes…' },
  { t0: 131.3, t1: 141.5, zh: 'check 不过就 raise：新语言想插进来，先得让下一棒全文过这一关。', en: "A failing check raises: a new language must let the next program's full text pass its gate." },
  { t0: 142.5, t1: 151.9, zh: '128 棒套完，中间程序最大的有 4.69 MB；最后的 QR.rb 只剩 13,664 字节。', en: 'After 128 hops the largest intermediate program is 4.69 MB; final QR.rb is just 13,664 bytes.' },
  { t0: 152.4, t1: 163.9, zh: '第一道压缩：ABBREV 把 12 个高频片段换成单字符，运行时用 ord % 86 % 20 还原。', en: 'First, ABBREV swaps 12 frequent fragments for chars, restored by ord % 86 % 20.' },
  { t0: 164.4, t1: 175.9, zh: '第二道：rp 做 Re-Pair 字节对压缩；第三道：按 uroboros.txt 的 # 洞把代码切碎。', en: 'Then rp performs Re-Pair compression; finally uroboros.txt cuts the code into the # holes.' },
  { t0: 176.4, t1: 188.0, zh: '59×211 的模板扩成 61×223：9,888 个洞塞代码，3,715 个空格，再加 61 个换行。', en: 'The 59×211 mask expands to 61×223: 9,888 holes hold code, 3,715 spaces, 61 newlines.' },
  { t0: 188.5, t1: 193.6, zh: '9,888 + 3,715 + 61 = 13,664 字节：版面本身就是程序。', en: '9,888 + 3,715 + 61 = 13,664 bytes: the layout itself is the program.' },
  { t0: 194.5, t1: 205.0, zh: '插入一种语言，就是多写一段模板、多过一道 check，再重新折叠与压缩。', en: 'Inserting a language means one more template, one more check, then fold and compress again.' },
  { t0: 205.5, t1: 215.8, zh: '128 变成 129 棒，最后一棒仍打印回 QR.rb：环照样闭合。', en: '128 becomes 129 hops, and the last still prints QR.rb: the loop closes again.' },
  { t0: 216.3, t1: 227.4, zh: 'Based on mame/quine-relay：本机无 Ruby，数字与片段读自仓库，未运行 128 步。', en: 'Based on mame/quine-relay. No Ruby here: numbers and excerpts come from repo files; the 128 steps were not run locally.' }
];
for (const s of SUBS) { assert(s.t0 >= 0 && s.t1 <= DUR && s.t0 < s.t1, 'sub timing: ' + s.zh); assert(s.zh && s.en, 'sub empty'); }
for (let i = 1; i < SUBS.length; i++) assert(SUBS[i].t0 > SUBS[i - 1].t1, 'sub overlap at ' + i);

// ---------- 12. write data.js and srt ----------
const data = {
  fps: FPS, duration: DUR, chapters,
  qr, steps, ring, largest,
  templates: { rust: rustClass, scala: scalaClass, promela: promelaClass, pascal: pascalClass },
  codegen: { inherited: inheritedBlock, genStep: genStepBlock, genSteps: genStepsSnip, genStepStruct: cgStepStruct, classes: codeGenClasses, fold: foldCount, steps: steps.length },
  checks,
  gen: { fold: foldBlock, strip: stripBlock, runCheck: runCheckBlock, runCheckCall },
  abbrev: abbrevInfo,
  rp: rpBlock,
  mask,
  layers,
  subs: SUBS
};
fs.writeFileSync(path.join(here, 'data.js'), 'window.ILI = ' + JSON.stringify(data) + ';\n');

function ts(x) { const m = Math.floor(x / 60), s = Math.floor(x % 60), ms = Math.round((x - Math.floor(x)) * 1000); return '00:' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + String(ms).padStart(3, '0'); }
let srt = '';
SUBS.forEach((s, i) => { srt += (i + 1) + '\n' + ts(s.t0) + ' --> ' + ts(s.t1) + '\n' + s.zh + '\n' + s.en + '\n\n'; });
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'insert-language.srt'), srt);

console.log('OK steps=128 qr=' + qr.bytes + 'B/' + qr.lines + 'L/' + qr.cols + 'C sha=' + qr.sha12
  + ' templates=' + Object.keys(data.templates).length
  + ' checks=' + checks.length
  + ' abbrev=' + abbrev.length + ' (' + abbrevInfo.n + '/' + abbrevInfo.m + ')'
  + ' holes=' + mask.holes + ' spaces=' + mask.spaces
  + ' largest=' + largest[0].target + ':' + largest[0].size
  + ' subs=' + SUBS.length + ' chapters=' + chapters.length);

// Extracts every fact shown in 《128 层套娃》 (video 2).
// Read-only on repo files; reads spoiler-tree.json / spoiler-excerpts.json (fetched from the spoiler branch).
// Writes video/nested-dolls/data.js and video/nested-dolls/out/nested-dolls.srt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const R = (p) => fs.readFileSync(path.join(root, p), 'utf8');
function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }
const cps = (s) => [...s].length;
function normBlock(lines) {
  let indent = Infinity;
  for (const l of lines) if (l.trim().length) indent = Math.min(indent, l.match(/^\s*/)[0].length);
  if (!isFinite(indent)) indent = 0;
  return lines.map((l) => l.replace(/\s+$/, '').slice(Math.min(indent, l.match(/^\s*/)[0].length)));
}

// --- 1. 128 steps from Makefile headings (same parser as video 1) ---
const mk = R('Makefile').split(/\r?\n/);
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

// --- 2. spoiler branch file sizes ---
const tree = JSON.parse(R('video/nested-dolls/spoiler-tree.json'));
const sizeOf = new Map(tree.files.map((f) => [f.path, f.size]));
assert(tree.files.length === 128, 'spoiler tree size ' + tree.files.length);
assert(tree.commit === '88d3fc2e637147da117e4682c2b9cb8ee410da55', 'spoiler commit');
const missing = [];
for (const s of steps) {
  if (sizeOf.has(s.target)) s.size = sizeOf.get(s.target);
  else { s.size = null; missing.push(s.n + ':' + s.target); }
}
assert(missing.join(' ') === '128:QR2.rb', 'unexpected missing spoiler targets: ' + missing.join(' '));
const used = new Set(steps.map((s) => s.target));
const extra = tree.files.filter((f) => !used.has(f.path)).map((f) => f.path + ':' + f.size);
assert(extra.length === 1 && extra[0].startsWith('QR.rb:'), 'spoiler extras: ' + extra.join(' '));
const spoilerQr = sizeOf.get('QR.rb');
const totalBytes = steps.reduce((a, s) => a + (s.size || 0), 0);

// --- 3. QR.rb working tree facts ---
const qrRaw = fs.readFileSync(path.join(root, 'QR.rb'), 'utf8');
const qrBytesWork = fs.statSync(path.join(root, 'QR.rb')).size;
const crlf = (qrRaw.match(/\r\n/g) || []).length;
const qrNorm = qrRaw.replace(/\r\n/g, '\n');
const qrBytesLF = Buffer.byteLength(qrNorm, 'utf8');
const qrRows = qrNorm.split('\n'); if (qrRows[qrRows.length - 1] === '') qrRows.pop();
assert(qrRows.length === 61, 'QR.rb rows ' + qrRows.length);
assert(qrRows.every((r) => r.length === 223), 'QR.rb row width');
assert(qrBytesLF === 13664 && crlf === (qrBytesWork - qrBytesLF) && (crlf === 0 || crlf === 61), 'QR.rb byte accounting');
assert(spoilerQr === qrBytesLF, 'spoiler QR.rb size != LF byte size');

// --- 4. uroboros template + expanded template + reconstruction ---
const baseRows = R('src/uroboros.txt').replace(/\r\n/g, '\n').split('\n').filter((r, i, a) => !(i === a.length - 1 && r === ''));
assert(baseRows.length === 59 && baseRows.every((r) => r.length === 211), 'base template shape');
assert(baseRows.every((r) => /^[# ]+$/.test(r)), 'base template alphabet');
const baseHashes = baseRows.join('').split('#').length - 1;
assert(baseHashes === 8734, 'base hashes ' + baseHashes);
const borderLine = baseRows.find((r) => /^#*$/.test(r));
assert(borderLine && borderLine.length === 211, 'border line for expansion');
const expRows = [borderLine, ...baseRows, borderLine].map((r) => '######' + r + '######');
assert(expRows.length === 61 && expRows.every((r) => r.length === 223), 'expanded template shape');
const expHashes = expRows.join('').split('#').length - 1;
assert(expHashes === 9888, 'expanded hashes ' + expHashes);
let code = '';
let nonHoleBad = 0;
for (let r = 0; r < expRows.length; r++) for (let c = 0; c < 223; c++) {
  const hole = expRows[r][c] === '#';
  const ch = qrRows[r][c];
  if (hole) code += ch; else if (ch !== ' ') nonHoleBad++;
}
assert(nonHoleBad === 0, 'QR.rb non-hole cells not blank: ' + nonHoleBad);
assert(cps(code) === 9888, 'code length');
assert(code.startsWith('eval$s=%q(eval(%w('), 'code head');

// inner abbrev reference in real QR.rb
const g0 = code.indexOf('gsub(/[');
assert(g0 > 0, 'gsub restore table not found in QR.rb');
const gClsA = g0 + 'gsub(/['.length;
const gClsB = code.indexOf(']/){[', gClsA);
assert(gClsB > gClsA, 'gsub class end');
const realCls = code.slice(gClsA, gClsB);
const gTblA = gClsB + ']/){['.length;
const gTblB = code.indexOf('][$&.ord%', gTblA);
assert(gTblB > gTblA, 'gsub table end');
const realTable = code.slice(gTblA, gTblB);
const gModM = /^\]\[\$&\.ord%(\d+)%(\d+)\]/.exec(code.slice(gTblB));
assert(gModM, 'gsub mod params');
const realN = +gModM[1], realM = +gModM[2];
assert(realN === 86 && realM === 20, 'N/M changed');
const keyChars = [...'~`KJYH^XZG U!'.replace(' ', '')];
assert(keyChars.length === 12, 'key chars');

// --- 5. QR.rb.gen.rb: ABBREV + snippets ---
const gen = R('src/QR.rb.gen.rb').split(/\r?\n/);
function findLine(lines, re, label) { const i = lines.findIndex((l) => re.test(l)); assert(i >= 0, 'marker missing: ' + (label || re)); return i; }
const abbrevStart = findLine(gen, /^ABBREV = \{/, 'ABBREV');
const abbrevEnd = findLine(gen.slice(abbrevStart), /^\}/, 'ABBREV end') + abbrevStart;
const abbrev = [];
function parseStr(tok) {
  tok = tok.trim();
  let m;
  if ((m = /^%q\((.*)\)$/.exec(tok))) return m[1];
  if ((m = /^"((?:[^"\\]|\\.)*)"$/.exec(tok))) return m[1].replace(/\\\\(.)/g, '$1');
  if ((m = /^'((?:[^'\\]|\\.)*)'$/.exec(tok))) return m[1].replace(/\\'\'/g, "'").replace(/\\\\/g, '\\');
  if ((m = /^:(\w+)$/.exec(tok))) return ':' + m[1];
  throw new Error('unparsed literal: ' + tok);
}
for (let i = abbrevStart + 1; i < abbrevEnd; i++) {
  const l = gen[i];
  if (!l.trim()) continue;
  const m = /^\s*\?(\S)\s*=>\s*\[(.*)\],?\s*$/.exec(l);
  assert(m, 'ABBREV row: ' + l);
  const key = m[1];
  const body = m[2];
  // split top-level comma between two literals
  let split = -1;
  if (body.startsWith('"')) { split = body.indexOf('",') + 1; }
  else if (body.startsWith("'")) { split = body.indexOf("',") + 1; }
  assert(split > 0, 'ABBREV split: ' + l);
  let seqRaw = body.slice(0, split).trim();
  let exprRaw = body.slice(split + 1).trim().replace(/,$/, '');
  let seq = parseStr(seqRaw);
  if (seqRaw.startsWith("'")) seq = seqRaw.slice(1, -1);
  // restore expr display: unwrap %q(...)
  let exprDisp;
  const qm = /^%q\((.*)\)$/.exec(exprRaw);
  if (qm) exprDisp = qm[1];
  else if (/^"(.*)"$/.test(exprRaw)) exprDisp = exprRaw.slice(1, -1);
  else if (/^'.*'$/.test(exprRaw)) exprDisp = exprRaw;
  else if (/^:\w+$/.test(exprRaw)) exprDisp = exprRaw;
  else throw new Error('unhandled expr: ' + exprRaw);
  abbrev.push({ key, seq, exprDisp, line: i + 1 });
}
assert(abbrev.length === 12, 'ABBREV entries ' + abbrev.length);
assert(abbrev.map((a) => a.key).join('') === keyChars.join(''), 'ABBREV key order');
// check $N,$M search + table reproduction (with 0 defaults)
const keysBytes = abbrev.map((a) => a.key.charCodeAt(0));
let best = null;
for (let n = keysBytes.length; n <= 255; n++) for (let m = keysBytes.length; m <= 255; m++) {
  const b = keysBytes.map((c) => c % n % m);
  if (new Set(b).size !== keysBytes.length) continue;
  const cand = [Math.max(...b), String(n).length + String(m).length, n, m];
  if (!best) { best = { cand, b }; continue; }
  let better = false;
  for (let k = 0; k < cand.length; k++) { if (cand[k] !== best.cand[k]) { better = cand[k] < best.cand[k]; break; } }
  if (better) best = { cand, b };
}
assert(best.cand[2] === realN && best.cand[3] === realM, 'search N/M mismatch');
// restore expressions for the table (display without quotes where symbol)
const tableExpr = abbrev.map((a) => a.exprDisp);
const realByKey = new Map(abbrev.map((a) => [a.key, a.exprDisp]));
const slots = new Array(best.cand[0] + 1).fill('0');
for (const a of abbrev) slots[a.key.charCodeAt(0) % realN % realM] = a.exprDisp;
const tableCheck = slots.join(',');
// real table uses symbols without quotes (:print etc) and '...' for strings; compare semantically by normalising
const normExpr = (s) => s.replace(/^'(.*)'$/, (m, x) => (/^[:#]/.test(x) ? x : (x === '#{' || x === '#{E[' || x === ']}' || x === '.gsub' ? "'" + x + "'" : x)));
// build expected display exactly like real table: symbols as :x, strings quoted
const realNorm = realTable.replace(/:\w+/g, (m) => m); // keep
assert(tableCheck === realTable, 'computed table != real table in QR.rb: ' + tableCheck + ' vs ' + realTable);

// --- 6. length accounting: compressed s vs expanded (pre-abbrev) s ---
const sStartMark = code.indexOf('%q(', code.indexOf('puts(eval(')) + 3;
const sEnd = code.indexOf(').gsub(/[' + realCls + ']/)', sStartMark);
assert(sStartMark > 3 && sEnd > sStartMark, 's bounds');
const sComp = code.slice(sStartMark, sEnd);
const sStart = code.indexOf(sComp);
assert(sStart > 0 && sStart + cps(sComp) < cps(code), 's payload position in code');
const seqLenByKey = new Map(abbrev.map((a) => [a.key, cps(a.seq)]));
let sExpandedLen = 0; const keyCounts = {};
for (const ch of sComp) {
  if (seqLenByKey.has(ch)) { sExpandedLen += seqLenByKey.get(ch); keyCounts[ch] = (keyCounts[ch] || 0) + 1; }
  else sExpandedLen += 1;
}
// real code ends where PADDING starts; the last row is overwritten by COPYRIGHT + ")"
const padStart = code.indexOf('#_buffer_for_future_b');
assert(padStart > 0, 'padding start not found');
const codeEnd = padStart;
const lastRowStart = cps(code) - 223;
const tail5 = code.slice(codeEnd - 5, codeEnd);
assert(tail5 === ')*"")', 'code tail: ' + JSON.stringify(tail5));
const padStr = code.slice(codeEnd, lastRowStart);
assert(padStr.startsWith('#_buffer_for_future_b'), 'padding frag: ' + JSON.stringify(padStr));
const lastRow = code.slice(lastRowStart);
assert(lastRow.length === 223 && lastRow.endsWith(')'), 'last row shape');
const copyrightText = '  Quine Relay -- Copyright (c) 2013, 2014 Yusuke Endoh (@mametter), @hirekoke  ';
const sampGsub = qrRows.findIndex((r) => r.includes('gsub(/['));
const sampPad = qrRows.findIndex((r) => r.includes('#_buffer_for_future_b'));
assert(sampGsub >= 0 && sampPad >= 0, 'sample rows found');
assert(lastRow.includes(copyrightText), 'copyright in last row');
const copyrightIdx = code.indexOf(copyrightText);
const guardFired = code.slice(codeEnd - 7, codeEnd).includes(';');

// --- 7. code-gen.rb snippets ---
const cg = R('src/code-gen.rb').split(/\r?\n/);
const cgLine = (re, label) => findLine(cg, re, label) + 1;
function snippet(lines, file, a, b) { return { file, line: a + 1, text: normBlock(lines.slice(a, b + 1)) }; }
function around(lines, i, before, after) { return { file: null, line: i + 1 - before, text: normBlock(lines.slice(i - before, i + after + 1)) }; }
function classRange(name) {
  const a = findLine(cg, new RegExp('^class ' + name + ' < CodeGen'), name);
  let b = a + 1; while (b < cg.length && cg[b] !== 'end') b++;
  assert(b < cg.length, 'class end ' + name);
  return [a, b];
}
function methodRange(a, b, re, label) {
  const i = findLine(cg.slice(a, b + 1), re, label) + a;
  let j = i; while (j < b && cg[j] !== '  end') j++;
  return [i, j];
}
const [rustA, rustB] = classRange('Rust');
const [scalaA, scalaB] = classRange('Scala');
const [promA, promB] = classRange('Promela');
const [psA, psB] = classRange('PostScript');
const [pikeA, pikeB] = classRange('Pike');
const [perl5A, perl5B] = classRange('Perl5');
const [p3A, p3B] = classRange('Parser3');
const [pyA, pyB] = classRange('Python_R_Ratfor_Rc_REXX');
const [pietA, pietB] = classRange('PHP_Piet');
const [ookA, ookB] = classRange('Octave_Ook');
const [shkA, shkB] = classRange('Scilab_Sed_Shakespeare_SLang');
const [wsA, wsB] = classRange('VisualBasic_WebAssemblyBinary_WebAssemblyText_Whitespace');
const [vesA, vesB] = classRange('Vala_Velato');
const progA = findLine(cg, /^GenPrologue = /, 'GenPrologue');
const progB = findLine(cg.slice(progA), /^END$/, 'GenPrologue end') + progA;

const Eline = cgLine(/e=\->s\{Q\[Q\[s,B\],\?\"\]\.gsub\(N,B\+\?n\)\};/, 'e helper');
const Qline = cgLine(/Q=\->s,t=\?\$\{s\.gsub\(t\)\{B\+\$&\}\};/, 'Q helper');
const fline = cgLine(/^\s*def f\(s,n\)s\.gsub\(\/\.\{1,#\{n\*255\}\}\/m\)\{yield\$S=E\[\$s=\$&\]\}end;/, 'f helper');
const rpline = cgLine(/rp=\->s,r\{/, 'rp helper');

const cgFacts = {
  rust: snippet(cg, 'src/code-gen.rb', rustA, rustB),
  scala: snippet(cg, 'src/code-gen.rb', scalaA, scalaB),
  scalaCheck: snippet(cg, 'src/code-gen.rb', ...methodRange(scalaA, scalaB, /def check/, 'scala check')),
  promela: snippet(cg, 'src/code-gen.rb', promA, promB),
  postscript: snippet(cg, 'src/code-gen.rb', psA, psB),
  pike: snippet(cg, 'src/code-gen.rb', pikeA, pikeB),
  perl5: snippet(cg, 'src/code-gen.rb', perl5A, perl5B),
  parser3: snippet(cg, 'src/code-gen.rb', p3A, p3B),
  pythonR: snippet(cg, 'src/code-gen.rb', pyA, pyB),
  piet: snippet(cg, 'src/code-gen.rb', pietA, pietB),
  ook: snippet(cg, 'src/code-gen.rb', ookA, ookB),
  shakespeare: snippet(cg, 'src/code-gen.rb', shkA, shkB),
  whitespace: snippet(cg, 'src/code-gen.rb', wsA, wsB),
  velato: snippet(cg, 'src/code-gen.rb', vesA, vesB),
  helpers: {
    e: { file: 'src/code-gen.rb', line: Eline, text: normBlock(cg.slice(Eline - 1, Eline)) },
    Q: { file: 'src/code-gen.rb', line: Qline, text: normBlock(cg.slice(Qline - 1, Qline)) },
    f: { file: 'src/code-gen.rb', line: fline, text: normBlock(cg.slice(fline - 1, fline)) },
    rp: { file: 'src/code-gen.rb', line: rpline, text: normBlock(cg.slice(rpline - 1, rpline)) },
    prologue: snippet(cg, 'src/code-gen.rb', progA, progB),
  },
};

// --- 8. gen.rb snippets ---
const gLine = (re, label) => findLine(gen, re, label) + 1;
const foldA = gLine(/^s =$/, 'fold s =');
const genFacts = {
  fold: snippet(gen, 'src/QR.rb.gen.rb', foldA - 1, findLine(gen, /^  end$/, 'fold end')),
  abbrev: snippet(gen, 'src/QR.rb.gen.rb', abbrevStart, abbrevEnd),
  escapeKeys: { file: 'src/QR.rb.gen.rb', line: gLine(/s = s\.gsub\(\/\[#\{ ABBREV\.keys\.join \}\]\/\).*\\x%02x/, 'escape keys'), text: normBlock(gen.slice(gLine(/s = s\.gsub\(\/\[#\{ ABBREV\.keys\.join \}\]\/\).*\\x%02x/, 'escape keys') - 1, gLine(/s = s\.gsub\(\/\[#\{ ABBREV\.keys\.join \}\]\/\).*\\x%02x/, 'escape keys'))) },
  search: { file: 'src/QR.rb.gen.rb', line: gLine(/^# search perfect and simplest hash/, 'search comment'), text: normBlock(gen.slice(gLine(/^# search perfect and simplest hash/, 'search comment') - 1, gLine(/^\$N, \$M, \$B = /, 'search result'))) },
  tableGen: { file: 'src/QR.rb.gen.rb', line: gLine(/^a = \[0\] \* \(\$B\.max \+ 1\)/, 'table gen'), text: normBlock(gen.slice(gLine(/^a = \[0\] \* \(\$B\.max \+ 1\)/, 'table gen') - 1, gLine(/^a = a\.join\(","\)/, 'table join'))) },
  block: { file: 'src/QR.rb.gen.rb', line: gLine(/^code = <<-END\.split\.join/, 'code block'), text: normBlock(gen.slice(gLine(/^code = <<-END\.split\.join/, 'code block') - 1, gLine(/^END$/, 'block end'))) },
  grow: snippet(gen, 'src/QR.rb.gen.rb', gLine(/^while TEMPLATE\.count\("#"\)/, 'grow loop') - 1, findLine(gen.slice(gLine(/^while TEMPLATE\.count\("#"\)/, 'grow loop') - 1), /^end$/, 'grow end') + gLine(/^while TEMPLATE\.count\("#"\)/, 'grow loop') - 1),
  guard: snippet(gen, 'src/QR.rb.gen.rb', gLine(/^# the art cuts the code at every run/, 'guard comment') - 1, gLine(/^PAYLOAD = /, 'payload')),
  padding: snippet(gen, 'src/QR.rb.gen.rb', gLine(/^PADDING = /, 'padding') - 1, gLine(/^  center\(width/, 'copyright end')),
  fill: { file: 'src/QR.rb.gen.rb', line: gLine(/^code = TEMPLATE\.gsub/, 'fill'), text: normBlock(gen.slice(gLine(/^code = TEMPLATE\.gsub/, 'fill') - 1, gLine(/^code\[-1\] = "\)"$/, 'fill end'))) },
  ast: snippet(gen, 'src/QR.rb.gen.rb', gLine(/^# parse check/, 'ast comment'), gLine(/^run_check/, 'run_check')),
};

// --- 9. spoiler excerpts ---
const ex = JSON.parse(R('video/nested-dolls/spoiler-excerpts.json'));
for (const [k, v] of Object.entries(ex.files)) assert(sizeOf.get(k) === v.size, 'excerpt size mismatch ' + k);

// --- 10. images ---
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, p)).toString('base64');
const langs = b64('langs.png'), thumb = b64('thumbnail.png');

// --- 11. subtitles ---
const SUBS = [
  [0.4, 4.6, '先说是给谁看的：会写代码、还没写过 quine 的你。'],
  [5.3, 8.8, '《128 层套娃》—— 13.7 KB 的 QR.rb，怎么装下 128 个程序？'],
  [9.2, 13.8, '核心只有一句：它自包含——只要有 QR.rb 这一个文件，就能走完整条 128 棒。'],
  [14.2, 19.6, '每一棒里装着下一棒的完整源码；128 棒之后，又打印回与 QR.rb 逐字节相同的自己。'],
  [20.3, 27.2, 'quine 不神秘：程序里存一份自己源码的文字，运行时把它原样打印出来。'],
  [27.8, 34.6, '接力只改了打印对象：每一棒存的是下一棒的完整源码，打印的也是它。'],
  [35, 39.7, '所以一个 QR.rb 就够：一路打印到第 128 棒，结果与最初的 QR.rb 逐字节相同。'],
  [40.4, 48.6, '第一层：壳。每一棒的源码 = 当前语言的打印模板 + 一整个字符串，里面是下一棒的完整源码。'],
  [49.4, 58.6, '例 1：Rust。模板只有一行；真正的工作量是把下一棒源码里的引号、反斜杠、换行转义成字符串。'],
  [59.8, 67.6, '例 2：Scala。JVM 一个字符串常量最多 65,535 字节，所以切成小块，循环打印。'],
  [68.4, 77.8, '奇观：PHP 画一张 PNG 交给 Piet，Octave 生成 Ook!，还有莎士比亚剧本和 Whitespace。'],
  [79.4, 84.6, '语言换了 128 种，每一棒做的事始终没变：把下一棒的源码原样打印出来。'],
  [85.4, 96.6, '生成脚本从最内层一句 eval$s=%q(#$s) 开始，由内向外把 127 个包装器一层层套上去。'],
  [97.4, 106.6, '疑问：外层越套越大，为什么最终只有 13.7 KB？——外壳只占少量代码，真正膨胀的是字符串转义。'],
  [107.4, 115.4, '办法是缩写表：12 个高频片段各换成一个单字符，运行时用一条 gsub 查表还原。'],
  [115.6, 121.6, '还原表的索引直接写在 QR.rb 里：$&.ord%86%20，两个数字是搜索出来的最优解。'],
  [122.4, 134.6, '生成脚本还自检：AST 解析、内层 eval 还原比对，再把 128 条 check 全跑一遍。'],
  [135.4, 145.6, '第三层：src/uroboros.txt 是 59×211 的蛇形模板，每个 # 是一个等待代码填满的“洞”。'],
  [146.2, 159.6, '代码装不下，模板就自动加一圈边框：61×223、9,888 个洞；代码按每段连续 # 的宽度切块填入，多出的洞用填充串补齐。'],
  [160.2, 167.6, '留白让文件仍是合法 Ruby：空格分隔 %w 的单词；填充串以 # 开头，把自己注释掉。'],
  [168.2, 174.6, '彩蛋：thumbnail.png、langs.png、README、Makefile 也都是 src/*.gen.rb 生成的。'],
  [175.4, 182.6, '三层机制回顾：127 层包装器、12 项缩写的折叠、填进 9,888 个蛇形洞里的 13.7 KB。'],
  [183.2, 189.4, '基于 mame/quine-relay（MIT License）。下一步：年代重排、换介质接力——敬请期待。'],
];

const data = {
  fps: 30, duration: 190,
  steps: steps.map((s) => ({ n: s.n, from: s.from, to: s.to, target: s.target, size: s.size })),
  spoiler: { branch: 'spoiler', commit: tree.commit, date: '2026-09-01', fileCount: tree.files.length, totalBytes, qrBytes: spoilerQr },
  qr: {
    bytesWork: qrBytesWork, bytesLF: qrBytesLF, lines: 61, width: 223, crlf,
    codeLen: cps(code), codeEnd, lastRowStart, padFrag: padStr, tail5,
    copyrightIdx, copyrightText, guardFired,
    shellLen: codeEnd - cps(sComp), padLen: lastRowStart - codeEnd, lastRowLen: cps(code) - lastRowStart, sStart,
    rowsSample: { first: { row: 1, text: qrRows[0] }, gsub: { row: sampGsub + 1, text: qrRows[sampGsub] }, pad: { row: sampPad + 1, text: qrRows[sampPad] }, last: { row: 61, text: qrRows[60] } },
    text: qrRows.join('\n'),
    sCompLen: cps(sComp), sExpandedLen, keyCounts,
    table: { cls: realCls, table: realTable, N: realN, M: realM, calcTable: tableCheck },
  },
  template: { baseRows: 59, baseCols: 211, baseHashes, expRows: 61, expCols: 223, expHashes, addedHashes: (expHashes - baseHashes) - 0, rows: baseRows },
  abbrev,
  cgFacts, genFacts,
  excerpts: ex.files,
  langs, thumb,
  subs: SUBS.map((s, i) => ({ i: i + 1, a: s[0], b: s[1], zh: s[2] })),
};
fs.writeFileSync(path.join(here, 'data.js'), '// AUTO-GENERATED by extract-data.mjs. Do not edit.\nwindow.ND = ' + JSON.stringify(data) + ';\n');

// SRT
const tc = (t) => { const ms = Math.round(t * 1000); const h = String(Math.floor(ms / 3600000)).padStart(2, '0'); const m = String(Math.floor(ms % 3600000 / 60000)).padStart(2, '0'); const s = String(Math.floor(ms % 60000 / 1000)).padStart(2, '0'); const r = String(ms % 1000).padStart(3, '0'); return h + ':' + m + ':' + s + ',' + r; };
fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'nested-dolls.srt'), SUBS.map((s, i) => (i + 1) + '\n' + tc(s[0]) + ' --> ' + tc(s[1]) + '\n' + s[2] + '\n').join('\n'));

console.log('OK steps=%d spoilerFiles=%d totalBytes=%d', steps.length, tree.files.length, totalBytes);
console.log('QR.rb work=%d LF=%d rows=%d width=%d codeLen=%d codeEnd=%d lastRowStart=%d copyrightIdx=%d guardFired=%s', qrBytesWork, qrBytesLF, qrRows.length, qrRows[0].length, cps(code), codeEnd, lastRowStart, copyrightIdx, guardFired);
console.log('s compressed=%d expanded=%d ratio=%s  N=%d M=%d', cps(sComp), sExpandedLen, (sExpandedLen / cps(sComp)).toFixed(2), realN, realM);
console.log('table real = ' + realTable);
console.log('tail region: ' + JSON.stringify(code.slice(codeEnd - 22, codeEnd + 26)));
console.log('key counts: ' + JSON.stringify(keyCounts));
console.log('abbrev: ' + abbrev.map((a) => a.key + '=' + JSON.stringify(a.seq) + '/' + a.exprDisp).join(' '));

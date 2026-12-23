// Extracts data for the Media Relay video scene (video/media-relay).
//
// Reads:
//   - video/media-relay/run-snapshot.json          (trimmed real run from demo/media-relay)
//   - demo/media-relay/media-relay.mjs             (deterministic Q-free generator, recomputed here)
//   - video/media-relay/fixtures/04_qr.png         (Piet PNG carrier, decoded + base64)
//   - video/media-relay/fixtures/02_qr.pdf         (PostScript printed page, 1 page 792x612)
//   - video/media-relay/fixtures/02_qr-page.png    (gs raster of the PDF page, embedded as base64)
//   - video/media-relay/fixtures/08_qr.mid         (MIDI carrier, parsed here)
//   - video/media-relay/fixtures/08_qr-midi.json   (RMS frames + slow notes from midi-render.mjs)
//   - src/code-gen.rb                              (line numbers of the medium classes)
//
// Carriers and derived files live in fixtures/ and are recorded in run-snapshot.json
// (path + bytes + sha256), so this script needs neither demo/media-relay/run/ nor gs.
//
// Writes video/media-relay/data.js (window.MR) and video/media-relay/out/media-relay.srt.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseMidi } from './midi-render.mjs';
import { FPS, DURATION, CHAPTERS, MIDI_PLAY, MIDI_WINDOW, MIDI_SLOW, CUES } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
function assert(cond, msg) { if (!cond) { console.error('ASSERT FAILED:', msg); process.exit(1); } }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function assetPath(rel, hint) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { console.error('ASSERT FAILED: missing ' + rel + ' — ' + hint); process.exit(1); }
  return p;
}

const snap = JSON.parse(fs.readFileSync(path.join(here, 'run-snapshot.json'), 'utf8'));
const dsMod = await import(pathToFileURL(path.join(root, 'demo', 'media-relay', 'media-relay.mjs')).href);
const gen = dsMod.buildMediaRelayGenerator();
const genBuf = Buffer.from(gen.source, 'utf8');

const STEP_META = [
  { key: 'javascript', name: 'JavaScript generator', zh: 'JavaScript 生成器', short: 'JS 生成器', file: '01_gen.js', medium: 'text', mediumZh: '文本' },
  { key: 'postscript', name: 'PostScript', zh: 'PostScript', short: 'PostScript', file: '02_qr.ps', medium: 'document', mediumZh: '文档' },
  { key: 'ruby', name: 'Ruby', zh: 'Ruby', short: 'Ruby', file: '03_wrap.rb', medium: 'text', mediumZh: '文本' },
  { key: 'php_piet', name: 'PHP → Piet PNG', zh: 'PHP → Piet PNG', short: 'Piet PNG', file: '04_qr.php', medium: 'image', mediumZh: '图片' },
  { key: 'python', name: 'Python 3', zh: 'Python 3', short: 'Python 3', file: '05_wrap.py', medium: 'text', mediumZh: '文本' },
  { key: 'xslt', name: 'XSLT', zh: 'XSLT', short: 'XSLT', file: '06_qr.xslt', medium: 'document', mediumZh: '文档' },
  { key: 'perl', name: 'Perl 5', zh: 'Perl 5', short: 'Perl 5', file: '07_wrap.pl', medium: 'text', mediumZh: '文本' },
  { key: 'vala_velato', name: 'Vala → MIDI → Velato', zh: 'Vala → MIDI → Velato', short: 'MIDI · Velato', file: '08_qr.vala', medium: 'audio', mediumZh: '音频' }
];

// --- 1. verify snapshot against the deterministic generator ---
assert(genBuf.length === snap.generatorBytes, 'generator bytes ' + genBuf.length + ' != ' + snap.generatorBytes);
assert(snap.ok === true, 'report not ok');
assert(snap.hops.length === 8 && snap.sizes.length === 8, 'hop/size count');
assert(snap.order.length === 8, 'order length');
STEP_META.forEach(function (m, i) {
  assert(snap.order[i] === m.name, 'order[' + i + '] ' + snap.order[i] + ' != ' + m.name);
  const sz = snap.sizes[i];
  assert(sz.key === m.key && sz.name === m.name && sz.file === m.file, 'size row ' + i);
  const src = gen.steps[m.file];
  assert(src !== undefined, 'generator has no step ' + m.file);
  assert(sz.bytes === Buffer.byteLength(src, 'utf8'), 'source bytes ' + m.file + ': ' + sz.bytes + ' != ' + Buffer.byteLength(src, 'utf8'));
});
assert(snap.totalBytes === snap.sizes.reduce(function (a, s) { return a + s.bytes; }, 0), 'total bytes');
assert(snap.lap2 && snap.lap2.match === true, 'lap2 not ok');
assert(snap.lap2.target === STEP_META[1].file, 'lap2 target');
const firstOut = gen.steps[STEP_META[1].file];
assert(Buffer.byteLength(firstOut, 'utf8') === snap.lap2.bytes, 'lap2 bytes');
assert(sha256(Buffer.from(firstOut, 'utf8')).slice(0, 12) === snap.lap2.sha256, 'lap2 sha');

const hops = snap.hops.map(function (h, i) {
  const meta = STEP_META[i];
  const nextMeta = STEP_META[(i + 1) % STEP_META.length];
  const nextSrc = gen.steps[nextMeta.file];
  const nextBuf = Buffer.from(nextSrc, 'utf8');
  assert(h.hop === i + 1, 'hop number ' + h.hop);
  assert(h.key === meta.key, 'hop key ' + h.key);
  assert(h.name === meta.name, 'hop name ' + h.name);
  assert(h.medium === meta.medium, 'hop medium ' + h.name);
  assert(h.input === 'steps/' + meta.file, 'hop input ' + h.input);
  assert(h.prints === nextMeta.file, 'hop prints ' + h.prints);
  assert(h.closes === (i === 7), 'hop closes ' + h.closes);
  assert(nextBuf.length === h.bytes, 'hop bytes ' + h.hop + ': ' + h.bytes + ' != ' + nextBuf.length);
  assert(sha256(nextBuf).slice(0, 12) === h.sha256, 'hop sha ' + h.hop);
  assert(h.match === true, 'hop not matched ' + h.hop);
  const ms = h.stages.reduce(function (a, s) { return a + s.ms; }, 0);
  return {
    hop: h.hop,
    key: h.key,
    name: h.name,
    zh: meta.zh,
    short: meta.short,
    file: meta.file,
    medium: h.medium,
    mediumZh: meta.mediumZh,
    tool: h.tool,
    prints: h.prints,
    targetZh: nextMeta.zh,
    closes: h.closes,
    bytes: h.bytes,
    sourceBytes: snap.sizes[i].bytes,
    sha256: h.sha256,
    stages: h.stages,
    ms: ms,
    match: h.match
  };
});
const sourceMin = Math.min.apply(null, snap.sizes.map(function (s) { return s.bytes; }));
const sourceMax = Math.max.apply(null, snap.sizes.map(function (s) { return s.bytes; }));
assert(sourceMin === 7905 && sourceMax === 16731, 'source range ' + sourceMin + '-' + sourceMax);

// --- 2. Piet PNG carrier: decode, verify column heights, embed as data URL ---
const pngPath = assetPath(snap.media.png.file, 'tracked fixture (run trim-snapshot.mjs)');
const pngBuf = fs.readFileSync(pngPath);
assert(pngBuf.length === snap.media.png.bytes, 'png bytes ' + pngBuf.length);
assert(sha256(pngBuf) === snap.media.png.sha256, 'png sha');

function decodePng(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert(buf.subarray(0, 8).equals(sig), 'PNG signature');
  let off = 8, w = 0, h = 0, bd = 0, ct = 0, idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bd = data[8]; ct = data[9];
    } else if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  assert(bd === 8 && ct === 2, 'PNG must be 8-bit truecolour, got bd=' + bd + ' ct=' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = 3, stride = w * bpp;
  const rows = [];
  let prev = Buffer.alloc(stride);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++];
    const line = Buffer.from(raw.subarray(p, p + stride));
    p += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0;
      const up = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      if (f === 1) line[x] = (line[x] + a) & 255;
      else if (f === 2) line[x] = (line[x] + up) & 255;
      else if (f === 3) line[x] = (line[x] + ((a + up) >> 1)) & 255;
      else if (f === 4) {
        const pp = a + up - c;
        const pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c);
        const pr = (pa <= pb && pa <= pc) ? a : (pb <= pc ? up : c);
        line[x] = (line[x] + pr) & 255;
      }
    }
    rows.push(line);
    prev = line;
  }
  return { width: w, height: h, rows: rows };
}

const png = decodePng(pngBuf);
const pyBuf = Buffer.from(gen.steps['05_wrap.py'], 'utf8');
assert(png.width === 27728 && png.height === 128, 'png dims ' + png.width + 'x' + png.height);
assert(png.width === pyBuf.length * 3 + 2, 'png width != next source * 3 + 2');
const colHeights = [];
for (let c = 0; c < pyBuf.length; c++) {
  let nonBlack = 0;
  for (let y = 0; y < png.height; y++) {
    const o = c * 9; // 3 pixels per byte column, 3 bytes per pixel
    if (png.rows[y][o] !== 0 || png.rows[y][o + 1] !== 0 || png.rows[y][o + 2] !== 0) nonBlack++;
  }
  assert(nonBlack === pyBuf[c], 'column ' + c + ' height ' + nonBlack + ' != byte ' + pyBuf[c]);
  colHeights.push(nonBlack);
}
assert(colHeights.length === 9242, 'png column count');

const columnsFirst = [];
for (let c = 0; c < 11; c++) {
  const code = pyBuf[c];
  const ch = code === 10 ? '\\n' : String.fromCharCode(code);
  columnsFirst.push({ i: c, ch: ch, code: code, height: colHeights[c] });
}

// --- 2b. PostScript printed page: 02_qr.pdf from gs -sDEVICE=pdfwrite ---
const pdfPath = assetPath(snap.media.pdf.file, 'tracked fixture (run trim-snapshot.mjs)');
const pdfBuf = fs.readFileSync(pdfPath);
assert(pdfBuf.length === snap.media.pdf.bytes, 'pdf bytes ' + pdfBuf.length);
assert(sha256(pdfBuf) === snap.media.pdf.sha256, 'pdf sha');
const pdfCheck = snap.hops[1].pdfCheck;
assert(pdfCheck && pdfCheck.header && pdfCheck.eof, 'pdf header/eof');
assert(pdfCheck.pages === 1 && pdfCheck.singlePage, 'pdf single page');
assert(pdfCheck.width === 792 && pdfCheck.height === 612 && pdfCheck.landscape, 'pdf landscape 792x612');
const pagePath = assetPath(snap.media.page.file, 'tracked fixture (run trim-snapshot.mjs)');
const pageBuf = fs.readFileSync(pagePath);
assert(pageBuf.length === snap.media.page.bytes, 'page png bytes ' + pageBuf.length);
assert(sha256(pageBuf) === snap.media.page.sha256, 'page png sha');
const pagePng = decodePng(pageBuf);
assert(pagePng.width === 1760 && pagePng.height === 1360, 'page png dims ' + pagePng.width + 'x' + pagePng.height);

// --- 3. MIDI carrier: parse, verify the 9-notes-per-char encoding, RMS frames ---
const midiPath = assetPath(snap.media.midi.file, 'tracked fixture (run trim-snapshot.mjs)');
const midiBuf = fs.readFileSync(midiPath);
assert(midiBuf.length === snap.media.midi.bytes, 'midi bytes ' + midiBuf.length);
assert(sha256(midiBuf) === snap.media.midi.sha256, 'midi sha');
const midi = parseMidi(midiBuf);
assert(midi.format === 0 && midi.tracks === 1 && midi.division === 480, 'midi header');
assert(midi.trackBytes === 569164, 'midi track bytes ' + midi.trackBytes);
const midiCheck = snap.hops[7].midiCheck;
assert(midiCheck && midiCheck.trackBytes === 569164 && midiCheck.trackBytesMatch === true, 'midiCheck');
assert(midi.notes.length === genBuf.length * 9, 'note count ' + midi.notes.length + ' != ' + (genBuf.length * 9));
assert(midi.notes.length === 71145, 'note count 71145');
assert(midi.lastTick === 71145, 'last tick ' + midi.lastTick);

// every character c writes nine pitches: 0,9,7,4,5, d0,d1,d2, 7 (+60)
const allPitches = [];
for (let i = 0; i < midi.notes.length; i++) {
  const n = midi.notes[i];
  const c = genBuf[Math.floor(i / 9)];
  const k = i % 9;
  const d0 = Math.floor(Math.floor(c / 100) * 7 / 6) + 1;
  const d1 = Math.floor(Math.floor((c % 100) / 10) * 7 / 6) + 1;
  const d2 = Math.floor(Math.floor(c % 10) * 7 / 6) + 1;
  const exp = [0, 9, 7, 4, 5, d0, d1, d2, 7][k];
  assert(n.note - 60 === exp, 'note ' + i + ' pitch ' + (n.note - 60) + ' != ' + exp + ' (char ' + c + ' slot ' + k + ')');
  assert(n.start === i && n.end === i + 1, 'note ' + i + ' tick span ' + n.start + '-' + n.end);
  allPitches.push(n.note - 60);
}
assert(allPitches.length === midi.notes.length, 'pitch list');
const pitchSet = Array.from(new Set(midi.notes.map(function (n) { return n.note; }))).sort(function (a, b) { return a - b; });
assert(pitchSet.length === 12 && pitchSet[0] === 60 && pitchSet[11] === 71, 'pitch set');

// slowed, softened excerpt shown in the video: first MIDI_SLOW.chars characters
const slowGroupSpan = 9 * MIDI_SLOW.noteDt + MIDI_SLOW.groupGap;
const slowChars = [];
const slowNotes = [];
for (let ci = 0; ci < MIDI_SLOW.chars; ci++) {
  const code = genBuf[ci];
  const pitches = [];
  for (let k = 0; k < 9; k++) {
    const p = allPitches[ci * 9 + k];
    pitches.push(p);
    slowNotes.push({ ci: ci, k: k, t: +(ci * slowGroupSpan + k * MIDI_SLOW.noteDt).toFixed(4), p: p });
  }
  slowChars.push({ i: ci, ch: String.fromCharCode(code), code: code, t0: +(ci * slowGroupSpan).toFixed(4), pitches: pitches });
}
assert(slowNotes.length === MIDI_SLOW.chars * 9, 'slow notes ' + slowNotes.length);
assert(slowNotes[slowNotes.length - 1].t < MIDI_PLAY, 'last slow note outside window');

const midiJsonPath = assetPath(snap.media.midiJson.file, 'tracked fixture (run midi-render.mjs, then trim-snapshot.mjs)');
const midiJsonBuf = fs.readFileSync(midiJsonPath);
assert(midiJsonBuf.length === snap.media.midiJson.bytes, 'midi json bytes ' + midiJsonBuf.length);
assert(sha256(midiJsonBuf) === snap.media.midiJson.sha256, 'midi json sha');
const midiJson = JSON.parse(midiJsonBuf.toString('utf8'));
assert(midiJson.noteCount === 71145 && midiJson.division === 480 && midiJson.format === 0 && midiJson.tracks === 1, 'midi json facts');
assert(Math.abs(midiJson.duration - 74.109375) < 1e-6, 'midi duration ' + midiJson.duration);
assert(midiJson.slow && midiJson.slow.chars === MIDI_SLOW.chars && midiJson.slow.noteCount === slowNotes.length, 'midi slow json');
assert(Math.abs(midiJson.slow.duration - MIDI_PLAY) < 1e-9, 'slow duration ' + midiJson.slow.duration);
assert(midiJson.slow.notes.length === slowNotes.length, 'slow notes json');
midiJson.slow.notes.forEach(function (n, i) {
  assert(n.ci === slowNotes[i].ci && n.k === slowNotes[i].k && Math.abs(n.t - slowNotes[i].t) < 1e-6 && n.p === slowNotes[i].p, 'slow note ' + i);
});
const rmsWindow = midiJson.rms.slice(0, Math.round(MIDI_PLAY * FPS));
assert(rmsWindow.length === Math.round(MIDI_PLAY * FPS), 'rms window ' + rmsWindow.length);
assert(midiJson.rms.length === rmsWindow.length, 'rms total ' + midiJson.rms.length);
const rmsWindowDb = midiJson.rmsDb.slice(0, rmsWindow.length);
assert(rmsWindowDb.length === rmsWindow.length, 'rmsDb window ' + rmsWindowDb.length);

// --- 4. code-gen.rb medium nodes ---
const codegenSrc = fs.readFileSync(path.join(root, 'src', 'code-gen.rb'), 'utf8').split('\n');
function classLine(cls) {
  const re = new RegExp('^class\\s+' + cls + '\\s*<\\s*CodeGen\\b');
  for (let i = 0; i < codegenSrc.length; i++) if (re.test(codegenSrc[i])) return i + 1;
  return -1;
}
const CODEGEN = [
  { cls: 'PostScript', line: 141, name: 'PostScript', kind: '文档 / 页面语言', exec: 'gs -dNODISPLAY -q QR.ps / pdfwrite', detail: '( … )dup print + 单页横版文档', role: '文档棒', active: true },
  { cls: 'PHP_Piet', line: 166, name: 'PHP_Piet', kind: '图片', exec: 'php QR.php → npiet QR.png', detail: '128 行 PNG；npiet 读图执行', role: '图片棒', active: true },
  { cls: 'XSLT', line: 1458, name: 'XSLT', kind: '文档 / 样式表', exec: 'xsltproc QR.xslt', detail: 'CDATA + output method=text', role: '文档棒', active: true },
  { cls: 'Vala_Velato', line: 1571, name: 'Vala_Velato', kind: '音频 / 乐谱', exec: 'valac → Vlt.exe /s → mono', detail: 'MIDI 乐谱 + Velato 编译', role: '音频棒', active: true }
];
CODEGEN.forEach(function (r) {
  const at = classLine(r.cls);
  assert(at === r.line, 'code-gen.rb ' + r.cls + ' line ' + at + ' != ' + r.line);
  r.source = 'src/code-gen.rb:' + at;
});

// --- 5. snippets shown in the video (from the deterministic generator) ---
const genLines = gen.source.split('\n').filter(function (l) { return l.length > 0; });
const snippets = {
  gen: genLines.slice(0, 4).concat(['  ...']).concat([genLines[genLines.length - 1]]),
  ps: gen.steps['02_qr.ps'].split('\n')[0] + '\n(' + gen.steps['02_qr.ps'].slice(16, 56).split('\n')[0] + ' …)dup print/s exch def',
  rb: gen.steps['03_wrap.rb'].split('\n').slice(0, 3).join('\n').slice(0, 150),
  php: gen.steps['04_qr.php'].split('\n')[0].slice(0, 170),
  py: gen.steps['05_wrap.py'].split('\n').map(function (l, i) { return i === 0 ? l : l.slice(0, 96) + (l.length > 96 ? '…' : ''); }).join('\n'),
  pyExtra: gen.steps['05_wrap.py'].split('\n')[1].length - 95,
  xslt: gen.steps['06_qr.xslt'].slice(0, 170),
  pl: gen.steps['07_wrap.pl'].split('\n')[0].slice(0, 170),
  vala: gen.steps['08_qr.vala'].slice(0, 170)
};

// --- 6. subtitles (28) ---
const SUBS = [
  [0.20, 3.20, '先看一张图：27728 × 128 的像素，\n它不是插图，而是这一环的第 4 棒。'],
  [3.40, 6.90, '放大看：每列 3 像素宽，列高就是一个字节；\n整张图写着一份 Python 源码。'],
  [7.15, 11.80, 'npiet 04_qr.png 执行这张图，\n终端打印出下一棒 05_wrap.py，9,242 字节。'],
  [12.20, 17.40, '换介质接力：文本、文档、图片、声音，\n四种介质轮流传一棒，最后回到文本。'],
  [18.20, 22.20, '原版 code-gen.rb 里，介质节点早就有了：\nPostScript、PHP_Piet、XSLT、Vala_Velato。'],
  [22.40, 27.60, '文档用 gs 和 xsltproc 执行，\n图片交给 npiet，MIDI 交给 Vlt.exe 编译运行。'],
  [27.80, 33.40, '每一类介质都装得下一棒源码：\n文档、图片、声音，最后都打印回文本。'],
  [34.20, 38.80, '8 棒环用花插排法：每两棒介质之间\n夹一棒普通文本语言，介质不扎堆。'],
  [39.00, 44.20, 'JavaScript 生成器用 f.toString() 打印自己，\n其余 7 棒把下一棒源码包进自己的介质里。'],
  [44.40, 49.40, '8 棒源码合计 80,908 字节：\n从 7,905 字节的生成器，到 16,731 字节的 PostScript。'],
  [50.20, 54.60, '实测前四棒：JS 生成器 41 ms 打印 PostScript，\ngs 68 ms（打印 + 排页）、Ruby 20 ms，一路逐字节相等。'],
  [55.00, 60.60, '同一份 02_qr.ps：gs -dNODISPLAY 打印 Ruby 源码，\ngs -sDEVICE=pdfwrite 打成一页横版 PDF。'],
  [61.70, 65.40, '第 4 棒是一张图：27728 × 128 的 Piet PNG，\n每列 3 像素宽，列高就是一个字节。'],
  [65.60, 69.90, '图里写着 9,242 个字节：\n前 11 列正好是 import sys 和换行。'],
  [70.10, 74.90, 'php 1130 ms 写出这张图，npiet 113 ms 执行它；\n打印的 05_wrap.py 与下一棒源文件逐字节相等。'],
  [75.00, 79.40, '图片不靠 OCR、不靠猜：像素本身就是程序，\nnpiet 按色块一步步走，走出一份 Python。'],
  [80.20, 84.40, '后四棒：Python 5 ms、XSLT 1 ms、Perl 1 ms，\n逐字节打印出下一棒源码。'],
  [84.60, 88.90, '第 8 棒由 Vala 写出 MIDI：569,186 字节，\nformat 0、division 480，最后打印回 JS 生成器。'],
  [89.10, 91.80, '每个字符 9 个音符，一共 71,145 个音符；\n只有 12 个音高，每秒 960 个音。'],
  [92.20, 95.30, '听听这盘 MIDI 慢放后的开头 8 个字符：\n它既是一段声音，也是一个 Velato 程序。'],
  [95.50, 98.40, '音符不是配乐，是源码的编码：\n12 个音高循环，把 7,905 个字节一个个写进去。'],
  [98.90, 102.50, '再用 Vlt.exe /s 把 MIDI 编译成 08_qr.exe：\n运行它，打印出来的是 01_gen.js，7,905 字节。'],
  [102.80, 105.70, '第 8 棒闭合：输出与第 1 棒生成器逐字节相等，\nsha256 b9d0bb03cf32。'],
  [106.20, 110.80, '8 棒全部逐字节相等，第二圈也一致：\n生成器再跑一次，仍打印同一个 02_qr.ps。'],
  [111.00, 116.20, '源码合计 80,908 字节，7,905 到 16,731 字节一棒；\n每一棒都是独立源文件，能直接读、直接跑。'],
  [116.40, 121.20, '文本占 4 棒，文档、图片、音频各 1 棒；\n每一棒都真执行、真打印，逐字节相等。'],
  [122.20, 127.20, '换介质接力 MVP 就在 demo/media-relay/，\n8 棒真实执行，报告写进 run/report.json。'],
  [127.40, 133.20, '这一期先做到这里：\n8 棒真执行、真打印、逐字节相等，闭环已跑通。']
];

const D = {
  fps: FPS,
  duration: DURATION,
  chapters: CHAPTERS,
  cues: CUES,
  midiWindow: MIDI_WINDOW,
  midiPlay: MIDI_PLAY,
  subs: SUBS.map(function (s, i) { return { i: i + 1, a: s[0], b: s[1], zh: s[2] }; }),
  meta: {
    generatedAt: snap.generatedAt,
    generatorBytes: snap.generatorBytes,
    totalBytes: snap.totalBytes,
    sourceMin: sourceMin,
    sourceMax: sourceMax
  },
  hops: hops,
  sizes: snap.sizes,
  lap2: snap.lap2,
  codegen: CODEGEN,
  snippets: snippets,
  media: {
    pngWidth: png.width,
    pngHeight: png.height,
    pngBytes: pngBuf.length,
    pngSha: snap.media.png.sha256,
    pngDataUrl: 'data:image/png;base64,' + pngBuf.toString('base64'),
    pdf: {
      bytes: pdfBuf.length,
      sha256: snap.media.pdf.sha256,
      pages: pdfCheck.pages,
      width: pdfCheck.width,
      height: pdfCheck.height,
      pageBytes: pageBuf.length,
      pageWidth: pagePng.width,
      pageHeight: pagePng.height,
      pageDataUrl: 'data:image/png;base64,' + pageBuf.toString('base64')
    },
    columns: colHeights.length,
    colHeightMatchesBytes: true,
    columnsFirst: columnsFirst
  },
  midi: {
    bytes: midiBuf.length,
    format: midi.format,
    tracks: midi.tracks,
    division: midi.division,
    trackBytes: midi.trackBytes,
    ticks: midi.lastTick,
    duration: midiJson.duration,
    tempoUs: midi.tempoUs,
    noteCount: midi.notes.length,
    pitches: pitchSet,
    notesPerSecond: midiJson.notesPerSecond,
    perChar: 9,
    chars: genBuf.length,
    slow: {
      chars: MIDI_SLOW.chars,
      noteDt: MIDI_SLOW.noteDt,
      groupGap: MIDI_SLOW.groupGap,
      groupSpan: +slowGroupSpan.toFixed(4),
      duration: MIDI_PLAY,
      noteCount: slowNotes.length,
      charList: slowChars,
      notes: slowNotes
    },
    rmsWindow: rmsWindow,
    rmsWindowDb: rmsWindowDb
  }
};

fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'data.js'), 'window.MR = ' + JSON.stringify(D) + ';\n');

function tc(sec) {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  const whole = Math.floor(s);
  const ms = Math.round((s - whole) * 1000);
  return '00:' + String(m).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + ',' + String(ms).padStart(3, '0');
}
fs.writeFileSync(path.join(here, 'out', 'media-relay.srt'), SUBS.map(function (s, i) {
  return (i + 1) + '\n' + tc(s[0]) + ' --> ' + tc(s[1]) + '\n' + s[2] + '\n';
}).join('\n'));

console.log('OK media-relay: ' + hops.length + ' hops, generator=' + snap.generatorBytes + 'B, total=' + snap.totalBytes
  + 'B, source ' + sourceMin + '-' + sourceMax + 'B, png=' + png.width + 'x' + png.height + ' (' + pngBuf.length + 'B, '
  + colHeights.length + ' columns verified), midi=' + midiBuf.length + 'B / ' + midi.notes.length + ' notes / '
  + midiJson.duration.toFixed(5) + 's (slow: ' + MIDI_SLOW.chars + ' chars, ' + slowNotes.length + ' notes, ' + MIDI_PLAY + 's), chapters='
  + CHAPTERS.length + ', subs=' + SUBS.length);
console.log('png first columns: ' + columnsFirst.map(function (c) { return c.ch + '=' + c.code; }).join(' '));

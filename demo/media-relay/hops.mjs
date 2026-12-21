// Media Relay — single-hop executors.
//
// Each executor runs the tools of one hop for real and returns the bytes the
// hop printed, plus timing and any medium artifact info (PNG dimensions, MIDI
// track length). run.mjs and probe.mjs both use these functions so the full
// ring and the P1 / P2 probes exercise exactly the same commands.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, '..', '..');
const localVendorBin = path.join(repoRoot, 'vendor', 'local', 'bin');
// Container images keep npiet + Vlt.exe under /opt/media-relay so a whole repo can be bind-mounted at /work.
const imageVendorBin = process.env.MEDIA_RELAY_VENDOR_BIN || '/opt/media-relay/vendor/local/bin';
function hasVendorBin(dir) {
  return fs.existsSync(path.join(dir, 'npiet')) && fs.existsSync(path.join(dir, 'Vlt.exe'));
}
export const vendorBin = hasVendorBin(localVendorBin) ? localVendorBin : (hasVendorBin(imageVendorBin) ? imageVendorBin : localVendorBin);
export const VltPath = path.join(vendorBin, 'Vlt.exe');

export function childEnv() {
  const env = Object.assign({}, process.env, { LC_ALL: 'C' });
  env.PATH = vendorBin + path.delimiter + (env.PATH || '');
  return env;
}

function run(cmd, args, cwd, timeoutMs) {
  const t0 = performance.now();
  const r = spawnSync(cmd, args, {
    cwd: cwd,
    encoding: 'buffer',
    maxBuffer: 64 * 1024 * 1024,
    timeout: timeoutMs || 600000,
    env: childEnv()
  });
  const ms = Math.round(performance.now() - t0);
  const stdout = r.stdout || Buffer.alloc(0);
  const stderr = r.stderr || Buffer.alloc(0);
  if (r.error || r.status !== 0) {
    const err = new Error('command failed: ' + cmd + ' ' + args.join(' '));
    err.stdout = stdout;
    err.stderr = stderr;
    err.status = r.status;
    err.spawnError = r.error ? String(r.error) : null;
    err.ms = ms;
    throw err;
  }
  return { stdout: stdout, stderr: stderr, ms: ms };
}

export function readPng(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const info = {
    bytes: buf.length,
    signature: buf.length >= 33 && buf.subarray(0, 8).equals(sig),
    ihdr: buf.length >= 33 && buf.toString('ascii', 12, 16) === 'IHDR',
    width: 0,
    height: 0,
    bitDepth: 0,
    colorType: 0,
    idatBytes: 0,
    iend: false
  };
  if (info.ihdr) {
    info.width = buf.readUInt32BE(16);
    info.height = buf.readUInt32BE(20);
    info.bitDepth = buf[24];
    info.colorType = buf[25];
  }
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') info.idatBytes += len;
    if (type === 'IEND') info.iend = true;
    off += 12 + len;
  }
  return info;
}

export function readPdf(buf) {
  const text = buf.toString('latin1');
  const info = {
    bytes: buf.length,
    header: text.slice(0, 5) === '%PDF-',
    eof: /%%EOF\s*$/.test(text),
    pages: (text.match(/\/Type\s*\/Page\b/g) || []).length,
    width: 0,
    height: 0,
    mediaBox: ''
  };
  const box = text.match(/\/MediaBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/);
  if (box) {
    info.width = (+box[3]) - (+box[1]);
    info.height = (+box[4]) - (+box[2]);
    info.mediaBox = box[0];
  }
  return info;
}

export function readMidi(buf) {
  const info = {
    bytes: buf.length,
    header: buf.length >= 22 && buf.toString('ascii', 0, 4) === 'MThd',
    headerLength: 0,
    format: 0,
    tracks: 0,
    division: 0,
    trackTag: false,
    trackBytes: 0
  };
  if (!info.header) return info;
  info.headerLength = buf.readUInt32BE(4);
  info.format = buf.readUInt16BE(8);
  info.tracks = buf.readUInt16BE(10);
  info.division = buf.readUInt16BE(12);
  info.trackTag = buf.toString('ascii', 14, 18) === 'MTrk';
  if (info.trackTag) info.trackBytes = buf.readUInt32BE(18);
  return info;
}

function fail(tag, err) {
  const e = new Error('hop failed: ' + tag + ' — ' + err.message);
  e.cause = err;
  throw e;
}

export function execHop(key, inputFile, mediaDir) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stages = [];
  const artifacts = {};
  try {
    if (key === 'javascript') {
      const r = run('node', [inputFile], mediaDir);
      stages.push({ name: 'node', ms: r.ms });
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'postscript') {
      const r = run('gs', ['-dNODISPLAY', '-q', inputFile], mediaDir);
      stages.push({ name: 'gs', ms: r.ms });
      const pdfPath = path.join(mediaDir, '02_qr.pdf');
      const r2 = run('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-sOutputFile=' + pdfPath, inputFile], mediaDir);
      stages.push({ name: 'gs pdfwrite', ms: r2.ms });
      artifacts.pdf = readPdf(fs.readFileSync(pdfPath));
      artifacts.pdfFile = pdfPath;
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'ruby') {
      const r = run('ruby', [inputFile], mediaDir);
      stages.push({ name: 'ruby', ms: r.ms });
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'php_piet') {
      const r1 = run('php', [inputFile], mediaDir);
      stages.push({ name: 'php', ms: r1.ms });
      const pngPath = path.join(mediaDir, '04_qr.png');
      fs.writeFileSync(pngPath, r1.stdout);
      artifacts.png = readPng(r1.stdout);
      artifacts.pngFile = pngPath;
      const r2 = run('npiet', [pngPath], mediaDir);
      stages.push({ name: 'npiet', ms: r2.ms });
      return { out: r2.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'python') {
      const r = run('python3', [inputFile], mediaDir);
      stages.push({ name: 'python3', ms: r.ms });
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'xslt') {
      const r = run('xsltproc', [inputFile], mediaDir);
      stages.push({ name: 'xsltproc', ms: r.ms });
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'perl') {
      const r = run('perl', [inputFile], mediaDir);
      stages.push({ name: 'perl', ms: r.ms });
      return { out: r.stdout, stages: stages, artifacts: artifacts };
    }
    if (key === 'vala_velato') {
      const exePath = path.join(mediaDir, '08_qr');
      const r1 = run('valac', ['-o', exePath, inputFile], mediaDir);
      stages.push({ name: 'valac', ms: r1.ms });
      const r2 = run(exePath, [], mediaDir);
      stages.push({ name: '08_qr (MIDI writer)', ms: r2.ms });
      const midPath = path.join(mediaDir, '08_qr.mid');
      fs.writeFileSync(midPath, r2.stdout);
      artifacts.midi = readMidi(r2.stdout);
      artifacts.midiFile = midPath;
      const r3 = run('mono', [VltPath, '/s', '08_qr.mid'], mediaDir);
      stages.push({ name: 'Vlt.exe /s', ms: r3.ms });
      const r4 = run('mono', [path.join(mediaDir, '08_qr.exe')], mediaDir);
      stages.push({ name: '08_qr.exe', ms: r4.ms });
      return { out: r4.stdout, stages: stages, artifacts: artifacts };
    }
  } catch (err) {
    if (err && err.cause) throw err;
    fail(key, err);
  }
  throw new Error('no runner for ' + key);
}

export function formatStages(stages) {
  return stages.map(function (s) { return s.name + ' ' + s.ms + 'ms'; }).join(' + ');
}

// Builds the deployable static site into site/dist.
//
// Usage: node site/build.mjs
//
// Steps:
//   1. run video/*/extract-data.mjs so each scene gets a fresh data.js from repo files
//   2. copy the site page, repo image assets and all HTML scenes into site/dist
//   3. write build-info.js (ref/sha used for repo links) and .nojekyll
//   4. verify the expected outputs exist
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dist = path.join(here, 'dist');

function runNode(script, label) {
  const res = spawnSync(process.execPath, [script], { cwd: root, stdio: 'inherit' });
  if (res.error || res.status !== 0) {
    console.error('FAILED: ' + label + (res.error ? ' (' + res.error.message + ')' : ' exit ' + res.status));
    process.exit(1);
  }
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return '';
  }
}

const SCENES = ['uroboros', 'nested-dolls', 'chrono-relay', 'media-relay', 'selfprint'];

// 1. regenerate scene data.js from the repository sources
for (const scene of SCENES) {
  const script = path.join(root, 'video', scene, 'extract-data.mjs');
  if (!fs.existsSync(script)) {
    console.error('missing extractor: ' + script);
    process.exit(1);
  }
  console.log('== extract ' + scene);
  runNode(script, 'extract ' + scene);
}

// 2. clean output directory
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// 3. static site files
for (const f of ['index.html', 'style.css', 'series.js', 'app.js']) {
  fs.copyFileSync(path.join(here, f), path.join(dist, f));
}

// 4. repository images (read-only copies)
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
for (const f of ['langs.png', 'thumbnail.png']) {
  fs.copyFileSync(path.join(root, f), path.join(dist, 'assets', f));
}

// 5. HTML scenes (single-file Canvas storyboards + generated data.js)
for (const scene of SCENES) {
  const out = path.join(dist, 'scenes', scene);
  fs.mkdirSync(out, { recursive: true });
  for (const f of ['index.html', 'data.js']) {
    const src = path.join(root, 'video', scene, f);
    if (!fs.existsSync(src)) {
      console.error('missing scene file: ' + src);
      process.exit(1);
    }
    fs.copyFileSync(src, path.join(out, f));
  }
}

// 6. build info: the ref/sha the repo links on the page should point at
const ref = process.env.GITHUB_REF_NAME || process.env.QR_REF || git(['rev-parse', '--abbrev-ref', 'HEAD']) || 'master';
const sha = (process.env.GITHUB_SHA || git(['rev-parse', '--short=12', 'HEAD']) || 'local').slice(0, 12);
fs.writeFileSync(path.join(dist, 'build-info.js'), 'window.QR_BUILD = ' + JSON.stringify({ ref, sha }) + ';\n');
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

// 7. verify required outputs
const REQUIRED = [
  'index.html', 'style.css', 'series.js', 'app.js', 'build-info.js',
  'assets/langs.png', 'assets/thumbnail.png',
  'scenes/uroboros/index.html', 'scenes/uroboros/data.js',
  'scenes/nested-dolls/index.html', 'scenes/nested-dolls/data.js',
  'scenes/chrono-relay/index.html', 'scenes/chrono-relay/data.js',
  'scenes/media-relay/index.html', 'scenes/media-relay/data.js',
  'scenes/selfprint/index.html', 'scenes/selfprint/data.js'
];
let checkedBytes = 0;
for (const f of REQUIRED) {
  const p = path.join(dist, f);
  if (!fs.existsSync(p) || fs.statSync(p).size === 0) {
    console.error('build check failed: ' + f);
    process.exit(1);
  }
  checkedBytes += fs.statSync(p).size;
}
console.log('OK site/dist ready: ' + REQUIRED.length + ' files checked, ref=' + ref + ' sha=' + sha + ', bytes(checked)=' + checkedBytes);

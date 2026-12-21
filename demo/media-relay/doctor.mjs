// Media Relay — tool doctor.
// Checks the commands used by run.mjs / probe.mjs and prints versions; exits
// non-zero if any command or the Velato executable is missing.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { repoRoot, vendorBin, VltPath } from './hops.mjs';

const CHECKS = [
  ['node', ['--version'], 'Node.js (JavaScript generator)'],
  ['gs', ['--version'], 'Ghostscript (PostScript)'],
  ['ruby', ['--version'], 'Ruby'],
  ['php', ['--version'], 'PHP CLI (Piet PNG writer)'],
  ['python3', ['--version'], 'Python 3'],
  ['xsltproc', ['--version'], 'libxslt (XSLT)'],
  ['perl', ['-v'], 'Perl 5'],
  ['valac', ['--version'], 'Vala compiler (MIDI writer)'],
  ['mono', ['--version'], 'Mono runtime (Vlt.exe / 08_qr.exe)'],
  ['mcs', ['--version'], 'Mono C# compiler']
];

let missing = 0;

for (const [cmd, args, label] of CHECKS) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 15000 });
  if (r.error || r.status !== 0) {
    missing++;
    console.log('MISSING  ' + cmd.padEnd(9) + '  ' + label);
    continue;
  }
  const out = String((r.stdout || '') + (r.stderr || '')).split(/\r?\n/).filter(Boolean)[0] || '(ok)';
  console.log('ok       ' + cmd.padEnd(9) + '  ' + out.trim() + '  · ' + label);
}

{
  // npiet has no version flag; running it with no arguments prints usage with
  // the version and PNG support on stderr.
  const env = Object.assign({}, process.env);
  env.PATH = vendorBin + path.delimiter + (env.PATH || '');
  const r = spawnSync('npiet', [], { encoding: 'utf8', timeout: 15000, env: env });
  const text = String((r.stdout || '') + (r.stderr || '')).split(/\r?\n/).filter(Boolean)[0] || '';
  if (r.error || !/npiet v/.test(text)) {
    missing++;
    console.log('MISSING  ' + 'npiet'.padEnd(9) + '  Piet interpreter (image hop)');
  } else {
    console.log('ok       ' + 'npiet'.padEnd(9) + '  ' + text.trim() + '  · Piet interpreter (image hop)');
  }
}

if (fs.existsSync(VltPath)) {
  const shownVlt = VltPath.startsWith(repoRoot + path.sep) ? path.relative(process.cwd(), VltPath) : VltPath;
  console.log('ok       ' + 'Vlt.exe'.padEnd(9) + '  ' + shownVlt + '  · Velato (audio hop)');
} else {
  missing++;
  console.log('MISSING  ' + 'Vlt.exe'.padEnd(9) + '  expected at vendor/local/bin/Vlt.exe (make -C vendor local/bin/Vlt.exe)');
}

if (missing) {
  console.error('\n' + missing + ' item(s) missing. Provide the missing tools and re-run doctor.mjs.');
  process.exit(1);
}
console.log('\nall tools present — ready for `node demo/media-relay/run.mjs`');

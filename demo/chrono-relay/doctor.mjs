// Chrono-Relay 2 — environment doctor (zero install).
// Checks the commands used by run.mjs and prints versions; exits non-zero if any are missing.
import { spawnSync } from 'node:child_process';

const CHECKS = [
  ['clang', ['--version'], 'C / C++ compiler (Apple clang)'],
  ['clang++', ['--version'], 'C++ compiler'],
  ['awk', ['--version'], 'AWK (BSD awk on macOS)'],
  ['perl', ['-v'], 'Perl 5'],
  ['bash', ['--version'], 'Bash (3.2 on macOS)'],
  ['python3', ['--version'], 'Python 3'],
  ['node', ['--version'], 'Node.js (JavaScript + TypeScript type stripping)'],
  ['ruby', ['--version'], 'Ruby'],
  ['go', ['version'], 'Go'],
  ['rustc', ['--version'], 'Rust'],
  ['zig', ['version'], 'Zig']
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
if (missing) {
  console.error('\n' + missing + ' command(s) missing. This demo is designed to run with zero installs on macOS with Xcode + Homebrew; see plans/chrono-relay-demo.md.');
  process.exit(1);
}
console.log('\nall commands present — ready for `node demo/chrono-relay/run.mjs`');

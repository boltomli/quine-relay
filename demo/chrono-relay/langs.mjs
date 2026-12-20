// Chrono-Relay — language metadata (chronological ring).
//
// Twelve languages, ordered by their first public appearance year, form a
// closed ring:
//
//   1972 C -> 1977 AWK -> 1985 C++ -> 1987 Perl 5 -> 1989 Bash -> 1991 Python 3
//   -> 1995 JavaScript -> 1995 Ruby -> 2009 Go -> 2010 Rust -> 2012 TypeScript
//   -> 2016 Zig -> 1972 C
//
// Only metadata lives here. The actual ring implementation is the Q-free
// generator in qfree.mjs + the executor in run-qfree.mjs; there is no shared
// table Q in this demo. (Shared-table and other approaches appear only in the
// comparison table of the README / video script.)

export const RING = [
  { key: 'c', name: 'C', year: '1972', file: 'ring01_c.c', tool: 'gcc' },
  { key: 'awk', name: 'AWK', year: '1977', file: 'ring02_awk.awk', tool: 'awk' },
  { key: 'cpp', name: 'C++', year: '1985', file: 'ring03_cpp.cpp', tool: 'g++' },
  { key: 'perl', name: 'Perl 5', year: '1987', file: 'ring04_perl.pl', tool: 'perl' },
  { key: 'bash', name: 'Bash', year: '1989', file: 'ring05_bash.sh', tool: 'bash' },
  { key: 'python', name: 'Python 3', year: '1991', file: 'ring06_python.py', tool: 'python3' },
  { key: 'javascript', name: 'JavaScript', year: '1995', file: 'ring07_javascript.js', tool: 'node' },
  { key: 'ruby', name: 'Ruby', year: '1995', file: 'ring08_ruby.rb', tool: 'ruby' },
  { key: 'go', name: 'Go', year: '2009', file: 'ring09_go.go', tool: 'go' },
  { key: 'rust', name: 'Rust', year: '2010', file: 'ring10_rust.rs', tool: 'rustc' },
  { key: 'typescript', name: 'TypeScript', year: '2012', file: 'ring11_typescript.ts', tool: 'node (TS)' },
  { key: 'zig', name: 'Zig', year: '2016', file: 'ring12_zig.zig', tool: 'zig' }
];

export function byKey(key) {
  const found = RING.find(function (l) { return l.key === key; });
  if (!found) throw new Error('unknown language: ' + key);
  return found;
}

// Q-free comparison ring: no shared table Q.
//
// One JavaScript generator rebuilds its own source with f.toString(). Every
// other language is a plain literal wrapper that prints the next program's
// full source. Ring (chronological):
//   C -> AWK -> C++ -> Perl 5 -> Bash -> Python 3 -> JavaScript ->
//   Ruby -> Go -> Rust -> TypeScript -> Zig -> C
// Rotated to start at the JavaScript generator:
//   JavaScript -> Ruby -> Go -> Rust -> TypeScript -> Zig -> C -> AWK ->
//   C++ -> Perl 5 -> Bash -> Python 3 -> JavaScript
//
// This file only builds the generator source; run-qfree.mjs executes and
// verifies the ring.

const f = () => {
  const F = 'f=' + f.toString() + ';f()\n';
  const tag = (s, base) => {
    let t = base;
    const lines = s.split('\n');
    while (lines.indexOf(t) >= 0) t += '_';
    return t;
  };
  const cEsc = (s) => {
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '\\') o += '\\\\';
      else if (ch === '"') o += '\\"';
      else if (ch === '\n') o += '\\n';
      else if (ch === '?') o += '\\?';
      else o += ch;
    }
    return o;
  };
  const cW = (s) => {
    const parts = [];
    for (let i = 0; i < s.length; i += 800) parts.push('"' + cEsc(s.slice(i, i + 800)) + '"');
    return '#include <stdio.h>\nint main(void) {\n    fputs(\n        ' + parts.join('\n        ') + ',\n        stdout);\n    return 0;\n}\n';
  };
  const awkW = (s) => {
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '\\') o += '\\\\';
      else if (ch === '"') o += '\\"';
      else if (ch === '\n') o += '\\n';
      else o += ch;
    }
    return 'BEGIN {\n  printf "%s", "' + o + '"\n}\n';
  };
  const cppW = (s) => {
    let d = 'QR';
    while (s.indexOf(')' + d + '"') >= 0) d += '_';
    return '#include <cstdio>\nint main() {\n    const char *s = R"' + d + '(' + s + ')' + d + '";\n    std::fputs(s, stdout);\n    return 0;\n}\n';
  };
  const perlW = (s) => {
    const t = tag(s, 'CHRONO_EOF');
    return "print <<'" + t + "';\n" + s + t + '\n';
  };
  const bashW = (s) => {
    const t = tag(s, 'CHRONO_EOF');
    return "cat <<'" + t + "'\n" + s + t + '\n';
  };
  const pythonW = (s) => 'import sys\nsys.stdout.write(' + JSON.stringify(s) + ')\n';
  const rubyW = (s) => {
    const t = tag(s, 'CHRONO_EOF');
    return "$stdout.binmode\n$stdout.write(<<'" + t + "')\n" + s + t + '\n';
  };
  const goW = (s) => {
    const bt = String.fromCharCode(96);
    let expr;
    if (s.indexOf(bt) < 0) expr = bt + s + bt;
    else expr = s.split(bt).map((x) => bt + x + bt).join(' + "' + bt + '" + ');
    return 'package main\n\nimport "os"\n\nfunc main() {\n    os.Stdout.WriteString(' + expr + ')\n}\n';
  };
  const rustW = (s) => {
    let k = 1;
    let h = '#'.repeat(k);
    while (s.indexOf('"' + h) >= 0) { k++; h = '#'.repeat(k); }
    return 'fn main() {\n    print!("{}", r' + h + '"' + s + '"' + h + ');\n}\n';
  };
  const tsW = (s) => 'const s: string = ' + JSON.stringify(s) + ';\nprocess.stdout.write(s);\n';
  const zigW = (s) => {
    const body = s.endsWith('\n') ? s.slice(0, -1) : s;
    const lit = body.split('\n').map((line) => '        \\\\' + line).join('\n');
    return 'const std = @import("std");\n\nfn wr(bytes: []const u8) void {\n    var off: usize = 0;\n    while (off < bytes.len) {\n        const n = std.posix.write(1, bytes[off..]) catch return;\n        if (n == 0) return;\n        off += n;\n    }\n}\n\npub fn main() void {\n    const s =\n' + lit + '\n    ;\n    wr(s);\n}\n';
  };
  const p01 = pythonW(F);
  const p02 = bashW(p01);
  const p03 = perlW(p02);
  const p04 = cppW(p03);
  const p05 = awkW(p04);
  const p06 = cW(p05);
  const p07 = zigW(p06);
  const p08 = tsW(p07);
  const p09 = rustW(p08);
  const p10 = goW(p09);
  const p11 = rubyW(p10);
  process.stdout.write(p11);
};

export const QFREE_ORDER = ['c', 'awk', 'cpp', 'perl', 'bash', 'python', 'javascript', 'ruby', 'go', 'rust', 'typescript', 'zig'];

export function buildQfreeGenerator() {
  const source = 'f=' + f.toString() + ';f()\n';
  const bad = source.match(/[^\x20-\x7E\n]/);
  if (bad) throw new Error('non-ASCII byte in qfree generator: ' + JSON.stringify(bad[0]));
  if (!source.endsWith('\n')) throw new Error('qfree generator must end with LF');
  // Self-source invariant.
  if (source !== 'f=' + f.toString() + ';f()\n') throw new Error('bad generator shape');
  return { source: source };
}

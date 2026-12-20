// Chrono-Relay — zero-install chronological ring.
//
// Twelve languages that are already present on this machine, ordered by their
// first public appearance year, form a closed ring:
//
//   1972 C -> 1977 AWK -> 1985 C++ -> 1987 Perl 5 -> 1989 Bash -> 1991 Python 3
//   -> 1995 JavaScript -> 1995 Ruby -> 2009 Go -> 2010 Rust -> 2012 TypeScript
//   -> 2016 Zig -> 1972 C
//
// Insertion rule (shared table Q, merged from the original insert-language prototype):
//   - every program carries the same hex table Q = hex(pre) + '|' + hex(post) ...
//   - a program in language k decodes the (pre, post) pair of the NEXT language
//     from Q, prints pre[next], prints Q itself, prints post[next];
//   - that output is byte-for-byte the source of the next program.
//
// Every generated source is pure ASCII (0x20-0x7E), LF line endings, ends with LF.

function hexEncode(s) {
  const b = Buffer.from(s, 'latin1');
  let out = '';
  for (let i = 0; i < b.length; i++) out += (b[i] < 16 ? '0' : '') + b[i].toString(16);
  return out;
}

export function checkSource(s, what) {
  if (!/^[\x20-\x7E\n]*$/.test(s)) throw new Error('non-ASCII or control byte in ' + what);
  if (!s.endsWith('\n')) throw new Error('missing trailing newline in ' + what);
  return s;
}

function cTemplate(next) {
  return {
    pre: [
      '#include <stdio.h>',
      '#include <string.h>',
      'static int hv(char c){ return c <= \'9\' ? c - \'0\' : c - \'a\' + 10; }',
      'static void put(const char *h, size_t n){ size_t i; for(i = 0; i < n; i += 2){ unsigned char b = (unsigned char)(hv(h[i]) * 16 + hv(h[i+1])); fwrite(&b, 1, 1, stdout); } }',
      'static void seg(const char *q, int idx){ size_t n = strlen(q), start = 0, i; int k = 0; for(i = 0; i <= n; i++){ if(i == n || q[i] == \'|\'){ if(k == idx){ put(q + start, i - start); return; } k++; start = i + 1; } } }',
      'int main(void){ const char *q = "'
    ].join('\n'),
    post: [
      '";',
      '    seg(q, ' + (2 * next) + ');',
      '    fputs(q, stdout);',
      '    seg(q, ' + (2 * next + 1) + ');',
      '    return 0;',
      '}',
      ''
    ].join('\n')
  };
}

function awkTemplate(next) {
  // AWK arrays are 1-based: pre segment = t[2*next+1], post segment = t[2*next+2].
  const preIdx = 2 * next + 1;
  const postIdx = 2 * next + 2;
  const hexLine = '    out = out sprintf("%c", (index("0123456789abcdef", substr(h, i, 1)) - 1) * 16 + index("0123456789abcdef", substr(h, i+1, 1)) - 1)';
  const postLines = [
    '"',
    '  split(q, t, "[|]")',
    '  h = t[' + preIdx + ']',
    '  out = ""',
    '  for (i = 1; i <= length(h); i += 2) {',
    hexLine,
    '  }',
    '  printf "%s", out',
    '  printf "%s", q',
    '  h = t[' + postIdx + ']',
    '  out = ""',
    '  for (i = 1; i <= length(h); i += 2) {',
    hexLine,
    '  }',
    '  printf "%s", out',
    '  exit',
    '}',
    ''
  ];
  return {
    pre: ['BEGIN {', '  q = "'].join('\n'),
    post: postLines.join('\n')
  };
}

function cppTemplate(next) {
  return {
    pre: [
      '#include <cstdio>',
      '#include <string>',
      'static int hv(char c){ return c <= \'9\' ? c - \'0\' : c - \'a\' + 10; }',
      'static void put(const std::string &h, size_t a, size_t b){ for(size_t i = a; i < b; i += 2){ unsigned char v = (unsigned char)(hv(h[i]) * 16 + hv(h[i+1])); std::fwrite(&v, 1, 1, stdout); } }',
      'static void seg(const std::string &q, int idx){ size_t start = 0; int k = 0; for(size_t i = 0; i <= q.size(); i++){ if(i == q.size() || q[i] == \'|\'){ if(k == idx){ put(q, start, i); return; } k++; start = i + 1; } } }',
      'int main(){ const std::string q = "'
    ].join('\n'),
    post: [
      '";',
      '    seg(q, ' + (2 * next) + ');',
      '    std::fwrite(q.data(), 1, q.size(), stdout);',
      '    seg(q, ' + (2 * next + 1) + ');',
      '    return 0;',
      '}',
      ''
    ].join('\n')
  };
}

function perlTemplate(next) {
  return {
    pre: [
      'use strict;',
      'use warnings;',
      'binmode STDOUT;',
      'my $q = "'
    ].join('\n'),
    post: [
      '";',
      'my @t = split(/\\|/, $q, -1);',
      'print pack("H*", $t[' + (2 * next) + ']);',
      'print $q;',
      'print pack("H*", $t[' + (2 * next + 1) + ']);',
      ''
    ].join('\n')
  };
}

function bashTemplate(next) {
  return {
    pre: "q='",
    post: [
      "'",
      'parts=(${q//|/ })',
      'dec() {',
      '  local h=$1 out= i',
      '  for ((i=0; i<${#h}; i+=2)); do out+="\\x${h:i:2}"; done',
      '  printf \'%b\' "$out"',
      '}',
      'dec "${parts[' + (2 * next) + ']}"',
      'printf \'%s\' "$q"',
      'dec "${parts[' + (2 * next + 1) + ']}"',
      ''
    ].join('\n')
  };
}

function pythonTemplate(next) {
  return {
    pre: [
      'import sys',
      'Q = "'
    ].join('\n'),
    post: [
      '"',
      't = Q.split("|")',
      'sys.stdout.buffer.write(bytes.fromhex(t[' + (2 * next) + ']) + Q.encode("ascii") + bytes.fromhex(t[' + (2 * next + 1) + ']))',
      ''
    ].join('\n')
  };
}

function javascriptTemplate(next) {
  return {
    pre: 'const Q = "',
    post: [
      '";',
      'const t = Q.split("|");',
      'const dec = (h) => Buffer.from(h, "hex");',
      'process.stdout.write(Buffer.concat([dec(t[' + (2 * next) + ']), Buffer.from(Q, "ascii"), dec(t[' + (2 * next + 1) + '])]));',
      ''
    ].join('\n')
  };
}

function rubyTemplate(next) {
  return {
    pre: [
      '$stdout.binmode',
      'q = "'
    ].join('\n'),
    post: [
      '"',
      't = q.split("|", -1)',
      '$stdout.write([t[' + (2 * next) + ']].pack("H*"))',
      '$stdout.write(q)',
      '$stdout.write([t[' + (2 * next + 1) + ']].pack("H*"))',
      ''
    ].join('\n')
  };
}

function goTemplate(next) {
  return {
    pre: [
      'package main',
      '',
      'import (',
      '    "encoding/hex"',
      '    "os"',
      '    "strings"',
      ')',
      '',
      'func main() {',
      '    q := "'
    ].join('\n'),
    post: [
      '";',
      '    t := strings.Split(q, "|")',
      '    a, _ := hex.DecodeString(t[' + (2 * next) + '])',
      '    b, _ := hex.DecodeString(t[' + (2 * next + 1) + '])',
      '    os.Stdout.Write(a)',
      '    os.Stdout.WriteString(q)',
      '    os.Stdout.Write(b)',
      '}',
      ''
    ].join('\n')
  };
}

function rustTemplate(next) {
  return {
    pre: [
      'use std::io::Write;',
      '',
      'fn hv(c: u8) -> u8 {',
      '    if c <= b\'9\' { c - b\'0\' } else { c - b\'a\' + 10 }',
      '}',
      'fn dec(h: &str) -> Vec<u8> {',
      '    let b = h.as_bytes();',
      '    let mut out = Vec::with_capacity(b.len() / 2);',
      '    let mut i = 0;',
      '    while i + 1 < b.len() {',
      '        out.push(hv(b[i]) * 16 + hv(b[i + 1]));',
      '        i += 2;',
      '    }',
      '    out',
      '}',
      'fn main() {',
      '    let q = "'
    ].join('\n'),
    post: [
      '";',
      '    let t: Vec<&str> = q.split(\'|\').collect();',
      '    let mut out = std::io::stdout();',
      '    out.write_all(&dec(t[' + (2 * next) + '])).unwrap();',
      '    out.write_all(q.as_bytes()).unwrap();',
      '    out.write_all(&dec(t[' + (2 * next + 1) + '])).unwrap();',
      '}',
      ''
    ].join('\n')
  };
}

function typescriptTemplate(next) {
  return {
    pre: 'const Q: string = "',
    post: [
      '";',
      'const t: string[] = Q.split("|");',
      'const dec = (h: string) => Buffer.from(h, "hex");',
      'process.stdout.write(Buffer.concat([dec(t[' + (2 * next) + ']), Buffer.from(Q, "ascii"), dec(t[' + (2 * next + 1) + '])]));',
      ''
    ].join('\n')
  };
}

function zigTemplate(next) {
  return {
    pre: [
      'const std = @import("std");',
      '',
      'fn hv(c: u8) u8 {',
      '    return if (c <= \'9\') c - \'0\' else c - \'a\' + 10;',
      '}',
      'fn wr(bytes: []const u8) void {',
      '    var off: usize = 0;',
      '    while (off < bytes.len) {',
      '        const n = std.posix.write(1, bytes[off..]) catch return;',
      '        if (n == 0) return;',
      '        off += n;',
      '    }',
      '}',
      'fn writeHex(h: []const u8) void {',
      '    var i: usize = 0;',
      '    while (i + 1 < h.len) : (i += 2) {',
      '        var b = [_]u8{hv(h[i]) * 16 + hv(h[i + 1])};',
      '        wr(b[0..]);',
      '    }',
      '}',
      'fn seg(q: []const u8, idx: usize) []const u8 {',
      '    var k: usize = 0;',
      '    var start: usize = 0;',
      '    for (q, 0..) |ch, i| {',
      '        if (ch == \'|\' or i + 1 == q.len) {',
      '            const end = if (ch == \'|\') i else i + 1;',
      '            if (k == idx) return q[start..end];',
      '            k += 1;',
      '            start = i + 1;',
      '        }',
      '    }',
      '    return "";',
      '}',
      'pub fn main() void {',
      '    const q = "'
    ].join('\n'),
    post: [
      '";',
      '    writeHex(seg(q, ' + (2 * next) + '));',
      '    wr(q);',
      '    writeHex(seg(q, ' + (2 * next + 1) + '));',
      '}',
      ''
    ].join('\n')
  };
}

export const RING = [
  { key: 'c', name: 'C', year: '1972', file: 'ring01_c.c', runtime: 'clang', template: cTemplate },
  { key: 'awk', name: 'AWK', year: '1977', file: 'ring02_awk.awk', runtime: 'awk', template: awkTemplate },
  { key: 'cpp', name: 'C++', year: '1985', file: 'ring03_cpp.cpp', runtime: 'clang++', template: cppTemplate },
  { key: 'perl', name: 'Perl 5', year: '1987', file: 'ring04_perl.pl', runtime: 'perl', template: perlTemplate },
  { key: 'bash', name: 'Bash', year: '1989', file: 'ring05_bash.sh', runtime: 'bash', template: bashTemplate },
  { key: 'python', name: 'Python 3', year: '1991', file: 'ring06_python.py', runtime: 'python3', template: pythonTemplate },
  { key: 'javascript', name: 'JavaScript', year: '1995', file: 'ring07_javascript.js', runtime: 'node', template: javascriptTemplate },
  { key: 'ruby', name: 'Ruby', year: '1995', file: 'ring08_ruby.rb', runtime: 'ruby', template: rubyTemplate },
  { key: 'go', name: 'Go', year: '2009', file: 'ring09_go.go', runtime: 'go', template: goTemplate },
  { key: 'rust', name: 'Rust', year: '2010', file: 'ring10_rust.rs', runtime: 'rustc', template: rustTemplate },
  { key: 'typescript', name: 'TypeScript', year: '2012', file: 'ring11_typescript.ts', runtime: 'node (TS)', template: typescriptTemplate },
  { key: 'zig', name: 'Zig', year: '2016', file: 'ring12_zig.zig', runtime: 'zig', template: zigTemplate }
];

export function byKey(key) {
  const found = RING.find(function (l) { return l.key === key; });
  if (!found) throw new Error('unknown language: ' + key);
  return found;
}

// order: array of RING entries (or keys). Defaults to the full chronological ring.
export function buildRingSources(order) {
  const ring = (order || RING).map(function (l) { return typeof l === 'string' ? byKey(l) : l; });
  const n = ring.length;
  const tpl = ring.map(function (lang, k) { return lang.template((k + 1) % n); });
  const parts = [];
  for (const t of tpl) { parts.push(hexEncode(t.pre)); parts.push(hexEncode(t.post)); }
  const Q = parts.join('|');
  const steps = ring.map(function (lang, k) {
    const source = checkSource(tpl[k].pre + Q + tpl[k].post, lang.file);
    return { key: lang.key, name: lang.name, year: lang.year, runtime: lang.runtime, file: lang.file, source: source };
  });
  return { table: Q, steps: steps };
}

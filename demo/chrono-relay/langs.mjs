// Closed ring of languages in first-release-year order, with an insertion rule:
//
//   1 language  : the single program prints itself  (a quine / self-print)
//   insert X    : replace one edge  prev -> next  by  prev -> X -> next,
//                 add X's (pre, post) template pair to the shared table Q and
//                 re-emit every program. The ring closes again.
//
// Every program carries the same table Q: the hex-encoded code fragments
// (pre, post) of all ring members, separated by '|'. A program in language k
// decodes the fragments of the NEXT language and prints:
//     pre[next] + Q + post[next]
// which is byte-for-byte the source of the next program.
//
// Every generated source is pure ASCII with LF line endings and ends with LF.

const DOLLAR = String.fromCharCode(36);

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
      '#include <io.h>',
      '#include <fcntl.h>',
      'static const char *q = "'
    ].join('\n'),
    post: [
      '";',
      'static int hv(char c) { return c <= \'9\' ? c - \'0\' : c - \'a\' + 10; }',
      'static void put(const char *h, size_t n) {',
      '    size_t i;',
      '    for (i = 0; i < n; i += 2) {',
      '        char b = (char)(hv(h[i]) * 16 + hv(h[i + 1]));',
      '        fwrite(&b, 1, 1, stdout);',
      '    }',
      '}',
      'static void seg(int idx) {',
      '    size_t i, start = 0, n = strlen(q);',
      '    int k = 0;',
      '    for (i = 0; i <= n; i++) {',
      '        if (i == n || q[i] == \'|\') {',
      '            if (k == idx) { put(q + start, i - start); return; }',
      '            k++;',
      '            start = i + 1;',
      '        }',
      '    }',
      '}',
      'int main(void) {',
      '    _setmode(_fileno(stdout), _O_BINARY);',
      '    seg(' + (2 * next) + ');',
      '    fputs(q, stdout);',
      '    seg(' + (2 * next + 1) + ');',
      '    return 0;',
      '}',
      ''
    ].join('\n')
  };
}

function bashTemplate(next) {
  const lines = [
    'q=\'',
    '\'',
    'parts=(' + DOLLAR + '{q//|/ })',
    'dec() {',
    '  local h=' + DOLLAR + '1 out= i',
    '  for ((i=0; i<' + DOLLAR + '{#h}; i+=2)); do out+="\\x' + DOLLAR + '{h:i:2}"; done',
    '  printf \'%b\' "' + DOLLAR + 'out"',
    '}',
    'dec "' + DOLLAR + '{parts[' + (2 * next) + ']}"',
    'printf \'%s\' "' + DOLLAR + 'q"',
    'dec "' + DOLLAR + '{parts[' + (2 * next + 1) + ']}"',
    ''
  ];
  const pre = lines[0];
  const post = lines.slice(1).join('\n');
  return { pre: pre, post: post };
}

function javaTemplate(next) {
  return {
    pre: [
      'public class Ring03Java {',
      '    static int hv(char c) { return c <= \'9\' ? c - \'0\' : c - \'a\' + 10; }',
      '    static byte[] dec(String h) {',
      '        byte[] b = new byte[h.length() / 2];',
      '        for (int i = 0; i < b.length; i++) b[i] = (byte) (hv(h.charAt(2 * i)) * 16 + hv(h.charAt(2 * i + 1)));',
      '        return b;',
      '    }',
      '    public static void main(String[] args) throws Exception {',
      '        String q = "'
    ].join('\n'),
    post: [
      '";',
      '        String[] t = q.split("\\\\|");',
      '        System.out.write(dec(t[' + (2 * next) + ']));',
      '        System.out.write(q.getBytes("US-ASCII"));',
      '        System.out.write(dec(t[' + (2 * next + 1) + ']));',
      '        System.out.flush();',
      '    }',
      '}',
      ''
    ].join('\n')
  };
}

function jsTemplate(next) {
  return {
    pre: 'const Q = "',
    post: [
      '";',
      'const hex = (h) => Buffer.from(h, "hex").toString("latin1");',
      'const t = Q.split("|");',
      'process.stdout.write(hex(t[' + (2 * next) + ']) + Q + hex(t[' + (2 * next + 1) + ']));',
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
      '"',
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

export const RING = [
  { key: 'c', name: 'C', year: '1972', file: 'ring01_c.c', template: cTemplate },
  { key: 'bash', name: 'Bash', year: '1989', file: 'ring02_bash.sh', template: bashTemplate },
  { key: 'java', name: 'Java', year: '1995', file: 'Ring03Java.java', template: javaTemplate },
  { key: 'javascript', name: 'JavaScript', year: '1995', file: 'ring04_javascript.mjs', template: jsTemplate },
  { key: 'go', name: 'Go', year: '2009', file: 'ring05_go.go', template: goTemplate }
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
    return { key: lang.key, name: lang.name, year: lang.year, file: lang.file, source: source };
  });
  return { table: Q, steps: steps };
}

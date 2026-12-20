// Media Relay — Q-free ring of 8 hops, where two carriers are not text.
//
// One JavaScript generator rebuilds its own source with f.toString(). Every
// other step is a literal wrapper or a medium wrapper that prints the next
// program's full source:
//   JavaScript -> PostScript -> Ruby -> PHP/Piet PNG -> Python 3 ->
//   XSLT -> Perl 5 -> Vala/MIDI/Velato -> JavaScript
//
// The two medium hops follow the original code-gen.rb templates:
//   phpPietW : PHP writes a 128-row PNG whose columns encode the next source,
//              npiet executes the image and prints that source.
//   valaW    : Vala writes a MIDI file whose note events encode the next
//              source, Vlt.exe compiles it and the compiled program prints it.
//
// This file only builds the generator source and the expected step sources;
// run.mjs executes and verifies the ring, probe.mjs runs the two medium hops
// on their own (P1 / P2).

const f = (dump) => {
  const F = 'f=' + f.toString() + ';f()\n';
  const tag = (s, base) => {
    let t = base;
    const lines = s.split('\n');
    while (lines.indexOf(t) >= 0) t += '_';
    return t;
  };
  const ascii = (s, what) => {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c !== 10 && (c < 0x20 || c > 0x7e)) throw new Error(what + ': byte 0x' + c.toString(16) + ' at ' + i);
    }
    if (s.slice(-1) !== '\n') throw new Error(what + ': must end with LF');
  };
  const psW = (s) => {
    if (/[^\x20-\x7e\n]/.test(s)) throw new Error('postscript: non-ASCII payload');
    return '(' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ')print quit\n';
  };
  const rubyW = (s) => {
    const t = tag(s, 'MEDIA_EOF');
    return "$stdout.binmode\n$stdout.write(<<'" + t + "')\n" + s + t + '\n';
  };
  const phpStr = (s) => {
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\') o += '\\\\';
      else if (c === '"') o += '\\"';
      else if (c === '$') o += '\\$';
      else if (c === '\n') o += '\\n';
      else o += c;
    }
    return o;
  };
  const phpPietW = (s) => {
    if (/[^\x20-\x7e\n]/.test(s)) throw new Error('piet: bytes must be LF or 0x20..0x7e');
    return '<?php $z=3+$w=strlen($s=("' + phpStr(s) + '"))*3;'
      + 'echo"\\x89PNG\\r\\n\\32\\n";'
      + '$m="";'
      + '$t="\\xc0\\0\\xff";'
      + 'for($i=-1;++$i<$z<<7;$m.=$c--?($w-$c||$i>$z)&&$i/$z<($c<$w?ord($s[$c/3|0]):$c--%3+2)?$t[2].$t[$c%3%2].$t[$c%3]:"\\0\\0\\0":"\\0")$c=$i%$z;'
      + 'foreach(["IHDR".pack("NNCV",$w+2,128,8,2),"IDAT".gzcompress($m),"IEND"]as$d)'
      + 'echo pack("NA*N",strlen($d)-4,$d,crc32($d));'
      + '\n';
  };
  const pythonW = (s) => {
    ascii(s, 'python');
    return 'import sys\nsys.stdout.write(' + JSON.stringify(s) + ')\n';
  };
  const xsltW = (s) => {
    const cdataEnd = ']]' + '>';
    if (s.indexOf(cdataEnd) >= 0) throw new Error('xslt: payload contains the CDATA terminator');
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)) throw new Error('xslt: XML 1.0 control character in payload');
    return "<?xml-stylesheet type='text/xsl'href=''?>"
      + "<stylesheet version='1.0' xmlns='http://www.w3.org/1999/XSL/Transform'>"
      + "<output method='text'/>"
      + "<x xmlns='z:'><![CDATA[" + s + ']]' + '></x></stylesheet>\n';
  };
  const perlW = (s) => {
    const t = tag(s, 'MEDIA_EOF');
    return "print <<'" + t + "';\n" + s + t + '\n';
  };
  const valaStr = (s) => {
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\') o += '\\\\';
      else if (c === '"') o += '\\"';
      else if (c === '\n') o += '\\n';
      else o += c;
    }
    return o;
  };
  const valaW = (s) => {
    if (/[^\x20-\x7e\n]/.test(s)) throw new Error('vala: payload must be ASCII with LF only');
    const n = s.length * 72 + 4;
    const q = Math.floor(n / 65536);
    const r = n % 65536;
    return 'void p(int[]c){foreach(int v in c)stdout.printf("%c%c",v>>8,v);}'
      + 'void main(){int[]a;'
      + 'p({19796,26724,0,6,0,1,480,19796,29291,' + q + ',' + r + '});'
      + 'foreach(int c in("' + valaStr(s) + '").data)'
      + 'foreach(int v in a={0,9,7,4,5,c/100*7/6+1,c%100/10*7/6+1,c%10*7/6+1,7})'
      + 'p({144,v=15450+v*256,384,v});'
      + 'p({255,12032});}'
      + '\n';
  };
  const p08 = valaW(F);
  const p07 = perlW(p08);
  const p06 = xsltW(p07);
  const p05 = pythonW(p06);
  const p04 = phpPietW(p05);
  const p03 = rubyW(p04);
  const p02 = psW(p03);
  if (dump) {
    return {
      '01_gen.js': F,
      '02_qr.ps': p02,
      '03_wrap.rb': p03,
      '04_qr.php': p04,
      '05_wrap.py': p05,
      '06_qr.xslt': p06,
      '07_wrap.pl': p07,
      '08_qr.vala': p08
    };
  }
  process.stdout.write(p02);
};

export const MEDIA_RELAY_ORDER = [
  'javascript',
  'postscript',
  'ruby',
  'php_piet',
  'python',
  'xslt',
  'perl',
  'vala_velato'
];

export const STEP_FILES = {
  javascript: '01_gen.js',
  postscript: '02_qr.ps',
  ruby: '03_wrap.rb',
  php_piet: '04_qr.php',
  python: '05_wrap.py',
  xslt: '06_qr.xslt',
  perl: '07_wrap.pl',
  vala_velato: '08_qr.vala'
};

export function buildMediaRelayGenerator() {
  const source = 'f=' + f.toString() + ';f()\n';
  const bad = source.match(/[^\x20-\x7E\n]/);
  if (bad) throw new Error('non-ASCII byte in generator source: ' + JSON.stringify(bad[0]));
  if (!source.endsWith('\n')) throw new Error('generator source must end with LF');
  if (source.indexOf(']]' + '>') >= 0) throw new Error('generator source must not contain the CDATA terminator');
  const steps = f(true);
  if (steps['01_gen.js'] !== source) throw new Error('generator source mismatch');
  return { source: source, steps: steps };
}

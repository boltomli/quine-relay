// Media Relay — Q-free ring of 8 hops, where two carriers are not text.
//
// One JavaScript generator rebuilds its own source with f.toString(). Every
// other step is a literal wrapper or a medium wrapper that prints the next
// program's full source. The PostScript step also typesets the printed payload
// on a light landscape page, so gs -sDEVICE=pdfwrite turns it into a real
// single-page PDF while gs -dNODISPLAY -q still prints the payload byte-exact:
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
    const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const nf = ('' + s.length).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const CPL = 196;
    let lines = 0;
    for (const ln of s.split('\n')) lines += Math.max(1, Math.ceil(ln.length / CPL));
    const LH = Math.min(7.6, (400 - 62) / Math.max(1, lines - 1));
    return `%!PS-Adobe-3.0
(${esc(s)})dup print/s exch def
{<< /PageSize [792 612]>>setpagedevice}stopped pop
/cc{/t exch def/y exch def/x exch def x t stringwidth pop 2 div sub y moveto t show}bind def
/rc{/t exch def/y exch def/x exch def x t stringwidth pop sub y moveto t show}bind def
/fl{col 0 gt{X Y moveto buf 0 col getinterval show/Y Y LH sub def/col 0 def}if}bind def
/dt{/s exch def/X 36 def/Y 400 def/LH ${LH.toFixed(3)} def/C ${CPL} def
/Courier findfont 6 scalefont setfont 0.05 0.06 0.07 setrgbcolor
/buf C string def/col 0 def
s{/c exch def c 10 eq{fl}{col C ge{fl}if buf col c put/col col 1 add def}ifelse}forall fl}bind def
0.985 0.978 0.958 setrgbcolor 0 0 792 612 rectfill
0.96 0.64 0.13 setrgbcolor 0 604 792 8 rectfill
/Helvetica-Bold findfont 8.5 scalefont setfont 0.36 0.39 0.41 setrgbcolor
36 584 moveto(QUINE RELAY / REMIX 02 / MEDIA RELAY)show
/Helvetica-Bold findfont 34 scalefont setfont 0.07 0.09 0.11 setrgbcolor
36 542 moveto(02_qr.ps)show
/Helvetica-Bold findfont 10.5 scalefont setfont 0.80 0.46 0.02 setrgbcolor
36 520 moveto(HOP 02 / 08 \\267 DOCUMENT HOP \\267 PostScript)show
/Helvetica findfont 8.6 scalefont setfont 0.20 0.24 0.27 setrgbcolor
36 501 moveto(02_qr.ps -> 03_wrap.rb \\267 ${nf} bytes printed byte-exact)show
/Helvetica findfont 7.6 scalefont setfont 0.40 0.43 0.45 setrgbcolor
36 486 moveto(stdout: gs -dNODISPLAY -q 02_qr.ps     page: gs -sDEVICE=pdfwrite 02_qr.ps -o 02_qr.pdf)show
0.80 0.24 0.18 setrgbcolor 1.6 setlinewidth newpath 622 524 126 58 rectstroke
/Helvetica-Bold findfont 11 scalefont setfont 0.80 0.24 0.18 setrgbcolor
685 558(PRINTED BY gs)cc
/Helvetica-Bold findfont 7 scalefont setfont
685 543(BYTE-EXACT)cc
/Helvetica findfont 6.5 scalefont setfont 0.50 0.53 0.55 setrgbcolor
685 532(pdfwrite / landscape 792 x 612)cc
/cx 535 def/cy 508 def/r 50 def/nr 12.5 def
0.76 0.73 0.67 setrgbcolor 1.2 setlinewidth
0 1 7{/k exch def k 45 mul 90 sub /a exch def
newpath cx r a cos mul add cy r a sin mul add moveto
cx r a 45 sub cos mul add cy r a 45 sub sin mul add lineto stroke}for
/K[[.08 .55 .34][.90 .56 .08][.08 .55 .34][.84 .48 .04][.08 .55 .34][.08 .42 .72][.08 .55 .34][.46 .28 .78]]def
/N[(JS gen)(PostScript)(Ruby)(Piet PNG)(Python 3)(XSLT)(Perl 5)(MIDI/Velato)]def
/P[(01)(02)(03)(04)(05)(06)(07)(08)]def
0 1 7{/k exch def k 45 mul 90 sub /a exch def
cx r a cos mul add /x exch def cy r a sin mul add /y exch def
0.997 0.992 0.975 setrgbcolor newpath x y nr 0 360 arc fill
k 1 eq{0.96 0.64 0.13 setrgbcolor newpath x y nr 0 360 arc fill}if
K k get aload pop setrgbcolor 1.4 setlinewidth newpath x y nr 0 360 arc stroke
/Helvetica-Bold findfont 6.8 scalefont setfont k 1 eq{1 1 1}{0.08 0.10 0.12}ifelse setrgbcolor
x y 2.3 sub P k get cc
/Helvetica-Bold findfont 5.8 scalefont setfont k 1 eq{0.78 0.44 0.02}{0.22 0.26 0.29}ifelse setrgbcolor
cx r 26 add a cos mul add cy r 26 add a sin mul add N k get cc}for
0.80 0.46 0.02 setrgbcolor /Helvetica-Bold findfont 19 scalefont setfont cx cy 5 add(02)cc
/Helvetica findfont 5.6 scalefont setfont 0.32 0.36 0.39 setrgbcolor
cx cy 3 sub(document hop)cc
/Helvetica-Bold findfont 6.6 scalefont setfont 0.08 0.55 0.34 setrgbcolor
cx cy 14 sub(${nf} B)cc
0.82 0.79 0.73 setrgbcolor 0.8 setlinewidth newpath 36 426 moveto 756 426 lineto stroke
/Helvetica-Bold findfont 7.5 scalefont setfont 0.42 0.45 0.47 setrgbcolor
36 414 moveto(PRINTED PAYLOAD / 03_wrap.rb / ${nf} B / ${CPL} chars per line)show
/Helvetica findfont 7.2 scalefont setfont 0.42 0.45 0.47 setrgbcolor
756 414(${lines} lines \\267 full stdout)rc
s dt
0.82 0.79 0.73 setrgbcolor 0.8 setlinewidth newpath 36 44 moveto 756 44 lineto stroke
/Helvetica findfont 7.2 scalefont setfont 0.42 0.45 0.47 setrgbcolor
36 28 moveto(02_qr.ps \\267 PostScript document hop \\267 stdout ${nf} B)show
756 28(page 1 / 1 \\267 printed by gs)rc
showpage
quit
`;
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

// Q-free ring experiment: no shared table. One JavaScript program (the
// generator) reconstructs its own source with f.toString(), then wraps it with
// the literal-wrapper templates of every other language until it holds the
// source of its next program. All other programs are plain literal wrappers.
// Ring: JS -> next(JS) -> ... -> prev(JS) -> JS closes byte-for-byte.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const stepsRoot = path.join(here, 'steps');
const runRoot = path.join(here, 'run');

function toPosix(p) { return p.replace(/\\/g, '/'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

const LANG = {
  c: { file: 'ring01_c.c', year: '1972', name: 'C' },
  bash: { file: 'ring02_bash.sh', year: '1989', name: 'Bash' },
  java: { file: 'Ring03Java.java', year: '1995', name: 'Java' },
  javascript: { file: 'ring04_javascript.cjs', year: '1995', name: 'JavaScript' },
  go: { file: 'ring05_go.go', year: '2009', name: 'Go' }
};

const WRAP = { c: 'cW', bash: 'bashW', java: 'javaW', go: 'goW' };

const GENERATOR_HEAD = [
  'f=()=>{',
  "const F='f='+f.toString()+';f()\\n';",
  'const BT=String.fromCharCode(96);',
  "const escCS=(s)=>{let o='';for(const ch of s){if(ch==='\\\\')o+='\\\\\\\\';else if(ch==='\"')o+='\\\\\"';else if(ch==='\\n')o+='\\\\n';else o+=ch;}return o;};",
  "const cW=(s)=>{let parts=[];for(let i=0;i<s.length;i+=800)parts.push('\"'+escCS(s.slice(i,i+800)).replace(/\\?/g,'\\\\?')+'\"');return '#include <stdio.h>\\n#include <io.h>\\n#include <fcntl.h>\\nint main(void) {\\n    _setmode(_fileno(stdout), _O_BINARY);\\n    fputs(\\n        '+parts.join('\\n        ')+',\\n        stdout);\\n    return 0;\\n}\\n';};",
  "const bashW=(s)=>{let tag='CHRONO_EOF';while(s.startsWith(tag+'\\n')||s.includes('\\n'+tag+'\\n'))tag+='_';return \"cat <<'\"+tag+\"'\\n\"+s+tag+'\\n';};",
  "const javaW=(s)=>'public class Ring03Java {\\n    public static void main(String[] args) {\\n        System.out.print(\"'+escCS(s)+'\");\\n    }\\n}\\n';",
  "const goW=(s)=>{let expr;if(!s.includes(BT))expr=BT+s+BT;else expr=s.split(BT).map((x)=>BT+x+BT).join(' + \"'+BT+'\" + ');return 'package main\\n\\nimport \"os\"\\n\\nfunc main() {\\n    os.Stdout.WriteString('+expr+')\\n}\\n';};"
];
const GENERATOR_TAIL = ['};f()', ''];

// order: array of language keys for the ring. JS is the generator.
function buildGenerator(order) {
  const i = order.indexOf('javascript');
  if (i < 0) throw new Error('ring must contain javascript as generator');
  const after = [];
  for (let k = 1; k < order.length; k++) after.push(order[(i + k) % order.length]);
  let expr = 'F';
  for (let k = after.length - 1; k >= 0; k--) {
    if (!WRAP[after[k]]) throw new Error('unknown wrapper for ' + after[k]);
    expr = WRAP[after[k]] + '(' + expr + ')';
  }
  const lines = GENERATOR_HEAD.concat(['process.stdout.write(' + expr + ');']).concat(GENERATOR_TAIL);
  const source = lines.join('\n');
  // self-source invariant: source must be exactly 'f=' + (arrow text) + ';f()\n'
  if (!source.startsWith('f=()=>{') || !source.endsWith('};f()\n')) throw new Error('bad generator shape');
  return { source: source, expr: expr, after: after };
}

const TOOLS = {
  c: function (file, binDir, name) {
    const exe = path.join(binDir, name + '.exe');
    return { compile: { cmd: 'zig', args: ['cc', '-std=c11', '-O0', '-o', exe, file] }, run: { cmd: exe, args: [] } };
  },
  bash: function (file) { return { compile: null, run: { cmd: 'bash', args: [toPosix(file)] } }; },
  java: function (file) { return { compile: null, run: { cmd: 'java', args: [file] } }; },
  javascript: function (file) { return { compile: null, run: { cmd: 'node', args: [file] } }; },
  go: function (file, binDir, name) {
    const exe = path.join(binDir, name + '.exe');
    return { compile: { cmd: 'go', args: ['build', '-o', exe, file] }, run: { cmd: exe, args: [] } };
  }
};

function exec(langKey, inputFile, binDir, tag) {
  const tool = TOOLS[langKey](inputFile, binDir, tag);
  let program = inputFile;
  let compileMs = 0;
  if (tool.compile) {
    const t0 = performance.now();
    const r = spawnSync(tool.compile.cmd, tool.compile.args, { cwd: binDir, encoding: 'utf8', timeout: 600000 });
    compileMs = performance.now() - t0;
    if (r.error || r.status !== 0) {
      console.error('compile failed: ' + tag);
      console.error(r.error ? String(r.error) : String(r.stderr || '').slice(0, 4000));
      process.exit(1);
    }
    if (tool.compile.args.indexOf('-o') >= 0) program = tool.compile.args[tool.compile.args.indexOf('-o') + 1];
  }
  const t1 = performance.now();
  const res = spawnSync(tool.run.cmd, tool.run.args, { cwd: binDir, encoding: null, maxBuffer: 64 * 1024 * 1024, timeout: 300000 });
  const runMs = performance.now() - t1;
  if (res.error || res.status !== 0) {
    console.error('run failed: ' + tag);
    console.error(res.error ? String(res.error) : Buffer.concat([res.stderr || Buffer.alloc(0), res.stdout || Buffer.alloc(0)]).toString('utf8').slice(0, 4000));
    process.exit(1);
  }
  return { out: res.stdout, compileMs: Math.round(compileMs), runMs: Math.round(runMs) };
}

const STAGES = [
  { id: 'q1', title: '1 种：JS 自打印（f.toString 自源）', order: ['javascript'] },
  { id: 'q2', title: '2 种：插入 C', order: ['c', 'javascript'] },
  { id: 'q3', title: '3 种：插入 Bash', order: ['c', 'bash', 'javascript'] },
  { id: 'q4', title: '4 种：插入 Java', order: ['c', 'bash', 'java', 'javascript'] },
  { id: 'q5', title: '5 种：插入 Go（按年份的完整环）', order: ['c', 'bash', 'java', 'javascript', 'go'] },
  { id: 'q6', title: '对照：把 Go 插到 C 与 Bash 之间', order: ['c', 'go', 'bash', 'java', 'javascript'] }
];

function runStage(stage) {
  const stepsDir = path.join(stepsRoot, stage.id);
  const runDir = path.join(runRoot, stage.id);
  const binDir = path.join(runDir, 'bin');
  fs.mkdirSync(binDir, { recursive: true });
  const gen = buildGenerator(stage.order);
  const genPath = path.join(stepsDir, LANG.javascript.file);
  fs.mkdirSync(stepsDir, { recursive: true });
  fs.writeFileSync(genPath, gen.source, 'utf8');

  // execution sequence: start at JS, then order following next() around the ring
  const i = stage.order.indexOf('javascript');
  const seq = [];
  for (let k = 0; k < stage.order.length; k++) seq.push(stage.order[(i + k) % stage.order.length]);

  const hops = [];
  let curFile = genPath;
  let failed = false;
  for (let k = 0; k < seq.length; k++) {
    const langKey = seq[k];
    const isLast = k === seq.length - 1;
    const targetKey = isLast ? 'javascript' : seq[k + 1];
    const res = exec(langKey, curFile, binDir, stage.id + '_' + langKey);
    const expected = isLast ? Buffer.from(gen.source, 'utf8') : null;
    const capturedPath = path.join(runDir, (isLast ? 'closing_' : '') + LANG[targetKey].file);
    fs.writeFileSync(capturedPath, res.out);
    let match = true;
    if (isLast) match = res.out.length === expected.length && res.out.equals(expected);
    hops.push({
      hop: k + 1,
      lang: LANG[langKey].name,
      year: LANG[langKey].year,
      input: path.relative(here, curFile).replace(/\\/g, '/'),
      prints: (isLast ? '(closes ring) ' : '') + LANG[targetKey].file,
      bytes: res.out.length,
      sha256: sha256(res.out).slice(0, 12),
      match: match
    });
    if (!match) { failed = true; break; }
    curFile = capturedPath;
  }
  return { id: stage.id, title: stage.title, order: stage.order.map(function (k) { return LANG[k].name; }), expr: gen.expr, hops: hops, ok: !failed && hops.length === seq.length };
}

const results = STAGES.map(runStage);

console.log('');
console.log('Q-free ring: one JavaScript generator (f.toString self-source) + literal wrappers');
console.log(process.platform + ' / node ' + process.version);
console.log('');
for (const r of results) {
  console.log(r.id + '  ' + r.title);
  console.log('    ring: ' + r.order.join(' -> '));
  console.log('    generator composition: ' + r.expr);
  for (const h of r.hops) {
    console.log('    ' + h.lang.padEnd(11) + String(h.bytes).padStart(6) + ' B  sha ' + h.sha256 + '  -> ' + h.prints + '  ' + (h.match ? 'OK' : 'DIFF'));
  }
  console.log('');
}

const ok = results.every(function (r) { return r.ok; });
fs.writeFileSync(path.join(runRoot, 'report.json'), JSON.stringify({ platform: process.platform, node: process.version, ok: ok, stages: results }, null, 2) + '\n', 'utf8');
if (ok) {
  console.log('OK: Q-free ring closes at every stage; each stage ends by reproducing the generator source byte-for-byte.');
  console.log('report: ' + path.join('demo', 'qfree-ring', 'run', 'report.json'));
} else {
  console.log('FAILED.');
  process.exitCode = 1;
}

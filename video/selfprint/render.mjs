// render.mjs — deterministic frame capture: headless Edge (CDP over WebSocket) -> ffmpeg (H.264 MP4, optional AAC audio via --music)
// Usage:
//   node render.mjs --music out/selfprint-bgm.wav     # full 96s 1080p30 MP4 with AAC soundtrack -> out/selfprint-16x9.mp4
//   node render.mjs                                   # full 96s 1080p30 MP4 (silent) -> out/selfprint-16x9.mp4
//   node render.mjs --stills 2,10,18,25,36            # PNG stills -> out/check/
//   node render.mjs --out out/x.mp4 --crf 15 --preset slow --fmt jpeg --q 0.94 --start 0 --end 900
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const onceEv = (em, ev) => new Promise((res) => em.once(ev, res));

function parseArgs(argv){
  const a = {
    out: path.join(here, 'out', 'selfprint-16x9.mp4'),
    music: null,
    stills: null, start: null, end: null, crf: 15, preset: 'slow', fmt: 'jpeg', q: 0.94,
    edge: process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  };
  for(let i=0;i<argv.length;i++){
    const k = argv[i];
    if(k === '--out') a.out = path.resolve(argv[++i]);
    else if(k === '--music') a.music = path.resolve(argv[++i]);
    else if(k === '--stills') a.stills = argv[++i];
    else if(k === '--start') a.start = +argv[++i];
    else if(k === '--end') a.end = +argv[++i];
    else if(k === '--crf') a.crf = +argv[++i];
    else if(k === '--preset') a.preset = argv[++i];
    else if(k === '--fmt') a.fmt = argv[++i];
    else if(k === '--q') a.q = +argv[++i];
    else if(k === '--edge') a.edge = argv[++i];
    else throw new Error('unknown arg ' + k);
  }
  return a;
}

class CDP {
  constructor(url){
    this.ws = new WebSocket(url);
    this.id = 0; this.pending = new Map(); this.events = new Map();
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if(m.id && this.pending.has(m.id)){
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if(m.error) p.rej(new Error(m.error.message)); else p.res(m.result);
      } else if(m.method){
        const hs = this.events.get(m.method);
        if(hs) Array.from(hs).forEach((f) => f(m.params));
      }
    });
  }
  open(){
    return new Promise((res, rej) => {
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', () => rej(new Error('CDP websocket error')));
    });
  }
  send(method, params){
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  once(method){
    return new Promise((res) => {
      if(!this.events.has(method)) this.events.set(method, new Set());
      const h = (p) => { this.events.get(method).delete(h); res(p); };
      this.events.get(method).add(h);
    });
  }
}

async function launch(args){
  if(!fs.existsSync(args.edge)) throw new Error('Edge not found: ' + args.edge + ' (set EDGE_PATH or --edge)');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-edge-'));
  const edgeArgs = [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--force-device-scale-factor=1',
    '--window-size=1920,1080', '--allow-file-access-from-files', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, 'about:blank'
  ];
  const child = spawn(args.edge, edgeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  child.stderr.on('data', (d) => { errBuf += d.toString(); if(errBuf.length > 4000) errBuf = errBuf.slice(-4000); });
  let port = null;
  const t0 = Date.now();
  while(Date.now() - t0 < 25000){
    const f = path.join(profile, 'DevToolsActivePort');
    if(fs.existsSync(f)){
      const lines = fs.readFileSync(f, 'utf8').trim().split(/\r?\n/);
      if(lines[0] && +lines[0] > 0){ port = +lines[0]; break; }
    }
    if(child.exitCode !== null) throw new Error('Edge exited early (' + child.exitCode + '): ' + errBuf);
    await sleep(100);
  }
  if(!port) throw new Error('Edge did not report a DevTools port. stderr: ' + errBuf);
  let page = null;
  for(let i=0;i<60 && !page;i++){
    try{
      const r = await fetch('http://127.0.0.1:' + port + '/json/list');
      const list = await r.json();
      page = list.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
    }catch(e){}
    if(!page) await sleep(100);
  }
  if(!page) throw new Error('No page target on CDP port ' + port);
  return { child, port, page, profile };
}

async function main(){
  const args = parseArgs(process.argv.slice(2));
  const edge = await launch(args);
  const cdp = new CDP(edge.page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  const pageErrors = [];
  cdp.events.set('Runtime.exceptionThrown', new Set([function(p){ pageErrors.push(p.exceptionDetails); }]));
  cdp.events.set('Runtime.consoleAPICalled', new Set([function(p){ if(p.type==='error' || p.type==='warning') console.log('[page ' + p.type + ']', p.args.map(function(a){ return a.value || a.description; }).join(' ')); }]));
  const url = pathToFileURL(path.join(here, 'index.html')).href + '?export=1';
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url });
  await Promise.race([loaded, sleep(15000)]);

  const evalExpr = async (expr) => {
    const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if(r.exceptionDetails) throw new Error('page evaluate failed: ' + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails));
    return r.result.value;
  };
  let info = null;
  const tw = Date.now();
  while(Date.now() - tw < 30000){
    info = await evalExpr('window.__ready === true ? [window.__frames, window.__fps, window.__holes || 0] : null');
    if(info) break;
    await sleep(100);
  }
  if(!info) throw new Error('page never became ready');
  const totalFrames = info[0], fps = info[1];
  console.log('page ready: frames=' + totalFrames + ' fps=' + fps + ' dur=' + (totalFrames / fps).toFixed(1) + 's');

  const grab = async (frame, fmt, q) => {
    const expr = fmt === 'png'
      ? 'window.__grab(' + frame + ',"image/png")'
      : 'window.__grab(' + frame + ',"image/jpeg",' + q + ')';
    const dataUrl = await evalExpr(expr);
    const i = dataUrl.indexOf(',');
    return Buffer.from(dataUrl.slice(i + 1), 'base64');
  };

  if(args.stills){
    const dir = path.join(here, 'out', 'check');
    fs.mkdirSync(dir, { recursive: true });
    const times = args.stills.split(',').map(Number);
    for(const tsec of times){
      const frame = Math.max(0, Math.min(totalFrames - 1, Math.round(tsec * fps)));
      const buf = await grab(frame, 'png');
      const name = 't_' + tsec.toFixed(2).padStart(6, '0') + '.png';
      fs.writeFileSync(path.join(dir, name), buf);
      console.log('still', name, 'frame', frame, (buf.length / 1024).toFixed(0) + 'KB');
    }
  } else {
    const start = args.start === null ? 0 : Math.max(0, args.start);
    const end = args.end === null ? totalFrames : Math.min(totalFrames, args.end);
    fs.mkdirSync(path.dirname(args.out), { recursive: true });
    const ffArgs = [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', args.fmt === 'png' ? 'png' : 'mjpeg', '-i', '-'
    ];
    if(args.music) ffArgs.push('-i', args.music);
    ffArgs.push('-map', '0:v:0');
    if(args.music) ffArgs.push('-map', '1:a:0');
    ffArgs.push(
      '-vf', 'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
      '-c:v', 'libx264', '-preset', args.preset, '-crf', String(args.crf), '-pix_fmt', 'yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-profile:v', 'high'
    );
    if(args.music) ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest');
    else ffArgs.push('-an');
    ffArgs.push('-movflags', '+faststart', args.out);
    const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); if(ffErr.length > 8000) ffErr = ffErr.slice(-8000); });
    const ffClosed = new Promise((res, rej) => {
      ff.on('close', (code) => { if(code === 0) res(); else rej(new Error('ffmpeg exited with ' + code + ': ' + ffErr)); });
      ff.on('error', (e) => rej(new Error('ffmpeg spawn failed: ' + e.message)));
    });
    ff.stdin.on('error', () => {});
    const inflight = new Map();
    let nextSend = start, nextWrite = start;
    const writeNext = async () => {
      const p = inflight.get(nextWrite); inflight.delete(nextWrite);
      const buf = await p; nextWrite++;
      if(!ff.stdin.write(buf)) await Promise.race([onceEv(ff.stdin, 'drain'), ffClosed]);
    };
    const startedAt = Date.now();
    for(; nextSend < end; nextSend++){
      inflight.set(nextSend, grab(nextSend, args.fmt, args.q));
      if(inflight.size >= 5) await writeNext();
      if((nextSend - start) % 60 === 59){
        const el = (Date.now() - startedAt) / 1000;
        const doneN = nextWrite - start, allN = end - start;
        const eta = doneN > 0 ? (el / doneN) * (allN - doneN) : 0;
        console.log('sent ' + (nextSend - start + 1) + '/' + allN + '  written ' + doneN + '  ' + (el).toFixed(1) + 's elapsed  ETA ' + eta.toFixed(0) + 's');
      }
    }
    while(nextWrite < end) await writeNext();
    ff.stdin.end();
    await ffClosed;
    const el = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log('DONE frames=' + (end - start) + ' in ' + el + 's -> ' + args.out);
  }

  if(pageErrors.length) console.log('PAGE ERRORS: ' + pageErrors.length + ' ' + JSON.stringify(pageErrors[0]));
  try { await cdp.send('Browser.close'); } catch(e){}
  await sleep(300);
  try { edge.child.kill(); } catch(e){}
  try { fs.rmSync(edge.profile, { recursive: true, force: true }); } catch(e){}
}

main().catch((e) => { console.error('RENDER FAILED:', e.message); process.exitCode = 1; });

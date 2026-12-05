#!/usr/bin/env node
// Renders the ad (tools/video/ad.html) frame by frame in headless Chrome, then encodes it with
// AVFoundation (tools/video/encode.swift). macOS only: it needs Google Chrome and Xcode's swiftc.
// No ffmpeg, no npm packages.
//
//   npm run video                                   docs/video/quintgate-ad.mp4 and docs/video/poster.png
//   node tools/video/build.mjs --stills 3,12.5,30   only those frames, as PNGs (for checking a scene)
//   node tools/video/build.mjs --poster-only        only docs/video/poster.png
//
// Options: --frames <dir> where the frames go (default: a temporary folder, removed afterwards unless --keep)
//          --out <dir>    where --stills writes (default: the frames folder)
//          --fps 30  --bitrate 2000000  --poster 35.9 (the second shown on the poster)  --keep
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i === -1 ? fallback : args[i + 1]; };
const has = name => args.includes(`--${name}`);
const FPS = Number(flag('fps', 30));
const BITRATE = Number(flag('bitrate', 2_000_000));
const POSTER_AT = Number(flag('poster', 35.9));
const stills = flag('stills', null);
const framesDir = path.resolve(flag('frames', fs.mkdtempSync(path.join(os.tmpdir(), 'quintgate-frames-'))));
const outDir = path.resolve(flag('out', framesDir));
const videoDir = path.join(ROOT, 'docs', 'video');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// A read-only static server for the repository, so fonts and images load like on the web.
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://local').pathname));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${server.address().port}/tools/video/ad.html?capture`;

// Headless Chrome over the DevTools protocol.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'quintgate-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} server.close(); fs.rmSync(profile, { recursive: true, force: true }); };
process.on('exit', cleanup);
let port = null;
for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
if (!port) throw new Error('Chrome did not start');
let target = null;
for (let i = 0; i < 50 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!target) await sleep(100); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) events.push(m); };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: pageUrl });
for (let i = 0; i < 200 && !events.some(e => e.method === 'Page.loadEventFired'); i++) await sleep(50);
const duration = await evaluate('window.adReady.then(() => window.DURATION)');
const fontsOk = await evaluate(`['600 100px "Bricolage Grotesque"', '500 40px "Hanken Grotesk"', '400 40px "JetBrains Mono"'].every(f => document.fonts.check(f))`);
if (!fontsOk) throw new Error('The brand fonts did not load');

const shoot = async (t, file, fast = true, call = 'seek') => {
  await evaluate(`window.${call}(${t})`);
  const { data } = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: fast, captureBeyondViewport: false });
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
};

if (has('poster-only')) {
  fs.mkdirSync(videoDir, { recursive: true });
  await shoot(POSTER_AT, path.join(videoDir, 'poster.png'), false, 'poster');
  console.log(`poster (${POSTER_AT} s) → docs/video/poster.png`);
  process.exit(0);
}

if (stills) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const t of stills.split(',').map(Number)) { const f = path.join(outDir, `still-${t.toFixed(2).padStart(5, '0')}.png`); await shoot(t, f, false); console.log(`still ${t}s → ${f}`); }
  process.exit(0);
}

// Every frame.
fs.mkdirSync(framesDir, { recursive: true });
const total = Math.round(duration * FPS);
const started = Date.now();
for (let i = 0; i < total; i++) {
  await shoot(i / FPS, path.join(framesDir, `frame-${String(i).padStart(5, '0')}.png`));
  if (i % 150 === 0 || i === total - 1) console.log(`frame ${i + 1}/${total} · ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
fs.mkdirSync(videoDir, { recursive: true });
await shoot(POSTER_AT, path.join(videoDir, 'poster.png'), false, 'poster');
console.log(`poster (${POSTER_AT} s) → docs/video/poster.png`);

// Encode with AVFoundation.
const encoder = path.join(os.tmpdir(), 'quintgate-encode');
const swiftSrc = path.join(ROOT, 'tools', 'video', 'encode.swift');
if (!fs.existsSync(encoder) || fs.statSync(encoder).mtimeMs < fs.statSync(swiftSrc).mtimeMs) {
  const r = spawnSync('swiftc', ['-O', '-swift-version', '5', swiftSrc, '-o', encoder], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('swiftc failed');
}
const mp4 = path.join(videoDir, 'quintgate-ad.mp4');
let r = spawnSync(encoder, [framesDir, mp4, String(FPS), String(BITRATE)], { stdio: 'inherit' });
if (r.status !== 0) throw new Error('encoding failed');
r = spawnSync(encoder, ['--probe', mp4, outDir, '2', String((duration / 2).toFixed(2)), String((duration - 0.5).toFixed(2))], { stdio: 'inherit' });
console.log(`${path.relative(ROOT, mp4)} · ${(fs.statSync(mp4).size / 1e6).toFixed(2)} MB`);
if (!has('keep') && !args.includes('--frames')) fs.rmSync(framesDir, { recursive: true, force: true });
process.exit(0);

#!/usr/bin/env node
// The feature-story video: a real feature (the speed-test page) told from request to sign-off,
// with an English voice-over, a synthesized music bed and burned-in captions.
// macOS only: Google Chrome, Xcode's swift/swiftc and the system voices. No ffmpeg, no npm packages.
//
//   npm run video:story                       → docs/video/quintgate-feature-story.mp4 (+ -poster.png)
//   node tools/video/feature-story/build.mjs --stills 4,20,41   only those frames, as PNGs
//
// Options:
//   --project <dir>   the Quintgate project to tell (default: ../speed-test next to this repo)
//   --board <url>     its live board (default http://localhost:4747)
//   --page <url>      the page being built (default http://localhost:5173)
//   --page-at <s>     seconds to let the page run before its final screenshot (default 6; use ~24 once
//                     the page shows finished results). A second screenshot is always taken at 6 s.
//                     Privacy: Cloudflare's /meta is blocked and the info row shows sample values in
//                     every page screenshot; the human's name is replaced with "You" on the board.
//   --voice <id>      a voice identifier (default: the best English voice found; see tts.swift)
//   --no-live         don't screenshot the board or the page; use the design and docs/assets instead
//   --reuse-live      keep the screenshots from the last run (faster when only the story changed)
//   --preview         serve the story with its data and wait (open the printed URL in a browser)
//   --poster-only     only docs/video/quintgate-feature-story-poster.png
//   --reuse-frames    keep the frames of the last --keep run (only the sound or the encode changed)
//   --out <dir>       where --stills goes   --keep  keep the frames   --fps 30   --bitrate 4500000
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINES, TIMING } from './script.mjs';
import { RATE, readWavMono, speechBounds, music, sfx, mixdown } from './audio.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i === -1 ? fallback : args[i + 1]; };
const has = name => args.includes(`--${name}`);
const PROJECT = path.resolve(flag('project', path.join(ROOT, '..', 'speed-test')));
const BOARD_URL = flag('board', 'http://localhost:4747');
const PAGE_URL = flag('page', 'http://localhost:5173');
const PAGE_AT = Number(flag('page-at', 6));
const FPS = Number(flag('fps', 30));
const BITRATE = Number(flag('bitrate', 4_500_000));
const stills = flag('stills', null);
const WORK = path.join(os.tmpdir(), 'quintgate-story');
const LIVE = path.join(WORK, 'live');
const VOICE = path.join(WORK, 'voice');
const FRAMES = path.join(WORK, 'frames');
const OUT_DIR = path.join(ROOT, 'docs', 'video');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);
for (const d of [LIVE, VOICE]) fs.mkdirSync(d, { recursive: true });

// ── 1. The project's real data (read-only) ─────────────────────────────────
// The archived board (docs/quintgate/<date>-<slug>/board.json) once the run is signed off;
// the live one in .quintgate/ while it is still running.
const archiveRoot = path.join(PROJECT, 'docs', 'quintgate');
const archived = fs.existsSync(archiveRoot) ? fs.readdirSync(archiveRoot).filter(d => fs.existsSync(path.join(archiveRoot, d, 'board.json'))).sort().pop() : null;
const qgDir = path.join(PROJECT, '.quintgate');
const liveSlug = archived ? null : fs.readdirSync(qgDir).find(d => fs.existsSync(path.join(qgDir, d, 'board.json')));
if (!archived && !liveSlug) throw new Error('No Quintgate board in the project');
const board = JSON.parse(fs.readFileSync(archived ? path.join(archiveRoot, archived, 'board.json') : path.join(qgDir, liveSlug, 'board.json'), 'utf8'));
const slug = board.feature.slug;
const git = (...a) => { const r = spawnSync('git', ['-C', PROJECT, ...a], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : ''; };
const STAGE = { todo: 'To do', progress: 'In progress', review: 'In code review', qa: 'In QA', design: 'In UI review', accept: 'In acceptance', done: 'Done' };
// Plan review rounds up to the human's first approval (a later amendment is its own scene).
const rounds = [];
let firstApproval = board.activity.length;
{ let v = 0; board.activity.forEach((a, i) => { if (a.kind === 'plan-approved' && firstApproval === board.activity.length) firstApproval = i; if (i >= firstApproval) return; if (a.kind === 'plan') v++; if (a.kind === 'review' && a.target === 'plan') rounds[v - 1] = (rounds[v - 1] || 0) + (a.findings || []).length; }); }
const askedBeforePlan = board.questions.filter(q => board.activity.findIndex(a => a.kind === 'question' && a.question === q.id) < firstApproval);
const findings = board.tasks.flatMap(t => t.findings.map(f => ({ ...f, task: t.id })));
const commitOf = sha => { for (const t of board.tasks) for (const c of t.commits) if (c.short === sha || c.sha === sha) return { short: c.short, subject: c.subject.replace(/\s*\[T-\d+\]$/, ''), task: t.id }; return null; };
const fixFor = f => f.fixedIn ? commitOf(f.fixedIn) : null;
const short = (f, n = 120) => { const s = f.text.replace(/\s+/g, ' '); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
const security = findings.find(f => f.by === 'viktor' && ['blocker', 'major'].includes(f.severity));
const ui = findings.filter(f => f.by === 'mike' && f.task === 'T-02');
const change = board.questions.find(q => !askedBeforePlan.includes(q));
const changeTask = change && board.tasks.find(t => (t.blockedBy || []).includes(change.id) || change.blocks.includes(t.id));
const changeCommit = changeTask && changeTask.commits.find(c => c.subject.includes(change.id));
const archiveCommit = archived ? git('log', '-1', '--format=%h%x09%s', '--', `docs/quintgate/${archived}`).split('\t') : null;
const signQuote = (board.signoff?.note || '').match(/"([^"]+)"/)?.[1] || null;
const data = {
  slug,
  branch: board.repo.branch,
  questions: askedBeforePlan.map(q => ({ id: q.id, type: q.type, text: q.text, options: q.options, answer: q.answer, default: q.default })),
  rounds: rounds.map(n => n || 0),
  acs: board.brief.acceptance.map(a => a.id),
  tasks: board.tasks.map(t => ({ id: t.id, title: t.title, serves: t.serves, state: STAGE[t.stage] || t.stage, commits: t.commits.map(c => ({ short: c.short, subject: c.subject })) })),
  totals: {
    tasks: board.tasks.length,
    commits: board.tasks.reduce((n, t) => n + t.commits.length, 0),
    reviews: board.activity.filter(a => a.kind === 'review' && a.actor !== 'you').length,
    findings: findings.length + (board.plan.findings || []).length,
  },
  security: security && { id: security.id, severity: security.severity, where: security.where, text: short(security, 150), fix: fixFor(security), tests: fixFor(security) ? git('show', '--name-only', '--format=', security.fixedIn).split('\n').filter(f => /test/.test(f)) : [] },
  ui: ui.length ? { findings: ui.filter(f => f.severity !== 'nit').map(f => ({ id: f.id, severity: f.severity, where: f.where, text: short(f, 92) })), fix: fixFor(ui.find(f => f.fixedIn) || ui[0]) } : null,
  change: change && {
    id: change.id, text: change.text, options: change.options,
    choice: change.options.find(o => /remove/i.test(o) && /remove/i.test(change.answer)) || change.answer,
    task: changeTask?.id, planVersion: board.plan.version,
    commit: changeCommit ? { short: changeCommit.short, subject: changeCommit.subject.replace(/\s*\[T-\d+\]$/, '') } : null,
    briefNote: (() => { const f = findings.find(x => x.by === 'you' && x.text.includes(change.id)); const m = f && f.text.match(/(AC-\d+(?: and AC-\d+)*) no longer include it/); return m ? `${m[1]} no longer include it` : null; })(),
    reapprovedBy: (() => { const lastPlan = board.activity.map(a => a.kind).lastIndexOf('plan'); return [...new Set(board.activity.slice(lastPlan).filter(a => a.kind === 'review' && a.target === 'plan' && ['approve', 'notes'].includes(a.verdict)).map(a => a.actor === 'you' ? 'you' : a.actor[0].toUpperCase() + a.actor.slice(1)))]; })(),
    gatesAgain: changeTask ? Object.entries(changeTask.reviews).filter(([who, r]) => who !== 'you' && ['approve', 'notes', 'na'].includes(r.verdict) && r.sha === changeTask.commits.at(-1)?.sha).map(([who]) => who) : [],
  },
  archive: archived ? { dir: `docs/quintgate/${archived}/`, files: ['index.html', 'README.md', 'board.json'], commit: archiveCommit && archiveCommit[0] ? { short: archiveCommit[0], subject: archiveCommit[1] } : null, signed: !!board.signoff, quote: signQuote } : null,
};
log(`project ${path.basename(PROJECT)} · ${archived ? `archived board ${archived}` : `live board ${slug}`} · ${data.questions.length} questions before the plan · plan rounds ${data.rounds.join('/')} · totals ${JSON.stringify(data.totals)}`);
const HUMAN = board.human?.name || null; // never shown: replaced with "you" in every capture

// ── 2. The voice-over ──────────────────────────────────────────────────────
const voiceArg = flag('voice', '');
const key = text => crypto.createHash('sha1').update(`${voiceArg}|0.49|${text}`).digest('hex').slice(0, 12);
const files = LINES.map(l => path.join(VOICE, `${key(l.text)}.wav`));
const missing = LINES.map((l, i) => ({ text: l.text, out: files[i] })).filter(j => !fs.existsSync(j.out));
let voiceUsed = fs.existsSync(path.join(VOICE, 'voice.txt')) ? fs.readFileSync(path.join(VOICE, 'voice.txt'), 'utf8').trim() : 'cached';
if (missing.length) {
  const jobs = path.join(WORK, 'jobs.json');
  fs.writeFileSync(jobs, JSON.stringify(missing));
  // The interpreter, not a compiled binary: only it can use the neural and Siri voices.
  const r = spawnSync('swift', [path.join(HERE, 'tts.swift'), jobs, ...(voiceArg ? [voiceArg] : [])], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`Speech failed: ${r.stderr}`);
  voiceUsed = (r.stdout.match(/^voice (.+)$/m) || [])[1] || 'unknown';
  fs.writeFileSync(path.join(VOICE, 'voice.txt'), voiceUsed);
}
log(`voice ${voiceUsed}`);
const takes = files.map(f => { const samples = readWavMono(f); return { samples, ...speechBounds(samples) }; });

// ── 3. The timeline, from the recording ────────────────────────────────────
const lines = [];
let t = TIMING.intro;
LINES.forEach((l, i) => {
  if (i && l.scene !== LINES[i - 1].scene) t += TIMING.sceneGap;
  const take = takes[i], dur = take.end - take.start;
  lines.push({ scene: l.scene, text: l.text, start: +t.toFixed(3), end: +(t + dur).toFixed(3), audioAt: t - take.start });
  t += dur + TIMING.gap + (l.pauseAfter || 0);
});
const duration = Math.ceil(t * FPS) / FPS;
const order = [...new Set(LINES.map(l => l.scene))];
const scenes = order.map((id, i) => {
  const first = lines.find(l => l.scene === id);
  const next = order[i + 1] && lines.find(l => l.scene === order[i + 1]);
  return { id, start: i ? +(first.start - TIMING.lead).toFixed(3) : 0, end: next ? +(next.start - TIMING.lead + .3).toFixed(3) : duration };
});
log(`timeline ${duration.toFixed(2)} s · ${scenes.length} scenes · ${lines.length} lines`);

// ── 4. Live screenshots of the board and the page ──────────────────────────
async function startChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qg-story-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let port = null;
  for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) throw new Error('Chrome did not start');
  let target = null;
  for (let i = 0; i < 50 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x => x.type === 'page'); } catch {} if (!target) await sleep(100); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map(); const events = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) events.push(m); };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const open = async (url, width, height, scale = 1) => {
    events.length = 0;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    await send('Page.navigate', { url });
    for (let i = 0; i < 200 && !events.some(e => e.method === 'Page.loadEventFired'); i++) await sleep(50);
  };
  const shot = async (file, fast = false) => { const { data } = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: fast }); fs.writeFileSync(file, Buffer.from(data, 'base64')); };
  await send('Page.enable'); await send('Runtime.enable');
  return { send, evaluate, open, shot, close: () => { try { proc.kill('SIGKILL'); } catch {} try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still be writing; the OS clears temp folders */ } } };
}
const reachable = async url => { try { const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); return r.ok; } catch { return false; } };

fs.copyFileSync(path.join(PROJECT, 'docs', 'design', 'speed-test.png'), path.join(LIVE, 'design.png'));
const live = { design: '/live/design.png', board: '/live/board.png', page: '/live/page.png', running: '/live/page-running.png' };
const reuse = has('reuse-live') && ['board.png', 'page.png', 'page-running.png'].every(f => fs.existsSync(path.join(LIVE, f)));

// Privacy. The page shows the viewer's public IP and internet provider, and the board names the
// human. Before every picture: Cloudflare's /meta (the source of the IP and provider) is blocked,
// the info row gets sample values, and the human's name becomes "You". Each capture is checked
// again after the screenshot; one that can't be confirmed is never kept.
const SAMPLE = { ip: '203.0.113.7', provider: 'Example ISP' };
const maskPage = `(() => {
  const ip = document.querySelector('[data-info="ip"]'), provider = document.querySelector('[data-info="provider"]');
  if (!ip || !provider) return false;
  ip.textContent = ${JSON.stringify(SAMPLE.ip)}; provider.textContent = ${JSON.stringify(SAMPLE.provider)};
  return true;
})()`;
const pageIsMasked = `(() => { const ip = document.querySelector('[data-info="ip"]'), provider = document.querySelector('[data-info="provider"]');
  return !!ip && !!provider && ip.textContent === ${JSON.stringify(SAMPLE.ip)} && provider.textContent === ${JSON.stringify(SAMPLE.provider)}; })()`;
const maskBoard = `(name => {
  if (!name) return 0;
  const initials = name.split(/\\s+/).map(w => w[0]).join('').toUpperCase();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  let n = 0;
  for (const t of nodes) {
    if (t.nodeValue.includes(name)) { t.nodeValue = t.nodeValue.split(name).join('You'); n++; }
    else if (t.nodeValue.trim() === initials) { t.nodeValue = t.nodeValue.replace(initials, 'Y'); n++; }
  }
  for (const el of document.querySelectorAll('[title], [aria-label], [alt]')) for (const a of ['title', 'aria-label', 'alt']) {
    const v = el.getAttribute(a); if (v && v.includes(name)) el.setAttribute(a, v.split(name).join('You'));
  }
  return n;
})(${JSON.stringify(HUMAN)})`;
const boardIsMasked = `!${JSON.stringify(HUMAN || '\u0000')} || !document.body.innerText.includes(${JSON.stringify(HUMAN || '\u0000')})`;

async function capturePage(chrome, seconds, file) {
  // The page starts a real speed test when it opens; this lets it run, masks, then takes the picture.
  await chrome.open(PAGE_URL, 808, 693, 2);
  await sleep(seconds * 1000);
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!(await chrome.evaluate(maskPage))) throw new Error('The page has no info row to mask; not capturing it.');
    await sleep(120);
    await chrome.evaluate(maskPage);
    await chrome.shot(file);
    if (await chrome.evaluate(pageIsMasked)) return;
    fs.rmSync(file, { force: true });
  }
  throw new Error('Could not keep the info row masked; no page capture was kept.');
}

if (!reuse) {
  const chrome = await startChrome();
  try {
    await chrome.send('Network.enable');
    await chrome.send('Network.setBlockedURLs', { urls: ['*://speed.cloudflare.com/meta*'] });
    if (!has('no-live') && await reachable(BOARD_URL)) {
      await chrome.open(`${BOARD_URL}/?theme=dark&tab=board`, 1440, 900, 2);
      await sleep(1500);
      let masked = -1;
      for (let attempt = 0; attempt < 3 && masked < 0; attempt++) {
        const n = await chrome.evaluate(maskBoard);
        await chrome.shot(path.join(LIVE, 'board.png'));
        if (await chrome.evaluate(boardIsMasked)) masked = n; else fs.rmSync(path.join(LIVE, 'board.png'), { force: true });
      }
      if (masked < 0) throw new Error('The board still shows a name; no board capture was kept.');
      log(`board captured from the live board (${masked} name mentions masked)`);
    } else fs.copyFileSync(path.join(ROOT, 'docs', 'assets', 'board-dark.png'), path.join(LIVE, 'board.png'));
    if (!has('no-live') && await reachable(PAGE_URL)) {
      await capturePage(chrome, 6, path.join(LIVE, 'page-running.png'));
      await capturePage(chrome, PAGE_AT, path.join(LIVE, 'page.png'));
      await chrome.open('about:blank', 800, 600);
      log(`page captured 6 s and ${PAGE_AT} s into its own tests, info row masked with sample values`);
    } else for (const f of ['page.png', 'page-running.png']) fs.copyFileSync(path.join(LIVE, 'design.png'), path.join(LIVE, f));
  } finally { chrome.close(); }
}
fs.writeFileSync(path.join(LIVE, 'story-data.js'), `window.STORY = ${JSON.stringify({ duration, fps: FPS, scenes, lines: lines.map(({ audioAt, ...l }) => l), data, live })};\n`);

// ── 5. Serve the repo (and /live/) to headless Chrome ──────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  const file = p.startsWith('/live/') ? path.join(LIVE, p.slice(6)) : path.join(ROOT, p);
  const base = p.startsWith('/live/') ? LIVE : ROOT;
  if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const storyUrl = `http://127.0.0.1:${server.address().port}/tools/video/feature-story/story.html?capture`;
if (has('preview')) {
  log(`preview: ${storyUrl.replace('?capture', '')}  (add ?t=12.5 for one frame; Ctrl+C stops)`);
  await new Promise(() => {});
}
const chrome = await startChrome();
process.on('exit', () => { chrome.close(); server.close(); });
await chrome.open(storyUrl, 1920, 1080, 1);
await chrome.evaluate('window.storyReady');
const fontsOk = await chrome.evaluate(`['600 100px "Bricolage Grotesque"', '500 40px "Hanken Grotesk"', '400 40px "JetBrains Mono"'].every(f => document.fonts.check(f))`);
if (!fontsOk) throw new Error('The brand fonts did not load');

const capture = async (time, file, fast = true, call = 'seek') => {
  await chrome.evaluate(`window.${call}(${time})`);
  const { data: png } = await chrome.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: fast, captureBeyondViewport: false });
  fs.writeFileSync(file, Buffer.from(png, 'base64'));
};

if (has('poster-only')) {
  const at = await chrome.evaluate('window.posterTime()');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  await capture(at, path.join(OUT_DIR, 'quintgate-feature-story-poster.png'), false, 'poster');
  log(`poster (${at.toFixed(2)} s) → docs/video/quintgate-feature-story-poster.png`);
  process.exit(0);
}

if (stills) {
  const out = path.resolve(flag('out', path.join(WORK, 'stills')));
  fs.mkdirSync(out, { recursive: true });
  for (const s of stills.split(',').map(Number)) { const f = path.join(out, `story-${s.toFixed(2).padStart(5, '0')}.png`); await capture(s, f, false); log(`still ${s} s → ${f}`); }
  log(`scenes: ${scenes.map(s => `${s.id} ${s.start.toFixed(1)}–${s.end.toFixed(1)}`).join(' · ')}`);
  process.exit(0);
}

// ── 6. The soundtrack ──────────────────────────────────────────────────────
const cues = await chrome.evaluate('window.cues()');
const ENERGY = { open: .15, challenge: .25, team: .42, questions: .52, plan: .6, build: .7, catch: .82, gates: .9, security: .85, pixels: .8, change: .72, nothing: .3, archive: .85, end: .55 };
const energy = time => {
  let e = ENERGY[scenes[0].id];
  for (const s of scenes) if (time >= s.start) { const prev = e; e = prev + (ENERGY[s.id] - prev) * Math.min(1, (time - s.start) / 1.5); }
  return e;
};
const endAt = scenes.find(s => s.id === 'end').start + .25;
const sound = path.join(WORK, 'sound.wav');
const levels = mixdown({
  duration,
  voice: lines.map((l, i) => ({ at: l.audioAt, samples: takes[i].samples })),
  musicBed: music(duration, energy, endAt),
  effects: sfx(duration, cues),
  out: sound,
});
log(`soundtrack ${duration.toFixed(2)} s · peak ${levels.peakDb.toFixed(1)} dBFS · rms ${levels.rmsDb.toFixed(1)} dBFS · ${cues.length} sound cues`);

// ── 7. Every frame, then H.264 + AAC ───────────────────────────────────────
const total = Math.round(duration * FPS), started = Date.now();
const cached = has('reuse-frames') && fs.existsSync(FRAMES) && fs.readdirSync(FRAMES).filter(f => f.endsWith('.png')).length === total;
if (cached) log(`reusing ${total} frames from the last run`);
else {
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });
  for (let i = 0; i < total; i++) {
    await capture(i / FPS, path.join(FRAMES, `frame-${String(i).padStart(5, '0')}.png`));
    if (i % 300 === 0 || i === total - 1) log(`frame ${i + 1}/${total} · ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
}
fs.mkdirSync(OUT_DIR, { recursive: true });
const posterAt = await chrome.evaluate('window.posterTime()');
await capture(posterAt, path.join(OUT_DIR, 'quintgate-feature-story-poster.png'), false, 'poster');
log(`poster (${posterAt.toFixed(2)} s) → docs/video/quintgate-feature-story-poster.png`);

const muxBin = path.join(os.tmpdir(), 'quintgate-story-mux');
const muxSrc = path.join(HERE, 'mux.swift');
if (!fs.existsSync(muxBin) || fs.statSync(muxBin).mtimeMs < fs.statSync(muxSrc).mtimeMs) {
  const r = spawnSync('swiftc', ['-O', '-swift-version', '5', muxSrc, '-o', muxBin], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('swiftc failed');
}
const mp4 = path.join(OUT_DIR, 'quintgate-feature-story.mp4');
let r = spawnSync(muxBin, [FRAMES, sound, mp4, String(FPS), String(BITRATE)], { stdio: 'inherit' });
if (r.status !== 0) throw new Error('encoding failed');
const check = path.join(WORK, 'check');
fs.mkdirSync(check, { recursive: true });
r = spawnSync(muxBin, ['--probe', mp4, check, '3', String((duration / 2).toFixed(2)), String((duration - 1).toFixed(2))], { stdio: 'inherit' });
log(`${path.relative(ROOT, mp4)} · ${(fs.statSync(mp4).size / 1e6).toFixed(2)} MB · voice ${voiceUsed}`);
if (!has('keep')) fs.rmSync(FRAMES, { recursive: true, force: true });
process.exit(0);

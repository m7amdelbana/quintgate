#!/usr/bin/env node
// Builds the README artwork in docs/assets from the real avatar files and the brand fonts.
// Text is converted to outlines (GitHub's image policy blocks embedded fonts), so the art
// looks the same everywhere.
//
//   npm install          (once: opentype.js is a development dependency)
//   npm run assets
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AV = path.join(ROOT, 'skills/quintgate/assets/avatars');
const OUT = path.join(ROOT, 'docs/assets');
const font = f => { const b = fs.readFileSync(path.join(ROOT, 'tools/fonts', f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const FONT = { display: font('bricolage-grotesque-600.ttf'), regular: font('hanken-grotesk-400.ttf'), medium: font('hanken-grotesk-500.ttf'), semibold: font('hanken-grotesk-600.ttf') };

const SQUAD = [
  { id: 'ada', name: 'Ada', role: 'Developer', gate: 'Builds', color: '#3D7BFA', icon: 'code' },
  { id: 'elias', name: 'Elias', role: 'Engineering Manager', gate: 'Code review', color: '#7552FA', icon: 'merge' },
  { id: 'viktor', name: 'Viktor', role: 'Security Engineer', gate: 'Code review', color: '#FF5A36', icon: 'shield' },
  { id: 'grace', name: 'Grace', role: 'QA Engineer', gate: 'QA testing', color: '#F2A100', icon: 'flask', dark: true },
  { id: 'mike', name: 'Mike', role: 'UI Designer', gate: 'UI review', color: '#EC4899', icon: 'pen' },
  { id: 'nora', name: 'Nora', role: 'Product Owner', gate: 'Acceptance', color: '#12A594', icon: 'target' },
];
const GLYPH = {
  code: '<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.6 5.5l-3.2 13"/>',
  merge: '<circle cx="6.5" cy="6" r="2.2"/><circle cx="6.5" cy="18" r="2.2"/><circle cx="17.5" cy="13" r="2.2"/><path d="M6.5 8.2v7.6M6.5 8.2c0 3.4 3.2 4.8 8.8 4.8"/>',
  shield: '<path d="M12 3.2l7 2.8v5.6c0 4.4-3 7.8-7 9.2-4-1.4-7-4.8-7-9.2V6z"/><circle cx="12" cy="11" r="1.7"/><path d="M12 12.7v3"/>',
  flask: '<path d="M9.5 3.5h5M10.5 3.5v5.2L5.6 17a2 2 0 0 0 1.7 3h9.4a2 2 0 0 0 1.7-3l-4.9-8.3V3.5M7.6 14.5h8.8"/>',
  pen: '<path d="M12 3.3c3.1 3.3 5.1 6.3 5.1 9L12 20.7 6.9 12.3c0-2.7 2-5.7 5.1-9z"/><circle cx="12" cy="12" r="1.7"/><path d="M12 13.7v7"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>',
  doc: '<path d="M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3.5V9h5.5M8.5 13h7M8.5 16.5h4.5"/>',
  question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.8v.5"/><path d="M12 17v.1"/>',
  list: '<path d="M10 6.5h9.5M10 12h9.5M10 17.5h9.5"/><path d="M4 6.5l1.4 1.4L7.8 5.4M4 12l1.4 1.4L7.8 10.9M4 17.5l1.4 1.4 2.4-2.5"/>',
  usercheck: '<circle cx="10" cy="8.5" r="3.5"/><path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.7 0 3.2.6 4.3 1.6M15.5 18.5l2 2 4-4.2"/>',
  box: '<rect x="3" y="4" width="18" height="5" rx="1.3"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
};
const THEMES = {
  light: { name: 'light', bg: '#FAFAF9', frame: '#ECECEE', text: '#131316', sub: '#6B6B74', faint: '#A1A1AA', line: '#E1E1E5', ring: '#FFFFFF', shadow: 'rgba(17,17,26,.16)', dot: '#7552FA', bad: '#E5484D', badSoft: '#FDECEC' },
  dark: { name: 'dark', bg: '#0E0E10', frame: '#232327', text: '#F4F4F5', sub: '#9A9AA3', faint: '#6F6F79', line: '#2C2C31', ring: '#1B1B1E', shadow: 'rgba(0,0,0,.6)', dot: '#8B6CFF', bad: '#FF6369', badSoft: '#2A1617' },
};

/* text as outlines */
function layout(f, s, size, ls) {
  // Character-to-glyph mapping without contextual shaping: plain Latin text needs no ligatures,
  // and opentype.js can't run some of these fonts' substitution tables.
  const glyphs = Array.from(s).map(ch => f.charToGlyph(ch)), scale = size / f.unitsPerEm, pos = [];
  let x = 0;
  for (let i = 0; i < glyphs.length; i++) {
    pos.push([glyphs[i], x]);
    x += glyphs[i].advanceWidth * scale + ls * size;
    const kern = i < glyphs.length - 1 ? f.getKerningValue(glyphs[i], glyphs[i + 1]) : 0;
    if (Number.isFinite(kern)) x += kern * scale;
  }
  return { pos, width: x - ls * size };
}
// Our own serialiser: opentype.js 2.0's rounding occasionally emits NaN, which breaks the whole path.
const num = v => { const r = Math.round(v * 10) / 10; return Object.is(r, -0) ? '0' : String(r); };
const pathData = cmds => cmds.map(c => (c.type === 'Z' ? 'Z' : c.type + (c.type === 'C' ? [c.x1, c.y1, c.x2, c.y2, c.x, c.y] : c.type === 'Q' ? [c.x1, c.y1, c.x, c.y] : [c.x, c.y]).map(num).join(' '))).join('');
function T(s, o) {
  const f = FONT[o.font || 'regular'], { pos, width } = layout(f, s, o.size, o.ls || 0);
  const x0 = o.x - (o.anchor === 'middle' ? width / 2 : o.anchor === 'end' ? width : 0);
  const d = pos.map(([g, x]) => pathData(g.getPath(x0 + x, o.y, o.size).commands)).join('');
  return `<path d="${d}" fill="${o.fill}"/>`;
}
const textWidth = (s, o) => layout(FONT[o.font || 'regular'], s, o.size, o.ls || 0).width;

/* shapes */
function symbols() {
  return SQUAD.map(({ id }) => {
    const src = fs.readFileSync(path.join(AV, `${id}.svg`), 'utf8');
    const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/id="([\w-]+)"/g, `id="${id}-$1"`).replace(/url\(#([\w-]+)\)/g, `url(#${id}-$1)`);
    return `<symbol id="av-${id}" viewBox="0 0 120 120">${inner}</symbol>`;
  }).join('');
}
const defs = t => `<defs>${symbols()}
<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".55" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2D2E37"/><stop offset="1" stop-color="#0C0C10"/></linearGradient>
<filter id="lift" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="11" flood-color="${t.shadow}"/></filter>
<filter id="lift-s" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="${t.shadow}"/></filter>
<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${t.name === 'light' ? 'rgba(17,17,26,.07)' : 'rgba(255,255,255,.05)'}"/></pattern>
</defs>`;
function tile(x, y, s, color, glyph, darkGlyph, cls = '') {
  const r = (s * 0.3).toFixed(1), g = s * 0.54, o = (s - g) / 2, ink = darkGlyph ? '#3A2A00' : '#fff';
  return `<g class="${cls}"><g filter="url(#lift)"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${color}"/></g><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="url(#gloss)"/><rect x="${x + 0.75}" y="${y + 0.75}" width="${s - 1.5}" height="${s - 1.5}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/><g transform="translate(${x + o} ${y + o}) scale(${(g / 24).toFixed(4)})" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="color:${ink}">${GLYPH[glyph]}</g></g>`;
}
let clipSeq = 0;
function avatarTile(id, x, y, s, t, cls = '') {
  const b = Math.max(3, s * 0.045), cid = `clip${++clipSeq}`;
  return `<g class="${cls}"><g filter="url(#lift)"><rect x="${x - b}" y="${y - b}" width="${s + 2 * b}" height="${s + 2 * b}" rx="${((s + 2 * b) * 0.3).toFixed(1)}" fill="${t.ring}"/></g><clipPath id="${cid}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(s * 0.3).toFixed(1)}"/></clipPath><g clip-path="url(#${cid})"><use href="#av-${id}" x="${x}" y="${y}" width="${s}" height="${s}"/></g></g>`;
}
const MARK = '<rect x=".75" y=".75" width="62.5" height="62.5" rx="17.3" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1.5"/><g fill="none" stroke-width="6" stroke-linecap="round"><path d="M34.07 15.13A17 17 0 0 1 47.41 24.82" stroke="#8B6CFF"/><path d="M48.69 28.76A17 17 0 0 1 43.59 44.43" stroke="#FF6A47"/><path d="M40.24 46.87A17 17 0 0 1 23.76 46.87" stroke="#FFB21C"/><path d="M20.41 44.43A17 17 0 0 1 15.31 28.76" stroke="#F25CA8"/><path d="M16.59 24.82A17 17 0 0 1 29.93 15.13" stroke="#20C3AC"/></g><path d="M25.6 32.4l4.6 4.6 8.4-9" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
const logo = (x, y, s) => `<g filter="url(#lift)"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(18 * s / 64).toFixed(1)}" fill="url(#ink)"/></g><g transform="translate(${x} ${y}) scale(${s / 64})">${MARK}</g>`;
const frame = (W, H, t) => `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${t.bg}" stroke="${t.frame}"/><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="url(#dots)"/>`;

/* hero */
function hero(t) {
  const W = 1280, H = 600, cx = 640, cy = 186, ls = 128;
  const nodes = [
    { kind: 'avatar', id: 'ada', x: 150, y: cy, s: 112, cls: 'f2' },
    { kind: 'tile', m: SQUAD[3], x: 318, y: 96, s: 74, cls: 'f1' },
    { kind: 'tile', m: SQUAD[4], x: 330, y: 282, s: 82, cls: 'f3' },
    { kind: 'tile', m: SQUAD[2], x: 958, y: 92, s: 86, cls: 'f3' },
    { kind: 'avatar', id: 'nora', x: 1128, y: cy, s: 100, cls: 'f1' },
    { kind: 'tile', m: SQUAD[1], x: 948, y: 286, s: 74, cls: 'f2' },
  ];
  const jL = 526, jR = 754;
  const geo = n => { const left = n.x < cx, j = left ? jL : jR, edge = n.x + (left ? n.s / 2 + 8 : -n.s / 2 - 8), elbow = left ? Math.min(j - 70, edge + 70) : Math.max(j + 70, edge - 70); return { j, edge, elbow }; };
  const wire = n => { const { j, edge, elbow } = geo(n); return n.y === cy ? `M${cx - ls / 2} ${cy}H${edge}` : `M${cx - (n.x < cx ? ls / 2 : -ls / 2)} ${cy}H${j}L${elbow} ${n.y}H${edge}`; };
  const wires = nodes.map(wire);
  const lines = wires.map(d => `<path d="${d}" fill="none" stroke="${t.line}" stroke-width="1.6"/>`).join('');
  const joints = nodes.filter(n => n.y !== cy).map(n => `<circle cx="${geo(n).elbow}" cy="${n.y}" r="4" fill="${t.dot}"/>`).join('') + `<circle cx="${jL}" cy="${cy}" r="4" fill="${t.dot}"/><circle cx="${jR}" cy="${cy}" r="4" fill="${t.dot}"/>`;
  const pulses = wires.map((d, i) => `<circle r="3.4" fill="${nodes[i].kind === 'tile' ? nodes[i].m.color : t.dot}"><animateMotion dur="3.4s" begin="${(i * 0.55).toFixed(2)}s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear" path="${d}"/></circle>`).join('');
  const shapes = nodes.map(n => (n.kind === 'avatar' ? avatarTile(n.id, n.x - n.s / 2, n.y - n.s / 2, n.s, t, n.cls) : tile(n.x - n.s / 2, n.y - n.s / 2, n.s, n.m.color, n.m.icon, n.m.dark, n.cls))).join('');
  const head = T('Build exactly what was asked.', { font: 'display', size: 66, x: cx, y: 440, anchor: 'middle', fill: t.text, ls: -0.032 });
  const sub = T('Five expert reviewers and a live board, for any AI coding agent.', { font: 'regular', size: 22, x: cx, y: 486, anchor: 'middle', fill: t.sub, ls: -0.005 });
  const tools = ['Claude Code', 'Codex', 'Gemini CLI', 'Copilot', 'Grok Build', '70+ agents'];
  const gap = 34, widths = tools.map(s => textWidth(s, { font: 'medium', size: 15 })), total = widths.reduce((a, b) => a + b, 0) + gap * (tools.length - 1);
  let x = cx - total / 2;
  const row = tools.map((s, i) => { const p = T(s, { font: 'medium', size: 15, x, y: 548, fill: t.faint }); const dot = i < tools.length - 1 ? `<circle cx="${(x + widths[i] + gap / 2).toFixed(1)}" cy="543" r="2" fill="${t.faint}"/>` : ''; x += widths[i] + gap; return p + dot; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Quintgate: build exactly what was asked. Five expert reviewers and a live board, for any AI coding agent.">
<title>Quintgate</title>${defs(t)}
<style>.f1{animation:f 6s ease-in-out infinite}.f2{animation:f 6s ease-in-out -2s infinite}.f3{animation:f 6s ease-in-out -4s infinite}@keyframes f{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@media (prefers-reduced-motion:reduce){.f1,.f2,.f3{animation:none}}</style>
${frame(W, H, t)}${lines}${joints}${pulses}${shapes}${logo(cx - ls / 2, cy - ls / 2, ls)}${head}${sub}${row}
</svg>\n`;
}

/* squad */
function squad(t) {
  const W = 1280, H = 336, col = 196, x0 = (W - col * 6) / 2;
  const people = SQUAD.map((p, i) => {
    const cxp = x0 + col * i + col / 2, s = 124, ax = cxp - s / 2, ay = 46;
    const pillW = textWidth(p.gate, { font: 'semibold', size: 13 }) + 24;
    return `${avatarTile(p.id, ax, ay, s, t)}${tile(ax + s - 30, ay + s - 30, 44, p.color, p.icon, p.dark)}
${T(p.name, { font: 'display', size: 27, x: cxp, y: ay + s + 58, anchor: 'middle', fill: t.text, ls: -0.02 })}
${T(p.role, { font: 'regular', size: 15.5, x: cxp, y: ay + s + 84, anchor: 'middle', fill: t.sub })}
<rect x="${(cxp - pillW / 2).toFixed(1)}" y="${ay + s + 100}" width="${pillW.toFixed(1)}" height="26" rx="13" fill="${p.color}" opacity="${t.name === 'light' ? 0.12 : 0.2}"/>
${T(p.gate, { font: 'semibold', size: 13, x: cxp, y: ay + s + 117.5, anchor: 'middle', fill: p.color })}`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="The squad: Ada builds; Elias, Viktor, Grace, Mike and Nora guard the five gates"><title>The Quintgate squad</title>${defs(t)}${frame(W, H, t)}${people}</svg>\n`;
}

/* flow */
function flow(t) {
  const W = 1280, H = 400, y = 118, n = 7, x0 = 112, step = (W - 2 * x0) / (n - 1);
  const steps = [
    { label: 'Brief', sub: ['Criteria, exact facts,', 'out of scope, sources'], color: '#64748B', glyph: 'doc' },
    { label: 'Questions', sub: ['Something missing?', 'It asks you.'], color: '#F2A100', glyph: 'question', dark: true },
    { label: 'Plan', sub: ['Small tasks, signed by', 'Nora, Elias and you'], color: '#7552FA', glyph: 'list' },
    { label: 'Build', sub: ['One task at a time,', 'one scoped commit'], color: '#3D7BFA', glyph: 'code' },
    { label: 'Five gates', sub: ['Code, security, QA,', 'UI and acceptance'], ring: true },
    { label: 'Your test', sub: ['A checklist built', 'from every task'], color: '#1FA855', glyph: 'usercheck' },
    { label: 'Archive', sub: ['HTML and Markdown,', 'in your repository'], color: '#27272A', glyph: 'box' },
  ];
  const xs = steps.map((_, i) => x0 + step * i);
  const line = `<path d="M${xs[0]} ${y}H${xs[n - 1]}" stroke="${t.line}" stroke-width="2"/>` + xs.slice(0, -1).map(x => `<circle cx="${(x + step / 2).toFixed(1)}" cy="${y}" r="3.5" fill="${t.dot}"/>`).join('');
  const ring = cx => {
    const ids = ['elias', 'viktor', 'grace', 'mike', 'nora'], r = 44, s = 40;
    return `<circle cx="${cx}" cy="${y}" r="${r + 7}" fill="${t.bg}" stroke="${t.line}" stroke-width="1.5" stroke-dasharray="3 5"/>` + ids.map((id, k) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5, pcx = cx + r * Math.cos(a), pcy = y + r * Math.sin(a);
      return `<g filter="url(#lift-s)"><circle cx="${pcx.toFixed(1)}" cy="${pcy.toFixed(1)}" r="${s / 2 + 3}" fill="${t.ring}"/></g><clipPath id="r-${id}"><circle cx="${pcx.toFixed(1)}" cy="${pcy.toFixed(1)}" r="${s / 2}"/></clipPath><g clip-path="url(#r-${id})"><use href="#av-${id}" x="${(pcx - s / 2).toFixed(1)}" y="${(pcy - s / 2).toFixed(1)}" width="${s}" height="${s}"/></g>`;
    }).join('') + `<circle cx="${cx}" cy="${y}" r="15" fill="#1FA855"/><path d="M${cx - 6.5} ${y + 0.5}l4.4 4.4 8.6-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const nodes = steps.map((s, i) => {
    const cx = xs[i], ts = 70;
    const shape = s.ring ? ring(cx) : tile(cx - ts / 2, y - ts / 2, ts, s.color, s.glyph, s.dark);
    const ly = s.ring ? y + 92 : y + 74;
    return `${shape}${T(s.label, { font: 'semibold', size: 18, x: cx, y: ly, anchor: 'middle', fill: t.text, ls: -0.01 })}${s.sub.map((l, k) => T(l, { font: 'regular', size: 14.5, x: cx, y: ly + 24 + k * 20, anchor: 'middle', fill: t.sub })).join('')}`;
  }).join('');
  const bx = xs[3], gx = xs[4], ly = y + 160;
  const loop = `<path d="M${gx} ${ly + 8}v26a12 12 0 0 1-12 12H${bx + 12}a12 12 0 0 1-12-12v-26" fill="none" stroke="${t.bad}" stroke-width="2" stroke-dasharray="6 6"/><path d="M${bx - 6} ${ly + 16}l6-8 6 8" fill="none" stroke="${t.bad}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const lab = 'Changes requested, fixed, reviewed again';
  const lw = textWidth(lab, { font: 'semibold', size: 13.5 }) + 26;
  const pill = `<rect x="${((bx + gx) / 2 - lw / 2).toFixed(1)}" y="${ly + 60}" width="${lw.toFixed(1)}" height="28" rx="14" fill="${t.badSoft}"/>${T(lab, { font: 'semibold', size: 13.5, x: (bx + gx) / 2, y: ly + 79, anchor: 'middle', fill: t.bad })}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Brief, questions, plan, build, five gates, your test, archive"><title>How a feature moves through Quintgate</title>${defs(t)}${frame(W, H, t)}${line}${nodes}${loop}${pill}</svg>\n`;
}

const logoFile = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Quintgate"><title>Quintgate</title><defs><linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2D2E37"/><stop offset="1" stop-color="#0C0C10"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#ink)"/>${MARK}</svg>\n`;

fs.mkdirSync(OUT, { recursive: true });
for (const [mode, t] of Object.entries(THEMES)) {
  fs.writeFileSync(path.join(OUT, `hero-${mode}.svg`), hero(t));
  fs.writeFileSync(path.join(OUT, `squad-${mode}.svg`), squad(t));
  fs.writeFileSync(path.join(OUT, `flow-${mode}.svg`), flow(t));
}
fs.writeFileSync(path.join(OUT, 'logo.svg'), logoFile());
fs.writeFileSync(path.join(ROOT, 'skills/quintgate/assets/logo.svg'), logoFile());
console.log('docs/assets: hero, squad and flow (light and dark) and the logo');

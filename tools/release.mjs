#!/usr/bin/env node
// One version for every channel. package.json is the source; this stamps it into each manifest
// an agent reads to decide whether there is an update (Claude Code updates a plugin only when
// its version changes).
//
//   node tools/release.mjs check          every manifest carries package.json's version
//   node tools/release.mjs set 1.2.0      stamp a new version everywhere (then update CHANGELOG.md)
//   node tools/release.mjs notes 1.2.0    print that version's CHANGELOG section (the release notes)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

// Each place a version lives: how to read it and how to replace it, textually (no JSON
// round-trip, so formatting and key order never change).
const json = file => ({ file, get: () => JSON.parse(read(file)).version, set: v => write(file, read(file).replace(/("version":\s*")[^"]+(")/, `$1${v}$2`)) });
export const PLACES = [
  json('package.json'),
  json('plugin.json'),
  json('.claude-plugin/plugin.json'),
  json('gemini-extension.json'),
  { file: '.claude-plugin/marketplace.json', get: () => JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0].version, set: v => write('.claude-plugin/marketplace.json', read('.claude-plugin/marketplace.json').replace(/("version":\s*")[^"]+(")/, `$1${v}$2`)) },
  { file: 'package-lock.json', get: () => JSON.parse(read('package-lock.json')).version, set: v => write('package-lock.json', read('package-lock.json').replace(/("name": "quintgate",\s*"version": ")[^"]+(")/g, `$1${v}$2`)) },
  { file: 'skills/quintgate/SKILL.md', get: () => /^\s+version:\s*"([^"]+)"/m.exec(read('skills/quintgate/SKILL.md'))?.[1], set: v => write('skills/quintgate/SKILL.md', read('skills/quintgate/SKILL.md').replace(/^(\s+version:\s*")[^"]+(")/m, `$1${v}$2`)) },
  { file: 'skills/quintgate/scripts/qg.mjs', get: () => /^const VERSION = '([^']+)';/m.exec(read('skills/quintgate/scripts/qg.mjs'))?.[1], set: v => write('skills/quintgate/scripts/qg.mjs', read('skills/quintgate/scripts/qg.mjs').replace(/^const VERSION = '[^']+';/m, `const VERSION = '${v}';`)) },
];

export function mismatches() {
  const want = PLACES[0].get();
  return PLACES.filter(p => p.get() !== want).map(p => `${p.file}: ${p.get() ?? 'missing'} (package.json says ${want})`);
}
export function notes(version) {
  const log = read('CHANGELOG.md');
  const start = log.search(new RegExp(`^## \\[?${version.replace(/\./g, '\\.')}\\]?\\b`, 'm'));
  if (start < 0) return null;
  const rest = log.slice(start).split('\n');
  const end = rest.findIndex((l, i) => i > 0 && /^## /.test(l));
  return rest.slice(1, end < 0 ? undefined : end).join('\n').trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, v] = process.argv.slice(2);
  if (cmd === 'check') {
    const bad = mismatches();
    if (bad.length) { console.error(`Versions disagree:\n  ${bad.join('\n  ')}\nFix: node tools/release.mjs set ${PLACES[0].get()}`); process.exit(1); }
    if (!notes(PLACES[0].get())) { console.error(`CHANGELOG.md has no section for ${PLACES[0].get()}.`); process.exit(1); }
    console.log(`✓ ${PLACES[0].get()} in all ${PLACES.length} places, with release notes.`);
  } else if (cmd === 'set' && /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v || '')) {
    for (const p of PLACES) p.set(v);
    console.log(`✓ Stamped ${v} into ${PLACES.map(p => p.file).join(', ')}.\n  Next: add a "## ${v}" section to CHANGELOG.md, commit, then tag: git tag v${v} && git push --tags`);
  } else if (cmd === 'notes' && v) {
    const n = notes(v);
    if (!n) { console.error(`No CHANGELOG.md section for ${v}.`); process.exit(1); }
    console.log(n);
  } else {
    console.error('Usage: node tools/release.mjs check | set <x.y.z> | notes <x.y.z>');
    process.exit(1);
  }
}

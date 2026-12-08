// End-to-end tests for the qg CLI. Each test drives the real script in a throwaway git repository.
// Run: node --test tests/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = path.join(ROOT, 'skills', 'quintgate');
const CLI = path.join(SKILL, 'scripts', 'qg.mjs');

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qg-test-'));
  const sh = (cmd, ...args) => {
    const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stderr}`);
    return r.stdout;
  };
  sh('git', 'init', '-q', '-b', 'main');
  sh('git', 'config', 'user.name', 'Test Human');
  sh('git', 'config', 'user.email', 'human@example.com');
  sh('git', 'config', 'commit.gpgsign', 'false');
  write(dir, 'package.json', '{"name":"demo","private":true}\n');
  sh('git', 'add', '-A');
  sh('git', 'commit', '-q', '-m', 'chore: initial commit');
  return { dir, sh, qg: (...args) => run(dir, args), boot: (...args) => run(dir, args, CLI) };
}
function run(cwd, args, script = path.join(cwd, '.quintgate', 'qg.mjs')) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}
function write(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}
const board = (dir, slug = 'invite-teammates') => JSON.parse(fs.readFileSync(path.join(dir, '.quintgate', slug, 'board.json'), 'utf8'));
const ok = (r, msg) => assert.equal(r.code, 0, `${msg || 'expected success'}\n${r.out}`);
const refused = (r, pattern) => { assert.equal(r.code, 1, `expected a refusal\n${r.out}`); if (pattern) assert.match(r.out, pattern); };

const BRIEF = `# Invite teammates

## Goal
Workspace admins invite teammates by email so teams grow without support tickets.

## Users
- Workspace admin

## Acceptance criteria
- AC-1: An admin can invite someone by email with a role. (source: spec 2.1)
- AC-2: The invitee can accept the invite and join.

## Spec facts
- SF-1: Invites expire 7 days after they are sent. (source: spec 2.3)

## Out of scope
- Bulk CSV invites

## Sources
- spec: Product spec — docs/spec.md
`;
const PLAN = {
  tasks: [
    { title: 'Store invitations with a 7-day expiry', type: 'db', serves: ['AC-1'], facts: ['SF-1'], acceptance: ['Given an invite, when 7 days pass, then it is expired'], howToTest: ['Run the tests'], scope: ['src/invites/**'], estimate: 'S' },
    { title: 'Accept page', type: 'ui', serves: ['AC-2'], acceptance: ['Given a valid link, then the invitee sees Join'], howToTest: ['Open the link'], scope: ['src/web/**'], design: 'design-system', dependsOn: ['T-01'], estimate: 'M' },
  ],
};

function planned() {
  const r = repo();
  ok(r.boot('init', 'Invite teammates', '--model', 'Test Model', '--tool', 'Test Tool'));
  write(r.dir, '.quintgate/invite-teammates/brief.md', BRIEF);
  ok(r.qg('brief', '.quintgate/invite-teammates/brief.md'));
  write(r.dir, '.quintgate/invite-teammates/plan.json', JSON.stringify(PLAN));
  ok(r.qg('plan', '.quintgate/invite-teammates/plan.json'));
  return r;
}
function approved() {
  const r = planned();
  ok(r.qg('review', 'PLAN', '--as', 'nora', '--verdict', 'approve', '--note', 'All ACs and SFs covered, nothing extra'));
  ok(r.qg('review', 'PLAN', '--as', 'elias', '--verdict', 'approve', '--note', 'Slices are vertical and ordered'));
  ok(r.qg('review', 'PLAN', '--as', 'you', '--verdict', 'approve', '--note', 'Go'));
  return r;
}
function committed() {
  const r = approved();
  ok(r.qg('start', 'T-01'));
  write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\n');
  ok(r.qg('commit', 'T-01', '-m', 'Add the invitations store'));
  return r;
}
function passGates(r, id, ui = false) {
  ok(r.qg('review', id, '--as', 'elias', '--verdict', 'approve', '--note', 'Read the diff; fits the codebase'));
  ok(r.qg('review', id, '--as', 'viktor', '--verdict', 'approve', '--note', 'No new attack surface'));
  ok(r.qg('review', id, '--as', 'grace', '--verdict', 'approve', '--note', 'Cases pass, suite green'));
  if (ui) ok(r.qg('review', id, '--as', 'mike', '--verdict', 'approve', '--note', 'Matches the design at three widths'));
  ok(r.qg('review', id, '--as', 'nora', '--verdict', 'approve', '--note', 'Criteria met. Release note: done.'));
}

describe('init', () => {
  test('creates the branch, the kit and a local git exclude, leaving the tree clean', () => {
    const r = repo();
    ok(r.boot('init', 'Invite teammates'));
    assert.equal(r.sh('git', 'branch', '--show-current').trim(), 'feature/invite-teammates');
    assert.match(fs.readFileSync(path.join(r.dir, '.git', 'info', 'exclude'), 'utf8'), /^\/\.quintgate\/$/m);
    assert.equal(r.sh('git', 'status', '--porcelain').trim(), '');
    for (const f of ['qg.mjs', 'kit/board.html', 'kit/team.json', 'invite-teammates/index.html', 'invite-teammates/board-data.js']) assert.ok(fs.existsSync(path.join(r.dir, '.quintgate', f)), f);
    const b = board(r.dir);
    assert.equal(b.schema, 'quintgate/board@1');
    assert.equal(b.repo.base, 'main');
    assert.equal(b.human.name, 'Test Human');
    assert.deepEqual(b.team.map(m => m.id), ['ada', 'elias', 'viktor', 'grace', 'mike', 'nora']);
    assert.ok(b.team.every(m => m.avatar && m.avatar.startsWith('data:image/svg+xml;base64,')));
    assert.ok(!JSON.stringify(b).includes(r.dir), 'the board must not store absolute paths');
  });
  test('refuses a dirty working tree', () => {
    const r = repo();
    write(r.dir, 'wip.txt', 'unsaved work');
    refused(r.boot('init', 'Invite teammates'), /uncommitted change/);
  });
  test('refuses a repository without commits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qg-empty-'));
    spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: dir });
    refused(run(dir, ['init', 'X'], CLI), /no commits yet/);
  });
});

describe('brief and questions', () => {
  test('parses ids, sources and facts from Markdown', () => {
    const r = planned();
    const b = board(r.dir);
    assert.deepEqual(b.brief.acceptance.map(a => a.id), ['AC-1', 'AC-2']);
    assert.equal(b.brief.acceptance[0].source, 'spec 2.1');
    assert.deepEqual(b.brief.facts.map(f => f.text), ['Invites expire 7 days after they are sent.']);
    assert.deepEqual(b.brief.sources[0], { kind: 'spec', label: 'Product spec', ref: 'docs/spec.md' });
  });
  test('a brief without acceptance criteria is refused', () => {
    const r = repo();
    ok(r.boot('init', 'Invite teammates'));
    write(r.dir, 'b.md', '# X\n\n## Goal\nSomething valuable for someone.\n');
    refused(r.qg('brief', 'b.md'), /no acceptance criteria/);
  });
  test('an open question blocks planning until it is answered', () => {
    const r = repo();
    ok(r.boot('init', 'Invite teammates'));
    write(r.dir, 'b.md', BRIEF);
    ok(r.qg('brief', 'b.md'));
    ok(r.qg('ask', 'design', 'There is no design for the accept page. Reuse the sign-in layout?'));
    write(r.dir, 'p.json', JSON.stringify(PLAN));
    refused(r.qg('plan', 'p.json'), /block planning/);
    ok(r.qg('answer', 'Q-01', 'Reuse the sign-in layout'));
    ok(r.qg('plan', 'p.json'));
  });
});

describe('plan: nothing more, nothing less', () => {
  const tryPlan = tasks => {
    const r = repo();
    ok(r.boot('init', 'Invite teammates'));
    write(r.dir, 'b.md', BRIEF);
    ok(r.qg('brief', 'b.md'));
    write(r.dir, 'p.json', JSON.stringify({ tasks }));
    return r.qg('plan', 'p.json');
  };
  test('a task that serves no criterion is refused', () => {
    refused(tryPlan([...PLAN.tasks, { title: 'Resend button', type: 'logic', serves: [], acceptance: ['x'], howToTest: ['y'], scope: ['src/x/**'] }]), /T-03 serves no acceptance criterion/);
  });
  test('an uncovered criterion or fact is refused', () => {
    const out = tryPlan([{ ...PLAN.tasks[0], facts: [] }]).out;
    assert.match(out, /AC-2 .* isn't served by any task/);
    assert.match(out, /SF-1 .* isn't assigned to any task/);
  });
  test('UI without a design reference, oversized tasks and cycles are refused', () => {
    const out = tryPlan([
      { ...PLAN.tasks[0], dependsOn: ['T-02'] },
      { ...PLAN.tasks[1], design: undefined, estimate: 'L' },
    ]).out;
    assert.match(out, /T-02 has a UI but no design reference/);
    assert.match(out, /T-02 is estimated L/);
    assert.match(out, /Circular dependency/);
  });
});

describe('building', () => {
  test('nothing starts before the plan is signed, and dependencies come first', () => {
    const r = planned();
    refused(r.qg('start', 'T-01'), /not approved/);
    ok(r.qg('review', 'PLAN', '--as', 'nora', '--verdict', 'approve', '--note', 'covered'));
    ok(r.qg('review', 'PLAN', '--as', 'elias', '--verdict', 'approve', '--note', 'ordered'));
    refused(r.qg('start', 'T-01'), /Test Human/);
    ok(r.qg('review', 'PLAN', '--as', 'you', '--verdict', 'approve', '--note', 'Go'));
    refused(r.qg('start', 'T-02'), /depends on T-01/);
    ok(r.qg('start', 'T-01'));
  });
  test('the scope fence, the secret scan and the commit message', () => {
    const r = approved();
    ok(r.qg('start', 'T-01'));
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\n');
    write(r.dir, 'README.md', 'drive-by edit\n');
    refused(r.qg('commit', 'T-01', '-m', 'Add the store'), /outside T-01's scope/);
    write(r.dir, 'src/invites/keys.js', 'const k = "AKIAABCDEFGHIJKLMNOP";\n');
    refused(r.qg('commit', 'T-01', '-m', 'Add the store', '--only-scope'), /contains a secret/);
    fs.rmSync(path.join(r.dir, 'src/invites/keys.js'));
    ok(r.qg('commit', 'T-01', '-m', 'Add the store', '--only-scope'));
    assert.equal(r.sh('git', 'log', '-1', '--format=%s').trim(), 'feat: add the store [T-01]');
    assert.equal(r.sh('git', 'show', '--name-only', '--format=', 'HEAD').trim(), 'src/invites/store.js');
    assert.match(r.sh('git', 'status', '--porcelain'), /README\.md/);
  });
  test('a deletion staged with git rm still commits', () => {
    const r = committed();
    r.sh('git', 'rm', '-q', '--cached', 'src/invites/store.js');
    fs.rmSync(path.join(r.dir, 'src/invites/store.js'));
    ok(r.qg('commit', 'T-01', '-m', 'Drop the store for now'));
    assert.equal(r.sh('git', 'ls-files', 'src/invites').trim(), '');
  });
  test('tasks run in parallel when their files differ; a task in review never blocks the next one', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    write(r.dir, '.quintgate/p2.json', JSON.stringify({ tasks: [
      { title: 'Audit the invite', type: 'logic', serves: ['AC-1'], acceptance: ['logged'], howToTest: ['check the log'], scope: ['src/audit/**'] },
      { title: 'Tidy the store', type: 'logic', serves: ['AC-1'], acceptance: ['tidy'], howToTest: ['read it'], scope: ['src/invites/**'] },
      { title: 'Count invites', type: 'logic', serves: ['AC-1'], acceptance: ['counted'], howToTest: ['count'], scope: ['src/count/**'] },
    ] }));
    ok(r.qg('plan', '.quintgate/p2.json', '--append', '--reason', 'The answer to Q-01 adds an audit entry'));
    for (const who of ['nora', 'elias', 'you']) ok(r.qg('review', 'PLAN', '--as', who, '--verdict', 'approve', '--note', 'ok'));
    assert.match(r.qg('next').out, /can start too|start T-03/);
    ok(r.qg('start', 'T-03'), 'T-01 is in review, so T-03 can start');
    ok(r.qg('start', 'T-04'), 'two tasks build at once when their files differ');
    refused(r.qg('start', 'T-05'), /T-03 and T-04 are still being built/);
    write(r.dir, 'src/audit/log.js', 'export const log = [];\n');
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\nexport const tidy = true;\n');
    const c = r.qg('commit', 'T-03', '-m', 'Audit log');
    ok(c, "T-04's work in progress is left out, not refused");
    assert.match(c.out, /Left out, being built in T-04: src\/invites\/store.js/);
    assert.equal(r.sh('git', 'show', '--name-only', '--format=', 'HEAD').trim(), 'src/audit/log.js');
    ok(r.qg('submit', 'T-03'), "T-04's uncommitted files don't block T-03's submit");
    ok(r.qg('config', 'wip', '1'));
    refused(r.qg('start', 'T-05'), /T-04 is still being built/);
  });
  test('two tasks that change the same files are never built at once', () => {
    const r = approved();
    write(r.dir, '.quintgate/p2.json', JSON.stringify({ tasks: [{ title: 'Index invites', type: 'db', serves: ['AC-1'], acceptance: ['indexed'], howToTest: ['query'], scope: ['src/invites/index.js'] }] }));
    ok(r.qg('plan', '.quintgate/p2.json', '--append', '--reason', 'Q-01 needs an index'));
    for (const who of ['nora', 'elias', 'you']) ok(r.qg('review', 'PLAN', '--as', who, '--verdict', 'approve', '--note', 'ok'));
    ok(r.qg('start', 'T-01'));
    refused(r.qg('start', 'T-03'), /T-03 and T-01 change the same files/);
  });
  test('notes and findings stay short; the human\'s own words are never cut', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    refused(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'x'.repeat(300)), /keep it under 240/);
    refused(r.qg('comment', 'T-01', '--as', 'ada', 'y'.repeat(400)), /keep it under 280/);
    ok(r.qg('comment', 'T-01', '--as', 'you', 'z'.repeat(400)));
  });
  test('qg checkout gives a clean copy of the task\'s last commit', () => {
    const r = committed();
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 8; // unfinished\n');
    const out = r.qg('checkout', 'T-01');
    ok(out);
    const dir = out.out.trim().split('\n').at(-1);
    assert.equal(fs.readFileSync(path.join(dir, 'src/invites/store.js'), 'utf8'), 'export const TTL_DAYS = 7;\n');
    assert.match(r.qg('prompt', 'T-01', '--as', 'elias').out, /Other work is in progress in this folder/);
    r.sh('git', 'worktree', 'remove', '--force', dir);
  });
});

describe('the five gates', () => {
  test('a change request sends the task back, and a fix needs a new commit and a verification', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    refused(r.qg('review', 'T-01', '--as', 'grace', '--verdict', 'approve', '--note', 'x'), /belongs to Elias and Viktor/);
    refused(r.qg('review', 'T-01', '--as', 'ada', '--verdict', 'approve', '--note', 'x'), /can't review it/);
    refused(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'changes', '--note', 'no'), /at least one blocker or major/);
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Fits the codebase'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'changes', '--note', 'Guessable tokens', '--find', 'major|src/invites/store.js:1|Tokens come from Math.random(); use crypto.randomBytes(32).'));
    let b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'progress');
    assert.equal(b.tasks[0].rework, 1);
    refused(r.qg('submit', 'T-01'), /No new commit since Viktor/);
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\nexport const TOKEN_BYTES = 32;\n');
    ok(r.qg('commit', 'T-01', '-m', 'use crypto tokens', '--fixes', 'F-01'));
    assert.match(r.sh('git', 'log', '-1', '--format=%s'), /^fix: use crypto tokens \[T-01\]/);
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Delta reviewed'));
    refused(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--note', 'ok'), /unresolved finding/);
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--verify', 'F-01', '--note', 'randomBytes(32) confirmed'));
    b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'qa');
    assert.equal(b.tasks[0].findings[0].status, 'verified');
  });
  test('one subagent per round: code review together, then QA and UI review', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    const p = r.qg('prompt', 'T-01').out;
    assert.match(p, /You review as Elias \(Engineering Manager\), then Viktor/);
    assert.match(p, /--as elias --verdict/);
    assert.match(p, /--as viktor --verdict/);
    assert.match(r.qg('next').out, /Give one fresh subagent the output of `node .quintgate\/qg.mjs prompt T-01`/);
    ok(r.qg('config', 'pace', 'thorough'));
    assert.match(r.qg('next').out, /prompt T-01 --as elias/);
  });
  test('after a fix, the gates before the one that asked for it keep their approvals', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Fits'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--note', 'Safe'));
    ok(r.qg('review', 'T-01', '--as', 'grace', '--verdict', 'changes', '--note', 'Off by one', '--find', 'major|src/invites/store.js:1|Expires after 6 days, not 7 → count the send day.'));
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7; // counts the send day\n');
    ok(r.qg('commit', 'T-01', '-m', 'count the send day', '--fixes', 'F-01'));
    ok(r.qg('submit', 'T-01'));
    const b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'qa', 'straight back to Grace');
    assert.equal(b.tasks[0].reviews.elias.kept, true);
    assert.match(b.activity.at(-2).text + b.activity.at(-1).text, /Elias, Viktor keep their approvals; the fix goes back to Grace/);
  });
  test('with rework restart, a fix goes through every gate again', () => {
    const r = committed();
    ok(r.qg('config', 'rework', 'restart'));
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Fits'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--note', 'Safe'));
    ok(r.qg('review', 'T-01', '--as', 'grace', '--verdict', 'changes', '--find', 'major|src/invites/store.js:1|Expires after 6 days → count the send day.'));
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7; // counts the send day\n');
    ok(r.qg('commit', 'T-01', '-m', 'count the send day', '--fixes', 'F-01'));
    ok(r.qg('submit', 'T-01'));
    assert.equal(board(r.dir).tasks[0].stage, 'review');
  });
  test('a parallel reviewer can still record a verdict after a peer sent the task back', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'changes', '--note', 'Crash', '--find', 'major|src/invites/store.js:1|A malformed request crashes the server.'));
    const late = r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Read the whole diff');
    ok(late, 'Elias was reviewing the same commit in parallel');
    assert.match(late.out, /counts in this round/);
    let b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'progress', 'the late approval does not move the task');
    assert.equal(b.tasks[0].rework, 1, 'still one round of rework');
    assert.equal(b.tasks[0].reviews.elias.verdict, 'approve');
    refused(r.qg('review', 'T-01', '--as', 'grace', '--verdict', 'approve', '--note', 'x'), /isn't waiting for a review/);
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\nexport const SAFE = true;\n');
    ok(r.qg('commit', 'T-01', '-m', 'refuse malformed requests', '--fixes', 'F-01'));
    refused(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'late'), /isn't waiting for a review/);
    ok(r.qg('submit', 'T-01'));
    b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'review', 'both code reviewers look at the fix');
  });
  test('evidence already on the board can be cited by its name', () => {
    const r = committed();
    const shot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qg-shot-')), 'shot.png');
    fs.writeFileSync(shot, 'not really a png');
    ok(r.qg('comment', 'T-01', '--as', 'ada', 'Screenshot of the store', '--evidence', shot));
    const [name] = fs.readdirSync(path.join(r.dir, '.quintgate', 'invite-teammates', 'evidence'));
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Saw the screenshot', '--evidence', name));
    refused(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--note', 'x', '--evidence', 'nowhere.png'), /Evidence file not found/);
    assert.equal(fs.readdirSync(path.join(r.dir, '.quintgate', 'invite-teammates', 'evidence')).length, 1, 'cited, not copied again');
  });
  test('a nit can be fixed in a later task and verified there by the reviewer who raised it', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'approve', '--note', 'Fits'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--note', 'Safe'));
    ok(r.qg('review', 'T-01', '--as', 'grace', '--verdict', 'notes', '--note', 'Cases pass', '--find', 'nit|src/invites/store.js:1|Say the unit in the constant name: TTL_DAYS is fine, TTL is not.'));
    ok(r.qg('review', 'T-01', '--as', 'nora', '--verdict', 'approve', '--note', 'Criteria met. Release note: invites expire.'));
    assert.equal(board(r.dir).tasks[0].stage, 'done');
    ok(r.qg('start', 'T-02'));
    write(r.dir, 'src/web/accept.js', 'export const join = () => true;\n');
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7; // days\n');
    refused(r.qg('commit', 'T-02', '-m', 'Accept page and the TTL comment'), /outside/);
    ok(r.qg('commit', 'T-02', '-m', 'Accept page', '--fixes', 'F-01', '--allow-outside', 'F-01 from T-01 asks for the unit in store.js'));
    let b = board(r.dir);
    assert.equal(b.tasks[0].findings[0].status, 'fixed');
    assert.equal(b.tasks[0].findings[0].fixedBy, 'T-02');
    assert.match(r.qg('prompt', 'T-02', '--as', 'grace').out, /Your earlier findings to verify on this task: F-01/);
    ok(r.qg('submit', 'T-02'));
    ok(r.qg('review', 'T-02', '--as', 'elias', '--verdict', 'approve', '--note', 'Fits'));
    ok(r.qg('review', 'T-02', '--as', 'viktor', '--verdict', 'approve', '--note', 'Safe'));
    refused(r.qg('review', 'T-02', '--as', 'grace', '--verdict', 'approve', '--note', 'x', '--verify', 'F-02'), /No finding/);
    ok(r.qg('review', 'T-02', '--as', 'grace', '--verdict', 'approve', '--note', 'Cases pass; the unit is named', '--verify', 'F-01'));
    b = board(r.dir);
    assert.equal(b.tasks[0].findings[0].status, 'verified');
  });
  test('the cards of tasks that are not done can be amended, and the plan goes back for approval', () => {
    const r = committed();
    write(r.dir, 'amend.json', JSON.stringify({ tasks: [{ id: 'T-01', acceptance: ['Given an invite, when 7 days pass, then it reads Expired'] }] }));
    refused(r.qg('plan', 'amend.json', '--amend', 'x'), /Say why the plan changes/);
    write(r.dir, 'unknown.json', JSON.stringify({ tasks: [{ id: 'T-09', title: 'Ghost' }] }));
    refused(r.qg('plan', 'unknown.json', '--amend', 'A requirement changed in Q-02'), /names the tasks it changes/);
    ok(r.qg('plan', 'amend.json', '--amend', 'The human renamed the expired state in Q-02'));
    const b = board(r.dir);
    assert.deepEqual(b.tasks[0].acceptance, ['Given an invite, when 7 days pass, then it reads Expired']);
    assert.equal(b.tasks[0].stage, 'progress', 'the task keeps its place');
    assert.equal(b.tasks[0].commits.length, 1, 'and its commits');
    assert.equal(b.tasks[0].title, 'Store invitations with a 7-day expiry', 'fields left out stay as they were');
    assert.deepEqual(b.plan.approvals, {}, 'the plan goes back for approval');
    assert.match(r.qg('next').out, /The plan needs/);
    fs.rmSync(path.join(r.dir, 'amend.json')); fs.rmSync(path.join(r.dir, 'unknown.json'));
  });
  test('an approval goes stale when new code lands', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    passGates(r, 'T-01');
    let b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'done', 'a task without UI skips the UI review');
    ok(r.qg('review', 'T-01', '--as', 'you', '--verdict', 'changes', '--find', 'major||The expiry message is missing on the accept page.'));
    b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'progress');
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\nexport const MSG = "expired";\n');
    ok(r.qg('commit', 'T-01', '-m', 'add the expiry message', '--fixes', 'F-01'));
    ok(r.qg('submit', 'T-01'));
    b = board(r.dir);
    assert.equal(b.tasks[0].stage, 'review', 'old approvals do not carry over to new code');
  });
  test('the UI review cannot be skipped for planned UI work', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    passGates(r, 'T-01');
    ok(r.qg('start', 'T-02'));
    write(r.dir, 'src/web/accept.html', '<button class="btn">Join</button>\n');
    ok(r.qg('commit', 'T-02', '-m', 'accept page'));
    ok(r.qg('submit', 'T-02'));
    ok(r.qg('review', 'T-02', '--as', 'elias', '--verdict', 'approve', '--note', 'ok diff'));
    ok(r.qg('review', 'T-02', '--as', 'viktor', '--verdict', 'approve', '--note', 'no inputs'));
    ok(r.qg('review', 'T-02', '--as', 'grace', '--verdict', 'approve', '--note', 'cases pass'));
    refused(r.qg('review', 'T-02', '--as', 'mike', '--verdict', 'na', '--note', 'nothing to see'), /planned as UI work/);
    ok(r.qg('review', 'T-02', '--as', 'mike', '--verdict', 'approve', '--note', 'Matches the sign-in layout'));
    assert.equal(board(r.dir).tasks[1].stage, 'accept');
  });
  test('three rounds of rework escalate to the human', () => {
    const r = committed();
    for (let i = 1; i <= 3; i++) {
      ok(r.qg('submit', 'T-01'));
      ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'changes', '--find', `major|src/invites/store.js:1|Round ${i}: the name doesn't match the codebase.`));
      write(r.dir, 'src/invites/store.js', `export const TTL_DAYS = 7; // round ${i}\n`);
      if (i < 3) ok(r.qg('commit', 'T-01', '-m', `round ${i}`, '--fixes', `F-0${i}`));
    }
    const b = board(r.dir);
    const q = b.questions.find(x => x.type === 'decision');
    assert.ok(q, 'an escalation question exists');
    assert.deepEqual(q.blocks, ['T-01']);
    ok(r.qg('commit', 'T-01', '-m', 'round 3', '--fixes', 'F-03'));
    refused(r.qg('submit', 'T-01'), /waiting for an answer/);
  });
});

describe('enhancements in 1.1', () => {
  test('the fast lane: small plans only, the human signs, every gate in one round', () => {
    const r = repo();
    ok(r.boot('init', 'Invite teammates', '--lane', 'fast'));
    write(r.dir, '.quintgate/invite-teammates/brief.md', BRIEF);
    ok(r.qg('brief', '.quintgate/invite-teammates/brief.md'));
    write(r.dir, '.quintgate/invite-teammates/plan.json', JSON.stringify(PLAN));
    refused(r.qg('plan', '.quintgate/invite-teammates/plan.json'), /fast lane is for small changes/);
    const small = { tasks: PLAN.tasks.map(t => ({ ...t, estimate: 'S' })) };
    write(r.dir, '.quintgate/invite-teammates/plan.json', JSON.stringify(small));
    ok(r.qg('plan', '.quintgate/invite-teammates/plan.json'));
    assert.doesNotMatch(r.qg('next').out, /Nora|Elias/, 'the squad does not sign a fast-lane plan');
    ok(r.qg('review', 'PLAN', '--as', 'you', '--verdict', 'approve', '--note', 'Go'));
    ok(r.qg('start', 'T-01'));
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7;\n');
    ok(r.qg('commit', 'T-01', '-m', 'Add the invitations store'));
    ok(r.qg('submit', 'T-01'));
    assert.match(r.qg('prompt', 'T-01').out, /You review as Elias \(Engineering Manager\), then Viktor \(Security Engineer\), then Grace \(QA Engineer\), then Nora/);
    refused(r.qg('config', 'lane', 'full'), /set before building starts/);
  });
  test('a model per reviewer reaches next and the prompt', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    refused(r.qg('config', 'models', 'ada=opus'), /isn't a reviewer/);
    ok(r.qg('config', 'models', 'elias=opus,mike=sonnet'));
    assert.match(r.qg('next').out, /Give one fresh subagent on opus the output/);
    assert.match(r.qg('prompt', 'T-01').out, /Run on opus, the model set for this review/);
    ok(r.qg('config', 'models', '--clear'));
    assert.deepEqual(board(r.dir).settings.models, {});
  });
  test('the prompt hands over the diff as a file, the standards, and the rules against noise', () => {
    const r = committed();
    write(r.dir, 'docs/quintgate/standards.md', '# Standards\n- Dates are stored in UTC.\n');
    r.sh('git', 'add', '-A'); r.sh('git', 'commit', '-q', '-m', 'docs: standards');
    ok(r.qg('submit', 'T-01'));
    const p = r.qg('prompt', 'T-01').out;
    assert.match(p, /the whole change is in \.quintgate\/invite-teammates\/review\/T-01\.diff \(1 commit\)/);
    assert.match(fs.readFileSync(path.join(r.dir, '.quintgate/invite-teammates/review/T-01.diff'), 'utf8'), /TTL_DAYS = 7/);
    assert.match(p, /standards are in docs\/quintgate\/standards\.md/);
    assert.match(p, /try to prove it wrong/);
    assert.match(p, /ignore that/);
  });
  test('a pre-existing problem never blocks; closure reasons are recorded', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    refused(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'changes', '--find', 'major|src/old.js:3|Pre-existing: the old helper leaks a handle.'), /never blocks this task/);
    ok(r.qg('review', 'T-01', '--as', 'elias', '--verdict', 'notes', '--note', 'Fits', '--find', 'nit|src/old.js:3|Pre-existing: the old helper leaks a handle.'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'changes', '--note', 'Tokens', '--find', 'major|src/invites/store.js:1|Tokens are guessable → use crypto.randomBytes(32).'));
    ok(r.qg('reply', 'F-02', '--as', 'ada', 'This file stores only the expiry; tokens are created in T-02 with randomBytes.'));
    ok(r.qg('reply', 'F-01', '--as', 'you', 'Fine, leave the old helper for now.'));
    write(r.dir, 'src/invites/store.js', 'export const TTL_DAYS = 7; // expiry only\n');
    ok(r.qg('commit', 'T-01', '-m', 'note what the store holds'));
    ok(r.qg('submit', 'T-01'));
    ok(r.qg('review', 'T-01', '--as', 'viktor', '--verdict', 'approve', '--verify', 'F-02', '--note', 'Right: no tokens here'));
    const f = board(r.dir).tasks[0].findings;
    assert.equal(f.find(x => x.id === 'F-02').closedAs, 'withdrawn');
    assert.equal(f.find(x => x.id === 'F-01').closedAs, 'waived');
  });
  test('read commands answer in versioned JSON', () => {
    const r = committed();
    const task = JSON.parse(r.qg('show', 'T-01', '--json').out);
    assert.equal(task.schema, 'quintgate/task@1');
    assert.equal(task.stage, 'progress');
    assert.equal(JSON.parse(r.qg('show', 'PLAN', '--json').out).approved, true);
    assert.equal(JSON.parse(r.qg('questions', '--json').out).schema, 'quintgate/questions@1');
    assert.equal(JSON.parse(r.qg('next', '--json').out).schema, 'quintgate/next@1');
    assert.equal(JSON.parse(r.qg('status', '--json').out).schema, 'quintgate/status@1');
  });
  test('commands that save at the same time never lose each other\'s work', async () => {
    const r = committed();
    const before = board(r.dir).activity.length;
    const once = i => new Promise(done => {
      const c = spawn(process.execPath, [path.join(r.dir, '.quintgate', 'qg.mjs'), 'comment', 'T-01', '--as', 'ada', `Parallel note number ${i}`], { cwd: r.dir, env: { ...process.env, NO_COLOR: '1' } });
      let out = '';
      c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
      c.on('close', code => done({ code, out }));
    });
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => once(i)));
    for (const x of results) if (x.code !== 0) assert.match(x.out, /changed while this command ran|Another qg command is saving/);
    const saved = results.filter(x => x.code === 0).length;
    assert.ok(saved >= 1);
    assert.equal(board(r.dir).activity.length - before, saved, 'every reported success is on the board');
    assert.ok(!fs.existsSync(path.join(r.dir, '.quintgate', 'invite-teammates', '.lock')), 'the lock is released');
  });
});

describe('shipping', () => {
  test('handoff, sign-off and archive commit an offline HTML board and a Markdown story', () => {
    const r = committed();
    ok(r.qg('submit', 'T-01'));
    passGates(r, 'T-01');
    ok(r.qg('start', 'T-02'));
    write(r.dir, 'src/web/accept.html', '<button class="btn">Join</button>\n');
    ok(r.qg('commit', 'T-02', '-m', 'accept page'));
    ok(r.qg('submit', 'T-02'));
    passGates(r, 'T-02', true);
    refused(r.qg('archive'), /not signed off/);
    ok(r.qg('handoff'));
    refused(r.qg('signoff'), /Who signed off/);
    ok(r.qg('signoff', '--by', 'Test Human', '--note', 'Tested on my machine'));
    ok(r.qg('archive'));
    const b = board(r.dir);
    const dir = path.join(r.dir, b.archive.dir);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.match(html, /window\.__QG_ARCHIVED__ = true/);
    assert.ok(!html.includes('<script src="board-data.js"></script>'));
    const md = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
    assert.match(md, /## Acceptance criteria → tasks/);
    assert.match(md, /signed off by Test Human/);
    assert.match(r.sh('git', 'log', '-1', '--format=%s'), /^docs\(quintgate\): archive the "Invite teammates" board/);
    assert.equal(r.sh('git', 'status', '--porcelain').trim(), '');
    assert.equal(r.sh('git', 'log', '--format=%s', 'main..HEAD').trim().split('\n').length, 3, 'two task commits and the archive');
  });
});

describe('the skill package', () => {
  test('SKILL.md frontmatter follows the Agent Skills spec', () => {
    const text = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
    const fm = /^---\n([\s\S]*?)\n---/.exec(text)[1];
    const name = /^name:\s*(.+)$/m.exec(fm)[1].trim();
    const description = /^description:\s*(.+)$/m.exec(fm)[1].trim();
    assert.equal(name, path.basename(SKILL));
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(description.length > 50 && description.length <= 1024, `description is ${description.length} characters`);
    assert.ok(text.split('\n').length < 500, 'SKILL.md stays under 500 lines');
  });
  test('SKILL.md uses only the spec\'s frontmatter fields, so every client loads it', () => {
    const fm = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8'))[1];
    const keys = [...fm.matchAll(/^([a-z-]+):/gm)].map(m => m[1]);
    for (const k of keys) assert.ok(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'].includes(k), `${k} is not an Agent Skills field`);
  });
  test('every manifest carries the same version, with release notes', async () => {
    const { mismatches, notes, PLACES } = await import(path.join(ROOT, 'tools', 'release.mjs'));
    assert.deepEqual(mismatches(), []);
    assert.ok(notes(PLACES[0].get()), 'CHANGELOG.md has a section for this version');
  });
  test('every persona has the fields the board needs, and an avatar', () => {
    const ids = new Set();
    for (const f of fs.readdirSync(path.join(SKILL, 'team'))) {
      const text = fs.readFileSync(path.join(SKILL, 'team', f), 'utf8');
      for (const key of ['id', 'name', 'role', 'gate', 'color', 'motto']) assert.match(text, new RegExp(`^${key}: .+$`, 'm'), `${f} has ${key}`);
      const id = /^id: (.+)$/m.exec(text)[1].trim();
      assert.ok(!ids.has(id), `${id} is unique`);
      ids.add(id);
      assert.ok(fs.existsSync(path.join(SKILL, 'assets', 'avatars', `${id}.svg`)), `${id} has an avatar`);
    }
  });
  test('every file the skill links to exists', () => {
    const text = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
    const links = [...text.matchAll(/\]\(([^)#\s]+)\)/g)].map(m => m[1]).filter(l => !/^https?:/.test(l));
    assert.ok(links.length > 5);
    for (const l of links) assert.ok(fs.existsSync(path.join(SKILL, l)), `SKILL.md links to ${l}`);
  });
});

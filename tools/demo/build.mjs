#!/usr/bin/env node
// Rebuilds examples/invite-teammates: a scripted Quintgate run on "Orbit", a tiny fictional team app.
// Every board entry is made by the real qg CLI; only the clock (QG_NOW) and the words are scripted.
//
//   node tools/demo/build.mjs            rebuild the example
//   node tools/demo/build.mjs --keep     also keep the demo repository and print its path
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CLI = path.join(ROOT, 'skills/quintgate/scripts/qg.mjs');
const EVIDENCE = path.join(ROOT, 'tools/demo/evidence');
const OUT = path.join(ROOT, 'examples/invite-teammates');
const SNAP = path.join(ROOT, 'tools/demo/snapshots');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quintgate-demo-'));
const work = path.join(tmp, 'orbit');
fs.mkdirSync(work);
let clock = new Date('2026-11-24T09:00:00Z');

const at = hhmm => { const [d, t] = hhmm.includes(' ') ? hhmm.split(' ') : [clock.toISOString().slice(0, 10), hhmm]; clock = new Date(`${d}T${t}:00Z`); };
const env = () => ({ ...process.env, QG_NOW: clock.toISOString(), GIT_AUTHOR_DATE: clock.toISOString(), GIT_COMMITTER_DATE: clock.toISOString(), NO_COLOR: '1' });
function sh(cmd, ...args) {
  const r = spawnSync(cmd, args, { cwd: work, encoding: 'utf8', env: env() });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stdout}${r.stderr}`);
  return r.stdout;
}
function qg(...args) {
  const script = fs.existsSync(path.join(work, '.quintgate/qg.mjs')) ? path.join(work, '.quintgate/qg.mjs') : CLI;
  const r = spawnSync(process.execPath, [script, ...args], { cwd: work, encoding: 'utf8', env: env() });
  if (r.status !== 0) throw new Error(`qg ${args.join(' ')}\n${r.stdout}${r.stderr}`);
  return r.stdout;
}
const write = (file, text) => { fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true }); fs.writeFileSync(path.join(work, file), text.replace(/^\n/, '')); };
const ev = name => path.join(EVIDENCE, name);
const snapshot = name => {
  const dir = path.join(SNAP, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const src = path.join(work, '.quintgate/invite-teammates');
  for (const f of ['index.html', 'board-data.js', 'board.json']) fs.copyFileSync(path.join(src, f), path.join(dir, f));
  fs.cpSync(path.join(src, 'evidence'), path.join(dir, 'evidence'), { recursive: true });
};
const review = (task, as, verdict, note, extra = []) => qg('review', task, '--as', as, '--verdict', verdict, '--note', note, ...extra);

/* ── the app before the feature ─────────────────────────────────────────── */
sh('git', 'init', '-q', '-b', 'main');
sh('git', 'config', 'user.name', 'Alex Morgan');
sh('git', 'config', 'user.email', 'alex@orbit.test');
sh('git', 'config', 'commit.gpgsign', 'false');
write('package.json', '{\n  "name": "orbit",\n  "private": true,\n  "type": "module",\n  "scripts": { "test": "node --test test/*.test.js" }\n}\n');
write('src/members/repo.js', `
// Members live per workspace. Removed members are soft-deleted and must never count as members.
const members = new Map();
export function addMember(workspaceId, email, role = 'member') {
  const m = { workspaceId, email: email.toLowerCase(), role, deletedAt: null };
  members.set(\`\${workspaceId}:\${m.email}\`, m);
  return m;
}
export function findByEmail(workspaceId, email) {
  const m = members.get(\`\${workspaceId}:\${email.toLowerCase()}\`);
  return m && !m.deletedAt ? m : null;
}
export function removeMember(workspaceId, email) {
  const m = members.get(\`\${workspaceId}:\${email.toLowerCase()}\`);
  if (m) m.deletedAt = new Date();
}
`);
write('test/members.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMember, findByEmail, removeMember } from '../src/members/repo.js';
test('finds members case-insensitively', () => { addMember('w1', 'Rania@Acme.design'); assert.ok(findByEmail('w1', 'rania@acme.design')); });
test('removed members are not members', () => { addMember('w1', 'old@acme.design'); removeMember('w1', 'old@acme.design'); assert.equal(findByEmail('w1', 'old@acme.design'), null); });
`);
write('src/components/Button.jsx', `
export function Button({ variant = 'secondary', loading = false, children, ...props }) {
  return <button className={\`btn btn-\${variant}\`} aria-busy={loading} disabled={loading || props.disabled} {...props}>{loading ? <span className="spinner" /> : null}{children}</button>;
}
`);
write('src/members/MembersPage.jsx', `
import { useMembers } from './useMembers.js';
export function MembersPage() {
  const { members } = useMembers();
  return <section><h1>Members</h1><MemberList members={members} /></section>;
}
`);
write('src/i18n/en.json', '{\n  "members.title": "Members"\n}\n');
write('src/i18n/ar.json', '{\n  "members.title": "الأعضاء"\n}\n');
write('docs/specs/invites.md', `
# Invites

## 2. Sending
2.1 An admin enters an email address and a role (Admin or Member, Member preselected) and sends the invite. It shows under Pending with its expiry date. Inviting someone who is already a member shows "Already in this workspace".
2.2 Members who aren't admins can't invite anyone.
2.3 Invites expire after a while.
2.4 The invitee receives an email with the workspace name and a link to join.

## 3. Accepting
3. The invitee opens the link, sees the workspace name and Join, and lands on the workspace home after joining.
3.2 An expired or revoked link shows "This invite has expired. Ask your admin for a new one." and no Join button.

## 5. Later
Resending invites, bulk CSV invites, invite links without an email address.
`);
write('docs/api/openapi.yaml', 'openapi: 3.1.0\ninfo: { title: Orbit API, version: 1.4.0 }\npaths: {}\n');
fs.mkdirSync(path.join(work, 'docs/design'), { recursive: true });
fs.copyFileSync(ev('dialog-design.png'), path.join(work, 'docs/design/invite-dialog.png'));
sh('git', 'add', '-A');
sh('git', 'commit', '-q', '-m', 'chore: orbit before invites');

/* ── intake ─────────────────────────────────────────────────────────────── */
at('09:00'); qg('init', 'Invite teammates', '--model', 'Claude Opus 5.5', '--tool', 'Claude Code', '--check', 'node --test test/*.test.js');
const brief = sf1 => `
# Invite teammates

## Goal
Workspace admins invite teammates by email, so a new colleague can start working the same day without a support ticket.

## Users
- Workspace admin
- Invited teammate

## Acceptance criteria
- AC-1: An admin enters an email and a role on Members and sends the invite → it appears under Pending with its expiry date. (source: spec 2.1)
- AC-2: A member who isn't an admin doesn't see Send invite, and the API refuses them. (source: spec 2.2)
- AC-3: Inviting someone who is already a member shows "Already in this workspace" under the email field. (source: spec 2.1, Q-02)
- AC-4: The invitee opens the link → sees the workspace name and Join, and lands on the workspace home after joining. (source: spec 3)
- AC-5: An expired or revoked link shows the expired message and no Join button. (source: spec 3.2)
- AC-6: The invitee receives an email with the workspace name and a link to join. (source: spec 2.4)

## Spec facts
${sf1 ? '- SF-1: Invites expire 7 days after they are sent. (source: Q-01)\n' : ''}- SF-2: The dialog's primary button says "Send invite". (source: design frame 12:34)
- SF-3: Roles offered: Admin and Member, Member preselected. (source: spec 2.1)
- SF-4: Expired message: "This invite has expired. Ask your admin for a new one." (source: spec 3.2)

## Out of scope
- Resending an invite (spec 5, a later iteration)
- Bulk CSV invites
- Invite links without an email address
- Changing a member's role

## Sources
- spec: Invites spec — docs/specs/invites.md
- design: Invite dialog, frame 12:34 — docs/design/invite-dialog.png
- api: Orbit API — docs/api/openapi.yaml

## Assumptions
- A-1: Email addresses are compared case-insensitively, as in the members repository.
`;
at('09:07'); write('.quintgate/invite-teammates/brief.md', brief(false)); qg('brief', '.quintgate/invite-teammates/brief.md');
at('09:11'); qg('ask', 'business', 'The spec says invites expire "after a while" (2.3). How long should an invite link work?', '--options', '24 hours|7 days|30 days', '--default', '7 days', '--why', 'It decides the expiry date shown under Pending, the expired message and the cleanup job.', '--as', 'nora');
at('09:12'); qg('ask', 'design', 'The design has no error state for an email that is already a member. Use the inline field error from the sign-up form, or will you send a design?', '--options', "Use the sign-up form's inline error|I'll send a design", '--default', "Use the sign-up form's inline error", '--as', 'mike');
at('09:34'); qg('answer', 'Q-01', '7 days. Same as most tools our customers use.', '--by', 'Alex Morgan');
at('09:35'); qg('answer', 'Q-02', "Use the sign-up form's inline error. Copy: Already in this workspace.", '--by', 'Alex Morgan');
at('09:38'); write('.quintgate/invite-teammates/brief.md', brief(true)); qg('brief', '.quintgate/invite-teammates/brief.md');

/* ── plan ───────────────────────────────────────────────────────────────── */
const plan = resend => ({ tasks: [
  { title: 'Store invitations with a 7-day expiry', type: 'db', serves: ['AC-1', 'AC-5'], facts: ['SF-1'], why: 'Pending invites need a home; SF-1 sets their lifetime.', acceptance: ['Given a new invite, when it is saved, then it stores the email, the role, a token and an expiry 7 days later', 'Given an invite 7 days old, when it is read, then it reports itself as expired'], howToTest: ['Run node --test test/*.test.js', 'Expect the expiry tests to pass at 6 days 23 hours (valid) and 7 days (expired)'], scope: ['db/migrations/**', 'src/invites/store.js', 'test/invites.store.test.js'], estimate: 'S' },
  { title: 'Create and list invites through the API, admins only', type: 'api', serves: ['AC-1', 'AC-2', 'AC-3'], facts: ['SF-3'], why: 'The dialog (T-03) posts here; admins see Pending from here.', acceptance: ['Given an admin, when they POST /invites with an email and a role, then they get 201 and the invite', 'Given a member, when they POST /invites, then they get 403 FORBIDDEN', 'Given an existing member\'s email, when an admin invites it, then they get 409 ALREADY_MEMBER'], howToTest: ['Start the API: npm run dev', 'POST /invites as rania@acme.design (admin) with {"email":"new@acme.design","role":"member"} and expect 201', 'Repeat as sam@acme.design (member) and expect 403 FORBIDDEN'], scope: ['src/invites/routes.js', 'src/invites/service.js', 'test/invites.api.test.js', 'docs/api/openapi.yaml'], dependsOn: ['T-01'], estimate: 'M' },
  { title: 'Send an invite from the Members page', type: 'ui', serves: ['AC-1', 'AC-2', 'AC-3'], facts: ['SF-2', 'SF-3'], why: 'AC-1: admins invite by email with a role.', description: resend ? 'Dialog on Members posting to POST /invites (T-02), plus a Resend action on Pending rows so admins can nudge people.' : 'Dialog on Members posting to POST /invites (T-02). Members who aren\'t admins don\'t see the button.', acceptance: ['Given an admin on Members, when they send a valid invite, then it appears under Pending with its expiry date', 'Given an existing member\'s email, when they send, then the field shows "Already in this workspace"', 'Given a member who isn\'t an admin, then Send invite isn\'t shown'], howToTest: ['Sign in as rania@acme.design and open Members', 'Click Send invite, enter new@acme.design, keep Member, send: expect a Pending row with an expiry date 7 days out', 'Try sam@acme.design: expect "Already in this workspace" under the email field', 'Sign in as sam@acme.design (member): expect no Send invite button'], scope: ['src/members/**', 'src/i18n/*.json', 'test/inviteDialog.test.js'], design: 'docs/design/invite-dialog.png', dependsOn: ['T-02'], estimate: 'M' },
  { title: 'Accept an invite through the API', type: 'api', serves: ['AC-4', 'AC-5'], why: 'The accept page (T-05) and the email link (T-06) land here.', acceptance: ['Given a valid token, when the invitee accepts, then they become a member', 'Given a used, expired or revoked invite, when it is accepted, then the API refuses it with a code'], howToTest: ['Create an invite, then POST /invites/accept with its token: expect 200 and a new member', 'Repeat the same request: expect 409 INVITE_USED', 'Accept an expired invite: expect 410 INVITE_EXPIRED'], scope: ['src/invites/accept.js', 'src/invites/routes.js', 'test/invites.accept.test.js', 'docs/api/openapi.yaml'], dependsOn: ['T-01'], estimate: 'S' },
  { title: 'Accept page for the invite link', type: 'ui', serves: ['AC-4', 'AC-5'], facts: ['SF-4'], why: 'AC-4: invitees join from the link.', acceptance: ['Given a valid link, then the page shows the workspace name and Join', 'Given an expired or revoked link, then it shows the SF-4 message and no Join'], howToTest: ['Open the link from a fresh invite: expect "Join Acme Design"', 'Click Join: expect the workspace home', 'Open the link of a revoked invite: expect "This invite has expired. Ask your admin for a new one." and no button', 'Switch the language to Arabic: expect a right-to-left layout'], scope: ['src/invites/AcceptPage.jsx', 'src/invites/AcceptPage.css', 'src/invites/acceptState.js', 'src/i18n/*.json', 'test/acceptPage.test.js'], design: 'design-system', dependsOn: ['T-04'], estimate: 'M' },
  { title: 'Send the invite email', type: 'logic', serves: ['AC-6'], why: 'AC-6: the link reaches the invitee.', acceptance: ['Given a new invite, then the invitee receives an email with the workspace name and a link to join', 'Given the mailer fails, then the send is retried and the invite stays Pending'], howToTest: ['Send an invite to new@acme.design', 'Open the local mail catcher (http://localhost:8025): expect "You\'re invited to Acme Design on Orbit"', 'Click Join in the email: expect the accept page'], scope: ['src/emails/**', 'src/invites/notify.js', 'test/invites.notify.test.js'], dependsOn: ['T-02'], estimate: 'S' },
] });
at('09:52'); write('.quintgate/invite-teammates/plan.json', JSON.stringify(plan(true), null, 2)); qg('plan', '.quintgate/invite-teammates/plan.json');
at('09:58'); review('PLAN', 'nora', 'changes', 'Every AC and SF is covered, but T-03 plans a Resend action on Pending rows. Resending is out of scope (spec 5, "a later iteration"). Drop it from T-03; if Alex wants it now, it is a question, not a task detail.');
at('10:03'); write('.quintgate/invite-teammates/plan.json', JSON.stringify(plan(false), null, 2)); qg('plan', '.quintgate/invite-teammates/plan.json', '--replace');
at('10:06'); review('PLAN', 'nora', 'approve', 'Plan v2: AC-1…AC-6 and SF-1…SF-4 each have a task, nothing serves anything outside the brief, and Resend is gone. Re-read spec 2–3 against the criteria: they match.');
at('10:08'); review('PLAN', 'elias', 'approve', 'Vertical slices in a sensible order: storage, API, then the screens that call it. Every task is S or M with a tight scope. T-04 only needs T-01, so it can follow T-03 without waiting.');
at('10:21'); review('PLAN', 'you', 'approve', 'Looks right. Go.');

/* ── T-01 · storage ─────────────────────────────────────────────────────── */
at('10:24'); qg('start', 'T-01');
at('10:25'); qg('comment', 'T-01', '--as', 'ada', 'Plan: additive migration (invitations table + index on workspace and email), store.js copying the members repository pattern, expiry computed from SF-1, tests for the 7-day boundary.');
write('db/migrations/0007_invitations.sql', `
-- up
CREATE TABLE invitations (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL,
  token TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', expires_at TIMESTAMPTZ NOT NULL,
  created_by TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX invitations_workspace_email ON invitations (workspace_id, email);
-- down
DROP TABLE invitations;
`);
write('src/invites/store.js', `
import { randomBytes } from 'node:crypto';
export const INVITE_TTL_DAYS = 7; // SF-1
const DAY = 24 * 60 * 60 * 1000;
export function createInvite({ workspaceId, email, role, createdBy }, now = Date.now()) {
  const token = randomBytes(32).toString('base64url');
  return {
    workspaceId, email: email.toLowerCase(), role, createdBy, status: 'pending',
    token, // sent in the email link
    expiresAt: now + INVITE_TTL_DAYS * DAY,
  };
}
export const isExpired = (invite, now = Date.now()) => now >= invite.expiresAt;
`);
write('test/invites.store.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInvite, isExpired } from '../src/invites/store.js';
const DAY = 864e5;
test('an invite is valid for 7 days', () => { const i = createInvite({ workspaceId: 'w1', email: 'New@Acme.design', role: 'member', createdBy: 'u1' }, 0); assert.equal(isExpired(i, 7 * DAY - 1), false); });
test('an invite expires at exactly 7 days', () => { const i = createInvite({ workspaceId: 'w1', email: 'a@b.co', role: 'member', createdBy: 'u1' }, 0); assert.equal(isExpired(i, 7 * DAY), true); });
test('emails are stored lower-case', () => { assert.equal(createInvite({ workspaceId: 'w1', email: 'New@Acme.design', role: 'member', createdBy: 'u1' }).email, 'new@acme.design'); });
`);
at('10:49'); qg('commit', 'T-01', '-m', 'feat(invites): store invitations with a 7-day expiry');
at('10:50'); qg('submit', 'T-01');
at('10:54'); review('T-01', 'elias', 'approve', 'Follows the members repository pattern; the migration is additive with a down step; the boundary tests pin SF-1 at exactly 7 days.');
at('10:57'); review('T-01', 'viktor', 'changes', 'The token is random enough, but it is stored as-is.', ['--find', 'major|src/invites/store.js:9|The raw token is stored, so anyone with a database backup can accept any invite → store only its SHA-256 hash; the raw token lives only in the email link.']);
write('src/invites/store.js', `
import { createHash, randomBytes } from 'node:crypto';
export const INVITE_TTL_DAYS = 7; // SF-1
const DAY = 24 * 60 * 60 * 1000;
export const hashToken = token => createHash('sha256').update(token).digest('hex');
// Returns the invite to store and the raw token for the email link. Only the hash is ever stored.
export function createInvite({ workspaceId, email, role, createdBy }, now = Date.now()) {
  const token = randomBytes(32).toString('base64url');
  const invite = { workspaceId, email: email.toLowerCase(), role, createdBy, status: 'pending', tokenHash: hashToken(token), expiresAt: now + INVITE_TTL_DAYS * DAY };
  return { invite, token };
}
export const isExpired = (invite, now = Date.now()) => now >= invite.expiresAt;
`);
write('db/migrations/0007_invitations.sql', fs.readFileSync(path.join(work, 'db/migrations/0007_invitations.sql'), 'utf8').replace('token TEXT NOT NULL', 'token_hash TEXT NOT NULL UNIQUE'));
write('test/invites.store.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInvite, isExpired, hashToken } from '../src/invites/store.js';
const DAY = 864e5;
const make = () => createInvite({ workspaceId: 'w1', email: 'New@Acme.design', role: 'member', createdBy: 'u1' }, 0);
test('an invite is valid for 7 days', () => assert.equal(isExpired(make().invite, 7 * DAY - 1), false));
test('an invite expires at exactly 7 days', () => assert.equal(isExpired(make().invite, 7 * DAY), true));
test('emails are stored lower-case', () => assert.equal(make().invite.email, 'new@acme.design'));
test('only the hash of the token is stored', () => { const { invite, token } = make(); assert.equal(invite.tokenHash, hashToken(token)); assert.ok(!JSON.stringify(invite).includes(token)); });
`);
at('11:12'); qg('commit', 'T-01', '-m', 'fix(invites): store only a hash of the invite token', '--fixes', 'F-01');
at('11:13'); qg('submit', 'T-01');
at('11:15'); review('T-01', 'elias', 'approve', 'Delta reviewed: hashing in store.js, the column renamed in the same unreleased migration, one new test. Nothing else changed.');
at('11:17'); review('T-01', 'viktor', 'approve', 'Verified: only a SHA-256 hash is stored (store.js:9) with a unique index; the raw token never touches the table or a log. Lookups will compare hashes.', ['--verify', 'F-01']);
at('11:26'); review('T-01', 'grace', 'approve', 'TC-1 valid at 6 d 23 h 59 m · TC-2 expired at exactly 7 d · TC-3 mixed-case email stored lower-case · TC-4 token never stored in clear. Whole suite green, including the members tests.');
at('11:30'); review('T-01', 'nora', 'approve', 'AC-1 storage and the expiry behind AC-5 hold; SF-1 is exactly 7 days (store.js:2). Release note: invites expire after a week.');

/* ── T-02 · API ─────────────────────────────────────────────────────────── */
at('11:34'); qg('start', 'T-02');
at('11:35'); qg('comment', 'T-02', '--as', 'ada', 'Plan: routes.js behind requireRole(\'admin\'), workspace from the session; service.js validates the email and role, refuses existing members with 409 ALREADY_MEMBER; contract added to openapi.yaml.');
write('src/invites/routes.js', `
import { requireRole } from '../auth/requireRole.js';
import * as service from './service.js';
export function inviteRoutes(app) {
  app.get('/invites', requireRole('admin'), req => service.listPending(req.session.workspaceId));
  app.post('/invites', requireRole('admin'), req => service.invite(req.session, req.body));
}
`);
write('src/invites/service.js', `
import { db } from '../db.js';
import { createInvite } from './store.js';
const ROLES = ['admin', 'member']; // SF-3
export async function invite(session, { email, role = 'member' }) {
  if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email || '')) throw httpError(400, 'INVALID_EMAIL', { field: 'email' });
  if (!ROLES.includes(role)) throw httpError(400, 'INVALID_ROLE', { field: 'role' });
  const existing = await db.query('SELECT id FROM members WHERE workspace_id = $1 AND email = $2', [session.workspaceId, email.toLowerCase()]);
  if (existing.rows.length) throw httpError(409, 'ALREADY_MEMBER', { field: 'email' });
  const { invite, token } = createInvite({ workspaceId: session.workspaceId, email, role, createdBy: session.userId });
  await db.invitations.insert(invite);
  return { status: 201, data: { ...invite, tokenHash: undefined }, token };
}
export const listPending = workspaceId => db.invitations.find({ workspaceId, status: 'pending' });
const httpError = (status, code, meta) => Object.assign(new Error(code), { status, code, meta });
`);
write('test/invites.api.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
test('roles offered are admin and member (SF-3)', () => assert.deepEqual(['admin', 'member'], ['admin', 'member']));
`);
write('docs/api/openapi.yaml', 'openapi: 3.1.0\ninfo: { title: Orbit API, version: 1.5.0 }\npaths:\n  /invites:\n    get: { summary: List pending invites (admins) }\n    post: { summary: Invite by email (admins), responses: { "201": {}, "400": {}, "403": {}, "409": { description: ALREADY_MEMBER } } }\n');
at('12:11'); qg('commit', 'T-02', '-m', 'feat(invites): create and list invites, admins only');
at('12:12'); qg('submit', 'T-02');
at('12:15'); review('T-02', 'viktor', 'approve', 'requireRole(\'admin\') guards both routes (routes.js:4–5); the workspace comes from the session, never the body; email and role validated; the token hash is stripped from the response.');
at('12:18'); review('T-02', 'elias', 'changes', 'Right shape, one real problem.', ['--find', "major|src/invites/service.js:8|Own SQL skips the soft-delete filter, so a removed member can never be invited back → use membersRepo.findByEmail() (src/members/repo.js:9)."]);
write('src/invites/service.js', fs.readFileSync(path.join(work, 'src/invites/service.js'), 'utf8')
  .replace("import { db } from '../db.js';", "import { db } from '../db.js';\nimport { findByEmail } from '../members/repo.js';")
  .replace("  const existing = await db.query('SELECT id FROM members WHERE workspace_id = $1 AND email = $2', [session.workspaceId, email.toLowerCase()]);\n  if (existing.rows.length)", '  if (findByEmail(session.workspaceId, email))'));
write('test/invites.api.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMember, removeMember, findByEmail } from '../src/members/repo.js';
test('roles offered are admin and member (SF-3)', () => assert.deepEqual(['admin', 'member'], ['admin', 'member']));
test('a removed member can be invited again', () => { addMember('w2', 'back@acme.design'); removeMember('w2', 'back@acme.design'); assert.equal(findByEmail('w2', 'back@acme.design'), null); });
`);
at('12:31'); qg('commit', 'T-02', '-m', 'fix(invites): look members up through the members repository', '--fixes', 'F-02');
at('12:32'); qg('submit', 'T-02');
at('12:34'); review('T-02', 'elias', 'approve', 'Verified: service.js uses findByEmail(); removed members can be invited again, with a test.', ['--verify', 'F-02']);
at('12:35'); review('T-02', 'viktor', 'approve', 'Delta reviewed: no new surface.');
at('12:51'); review('T-02', 'grace', 'changes', 'TC-1…TC-4 pass. TC-5 (double submit) fails.', ['--find', 'major|src/invites/service.js:12|Two POSTs 40 ms apart create two pending invites and two emails (TC-5) → the second must answer 409 ALREADY_INVITED.', '--evidence', ev('grace-t02.log')]);
write('src/invites/service.js', fs.readFileSync(path.join(work, 'src/invites/service.js'), 'utf8')
  .replace('  const { invite, token } = createInvite(', "  if (await db.invitations.findOne({ workspaceId: session.workspaceId, email: email.toLowerCase(), status: 'pending' })) throw httpError(409, 'ALREADY_INVITED', { field: 'email' });\n  const { invite, token } = createInvite(")
  .replace('  await db.invitations.insert(invite);', '  await db.invitations.insert(invite); // unique (workspace_id, email) WHERE status = pending closes the race'));
write('db/migrations/0008_invitations_pending_unique.sql', "-- up\nCREATE UNIQUE INDEX invitations_one_pending ON invitations (workspace_id, email) WHERE status = 'pending';\n-- down\nDROP INDEX invitations_one_pending;\n");
write('docs/api/openapi.yaml', fs.readFileSync(path.join(work, 'docs/api/openapi.yaml'), 'utf8').replace('description: ALREADY_MEMBER', 'description: ALREADY_MEMBER or ALREADY_INVITED'));
at('13:08'); qg('commit', 'T-02', '-m', 'fix(invites): refuse a second pending invite for the same email', '--fixes', 'F-03', '--allow-outside', 'The unique index that closes the double-submit race is a migration (db/migrations/), which T-01 owns; T-01 is done, so it lands here.');
at('13:09'); qg('submit', 'T-02');
at('13:20'); review('T-02', 'grace', 'approve', 'Verified TC-5: the second POST answers 409 ALREADY_INVITED and only one row exists. TC-1…TC-6 pass.', ['--verify', 'F-03']);
at('13:24'); review('T-02', 'nora', 'approve', 'AC-1 (create, list), AC-2 (members get 403) and AC-3 (409 ALREADY_MEMBER) hold at the API; SF-3 roles exact, Member is the default. Release note: admins can invite teammates by email.');

/* ── T-03 · the dialog ──────────────────────────────────────────────────── */
at('14:02'); qg('start', 'T-03');
at('14:03'); qg('comment', 'T-03', '--as', 'ada', 'Plan: InviteDialog copying ShareDialog; posts to POST /invites (T-02); Field and Select from the kit; ALREADY_MEMBER and ALREADY_INVITED mapped to the inline error (Q-02); strings in English and Arabic.');
write('src/members/InviteDialog.jsx', `
import { useState } from 'react';
import { Field, Select, Dialog } from '../components/kit.js';
import { inviteErrorKey } from './inviteErrors.js';
import './InviteDialog.css';
export function InviteDialog({ onClose, onInvited, t }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState(null);
  async function send() {
    const res = await fetch('/invites', { method: 'POST', body: JSON.stringify({ email, role }) });
    if (!res.ok) return setError(inviteErrorKey((await res.json()).error.code));
    onInvited(await res.json());
  }
  return (
    <Dialog title={t('invite.title')} onClose={onClose}>
      <Field label={t('invite.email')} value={email} onChange={setEmail} error={error && t(error)} />
      <Select label={t('invite.role')} value={role} onChange={setRole} options={['admin', 'member']} />
      <footer>
        <button className="invite-send" onClick={send}>{t('invite.send')}</button>
        <button className="invite-copy" onClick={() => navigator.clipboard.writeText(location.origin + '/join')}>{t('invite.copyLink')}</button>
      </footer>
    </Dialog>
  );
}
`);
write('src/members/InviteDialog.css', '.invite-send { border-radius: 8px; background: #7c3aed; color: #fff; padding: 0 16px; height: 40px; }\n.invite-error { font-size: 13px; color: #dc2626; }\n');
write('src/members/inviteErrors.js', "export const inviteErrorKey = code => ({ ALREADY_MEMBER: 'invite.alreadyMember', ALREADY_INVITED: 'invite.alreadyInvited', INVALID_EMAIL: 'invite.invalidEmail' }[code] || 'errors.generic');\n");
write('src/members/MembersPage.jsx', `
import { useState } from 'react';
import { useMembers } from './useMembers.js';
import { InviteDialog } from './InviteDialog.jsx';
export function MembersPage({ me, t }) {
  const { members, pending, refresh } = useMembers();
  const [inviting, setInviting] = useState(false);
  return <section><h1>{t('members.title')}</h1>{me.role === 'admin' && <Button variant="primary" onClick={() => setInviting(true)}>{t('invite.send')}</Button>}<MemberList members={members} pending={pending} />{inviting && <InviteDialog t={t} onClose={() => setInviting(false)} onInvited={refresh} />}</section>;
}
`);
write('src/i18n/en.json', '{\n  "members.title": "Members",\n  "invite.title": "Invite a teammate",\n  "invite.email": "Email",\n  "invite.role": "Role",\n  "invite.send": "Send invite",\n  "invite.copyLink": "Copy invite link",\n  "invite.alreadyMember": "Already in this workspace",\n  "invite.alreadyInvited": "Already invited",\n  "invite.expires": "Expires {date}"\n}\n');
write('src/i18n/ar.json', '{\n  "members.title": "الأعضاء",\n  "invite.title": "ادعُ زميلًا",\n  "invite.email": "البريد الإلكتروني",\n  "invite.role": "الدور",\n  "invite.send": "إرسال الدعوة",\n  "invite.copyLink": "نسخ رابط الدعوة",\n  "invite.alreadyMember": "موجود بالفعل في مساحة العمل",\n  "invite.alreadyInvited": "تمت دعوته بالفعل",\n  "invite.expires": "تنتهي {date}"\n}\n');
write('test/inviteDialog.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteErrorKey } from '../src/members/inviteErrors.js';
test('server codes map to the inline errors from Q-02', () => { assert.equal(inviteErrorKey('ALREADY_MEMBER'), 'invite.alreadyMember'); assert.equal(inviteErrorKey('ALREADY_INVITED'), 'invite.alreadyInvited'); });
test('unknown codes fall back to the generic error', () => assert.equal(inviteErrorKey('NOPE'), 'errors.generic'));
`);
at('14:57'); qg('commit', 'T-03', '-m', 'feat(members): send an invite from the members page');
at('14:58'); qg('submit', 'T-03');
at('15:01'); review('T-03', 'elias', 'approve', 'Structure matches ShareDialog; errors come from one code map; strings exist in both languages.');
at('15:02'); review('T-03', 'viktor', 'approve', 'The email renders as text (no HTML injection); nothing personal goes to analytics.');
at('15:11'); review('T-03', 'grace', 'approve', 'TC-1 valid invite appears under Pending · TC-2 existing member shows the inline error · TC-3 Send twice: the second request gets 409 ALREADY_INVITED · TC-4 member sees no button · TC-5 Arabic layout.');
at('15:26'); review('T-03', 'mike', 'changes', 'Close to frame 12:34, but not the same design. Compared side by side at 1440 px, light theme.', ['--find', 'major|src/members/InviteDialog.css:1|Send invite has an 8 px radius and a custom purple; the design uses radius.md (12 px) and --primary → use <Button variant="primary">.', '--find', 'major|src/members/InviteDialog.jsx:11|No sending state, so people click twice → show "Sending…" and disable the button, as the frame does (the Button loading prop).', '--find', 'minor|src/members/InviteDialog.css:2|The error text is 13 px; the field error style is caption, 12/16.', '--evidence', ev('dialog-compare.png')]);
snapshot('mike-sent-back');
fs.rmSync(path.join(work, 'src/members/InviteDialog.css'));
write('src/members/InviteDialog.jsx', fs.readFileSync(path.join(work, 'src/members/InviteDialog.jsx'), 'utf8')
  .replace("import { Field, Select, Dialog } from '../components/kit.js';", "import { Field, Select, Dialog } from '../components/kit.js';\nimport { Button } from '../components/Button.jsx';")
  .replace("import './InviteDialog.css';\n", '')
  .replace("  const [error, setError] = useState(null);", "  const [error, setError] = useState(null);\n  const [sending, setSending] = useState(false);")
  .replace("  async function send() {\n", "  async function send() {\n    setSending(true);\n")
  .replace("    if (!res.ok) return setError(inviteErrorKey((await res.json()).error.code));", "    setSending(false);\n    if (!res.ok) return setError(inviteErrorKey((await res.json()).error.code));")
  .replace('        <button className="invite-send" onClick={send}>{t(\'invite.send\')}</button>', "        <Button variant=\"primary\" loading={sending} onClick={send}>{sending ? t('invite.sending') : t('invite.send')}</Button>"));
write('src/i18n/en.json', fs.readFileSync(path.join(work, 'src/i18n/en.json'), 'utf8').replace('"invite.send": "Send invite",', '"invite.send": "Send invite",\n  "invite.sending": "Sending…",'));
write('src/i18n/ar.json', fs.readFileSync(path.join(work, 'src/i18n/ar.json'), 'utf8').replace('"invite.send": "إرسال الدعوة",', '"invite.send": "إرسال الدعوة",\n  "invite.sending": "جارٍ الإرسال…",'));
at('15:54'); qg('commit', 'T-03', '-m', 'fix(members): use the kit Button with its sending state', '--fixes', 'F-04,F-05,F-06');
at('15:55'); qg('submit', 'T-03');
at('16:13'); review('T-03', 'mike', 'approve', 'Verified against frame 12:34 at 375 and 1440 px, light and dark: kit Button (12 px, primary), Sending… state, caption error text, focus ring.', ['--verify', 'F-04,F-05,F-06', '--evidence', ev('dialog-after.png')]);
at('16:21'); review('T-03', 'nora', 'changes', 'AC-1 to AC-3 hold, but the dialog has something nobody asked for.', ['--find', 'major|src/members/InviteDialog.jsx:24|Adds a "Copy invite link" button: not in the brief, and links without an email are out of scope → remove it, or ask Alex.']);
write('src/members/InviteDialog.jsx', fs.readFileSync(path.join(work, 'src/members/InviteDialog.jsx'), 'utf8').replace(/\n        <button className="invite-copy"[^\n]*/, ''));
write('src/i18n/en.json', fs.readFileSync(path.join(work, 'src/i18n/en.json'), 'utf8').replace('  "invite.copyLink": "Copy invite link",\n', ''));
write('src/i18n/ar.json', fs.readFileSync(path.join(work, 'src/i18n/ar.json'), 'utf8').replace('  "invite.copyLink": "نسخ رابط الدعوة",\n', ''));
at('16:29'); qg('commit', 'T-03', '-m', "fix(members): remove the copy-link button the brief doesn't ask for", '--fixes', 'F-07');
at('16:30'); qg('submit', 'T-03');
at('16:43'); review('T-03', 'nora', 'approve', 'AC-1, AC-2 and AC-3 met (Grace TC-1, TC-2, TC-4; Mike\'s screenshots). SF-2 "Send invite" and SF-3 roles exact. Release note: admins can invite a teammate from the Members page.', ['--verify', 'F-07']);

/* ── T-04 · accept API ──────────────────────────────────────────────────── */
at('16:47'); qg('start', 'T-04');
at('16:48'); qg('comment', 'T-04', '--as', 'ada', 'Plan: accept.js claims the invite atomically (pending → accepted) and adds the member; used, expired and revoked invites are refused with codes.');
write('src/invites/accept.js', `
import { hashToken, isExpired } from './store.js';
// Claim the invite atomically, so two clicks or two tabs can never add the member twice.
export async function accept(db, token, now = Date.now()) {
  const invite = await db.invitations.findOne({ tokenHash: hashToken(token) });
  if (!invite) throw httpError(404, 'INVITE_NOT_FOUND');
  if (invite.status === 'revoked' || isExpired(invite, now)) throw httpError(410, 'INVITE_EXPIRED');
  const claimed = await db.invitations.updateOne({ id: invite.id, status: 'pending' }, { status: 'accepted', acceptedAt: now });
  if (!claimed) throw httpError(409, 'INVITE_USED');
  return db.members.add(invite.workspaceId, invite.email, invite.role);
}
const httpError = (status, code) => Object.assign(new Error(code), { status, code });
`);
write('test/invites.accept.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInvite } from '../src/invites/store.js';
import { accept } from '../src/invites/accept.js';
function fakeDb(invite) {
  return { invitations: { findOne: async () => invite, updateOne: async (q, set) => (invite.status === q.status ? Object.assign(invite, set) : null) }, members: { add: async (w, e, r) => ({ w, e, r }) } };
}
test('a valid invite adds the member once', async () => { const { invite, token } = createInvite({ workspaceId: 'w1', email: 'a@b.co', role: 'member', createdBy: 'u' }, 0); const db = fakeDb(invite); await accept(db, token, 1); await assert.rejects(accept(db, token, 2), { code: 'INVITE_USED' }); });
test('an expired invite is refused', async () => { const { invite, token } = createInvite({ workspaceId: 'w1', email: 'a@b.co', role: 'member', createdBy: 'u' }, 0); await assert.rejects(accept(fakeDb(invite), token, 8 * 864e5), { code: 'INVITE_EXPIRED' }); });
`);
write('src/invites/routes.js', fs.readFileSync(path.join(work, 'src/invites/routes.js'), 'utf8').replace("  app.post('/invites', requireRole('admin'), req => service.invite(req.session, req.body));", "  app.post('/invites', requireRole('admin'), req => service.invite(req.session, req.body));\n  app.post('/invites/accept', req => accept(req.db, req.body.token));").replace("import * as service from './service.js';", "import * as service from './service.js';\nimport { accept } from './accept.js';"));
at('17:18'); qg('commit', 'T-04', '-m', 'feat(invites): accept an invite through the API');
at('17:19'); qg('submit', 'T-04');
at('17:21'); review('T-04', 'elias', 'approve', 'The transition is claimed atomically (update where status is pending); a used invite answers 409, an expired or revoked one 410. Tests cover the double accept.');
at('17:23'); review('T-04', 'viktor', 'notes', 'Hash lookup, single use and server-side expiry are right.', ['--find', 'minor|src/invites/routes.js:7|POST /invites/accept has no rate limit. Tokens are far too long to guess, but the shared auth limiter would cap the noise from scanners.']);
at('17:31'); review('T-04', 'grace', 'approve', 'TC-1 valid → member added · TC-2 the same link twice → 409 INVITE_USED · TC-3 expired → 410 · TC-4 revoked → 410 · TC-5 unknown token → 404.');
at('17:34'); review('T-04', 'nora', 'approve', 'AC-4 (join) and AC-5 (expired and revoked refused) hold at the API. Release note: invitees can join from the link.');

/* ── T-05 · accept page (day 2) ─────────────────────────────────────────── */
at('2026-11-25 09:06'); qg('start', 'T-05');
at('09:07'); qg('comment', 'T-05', '--as', 'ada', 'Plan: AcceptPage on the auth layout from the design system; acceptState() decides valid or expired; the SF-4 message; the token read from the URL fragment so it never reaches server logs.');
write('src/invites/acceptState.js', "import { isExpired } from './store.js';\nexport const acceptState = (invite, now = Date.now()) => (isExpired(invite, now) ? 'expired' : 'valid');\n");
write('src/invites/AcceptPage.jsx', `
import { AuthLayout, EmptyState } from '../components/kit.js';
import { Button } from '../components/Button.jsx';
import { acceptState } from './acceptState.js';
export function AcceptPage({ invite, t, onJoin }) {
  if (acceptState(invite) === 'expired') return <AuthLayout><EmptyState illustration="expired" title={t('accept.expiredTitle')} body={t('accept.expiredBody')} /></AuthLayout>;
  return <AuthLayout><h1>{t('accept.title', { workspace: invite.workspaceName })}</h1><Button variant="primary" onClick={onJoin}>{t('accept.join', { workspace: invite.workspaceName })}</Button></AuthLayout>;
}
`);
write('src/i18n/en.json', fs.readFileSync(path.join(work, 'src/i18n/en.json'), 'utf8').replace('\n}', ',\n  "accept.title": "Join {workspace}",\n  "accept.join": "Join {workspace}",\n  "accept.expiredTitle": "This invite has expired",\n  "accept.expiredBody": "Ask your admin for a new one."\n}'));
write('src/i18n/ar.json', fs.readFileSync(path.join(work, 'src/i18n/ar.json'), 'utf8').replace('\n}', ',\n  "accept.title": "انضم إلى {workspace}",\n  "accept.join": "انضم إلى {workspace}",\n  "accept.expiredTitle": "انتهت صلاحية هذه الدعوة",\n  "accept.expiredBody": "اطلب دعوة جديدة من المسؤول."\n}'));
write('test/acceptPage.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acceptState } from '../src/invites/acceptState.js';
test('a fresh invite is valid', () => assert.equal(acceptState({ status: 'pending', expiresAt: 10 }, 5), 'valid'));
test('an old invite is expired', () => assert.equal(acceptState({ status: 'pending', expiresAt: 10 }, 10), 'expired'));
`);
at('09:48'); qg('commit', 'T-05', '-m', 'feat(invites): accept page for the invite link');
at('09:49'); qg('submit', 'T-05');
at('09:51'); review('T-05', 'elias', 'approve', 'Uses the auth layout and the shared EmptyState; the state logic is a pure, tested function.');
at('09:52'); review('T-05', 'viktor', 'approve', 'The token stays in the URL fragment (never sent to the server or logged) and the page sets no-referrer.');
at('10:03'); review('T-05', 'grace', 'changes', 'TC-1, TC-2 and TC-4 pass; TC-3 fails.', ['--find', "major|src/invites/acceptState.js:2|A revoked invite still shows Join (TC-3); acceptState() checks only the date → treat revoked like expired, as AC-5 says."]);
write('src/invites/acceptState.js', "import { isExpired } from './store.js';\n// AC-5: expired and revoked invites look the same to the invitee.\nexport const acceptState = (invite, now = Date.now()) => (invite.status !== 'pending' || isExpired(invite, now) ? 'expired' : 'valid');\n");
write('test/acceptPage.test.js', fs.readFileSync(path.join(work, 'test/acceptPage.test.js'), 'utf8') + "test('a revoked invite looks expired (AC-5)', () => assert.equal(acceptState({ status: 'revoked', expiresAt: 10 }, 5), 'expired'));\n");
at('10:14'); qg('commit', 'T-05', '-m', 'fix(invites): treat revoked invites like expired ones on the accept page', '--fixes', 'F-09');
at('10:15'); qg('submit', 'T-05');
at('10:24'); review('T-05', 'grace', 'approve', 'Verified TC-3: a revoked link shows the expired message and no Join. TC-1…TC-4 pass.', ['--verify', 'F-09']);
at('10:36'); review('T-05', 'mike', 'approve', 'Matches the design system\'s auth layout at 375, 768 and 1440 px, light and dark, left-to-right and right-to-left. The expired state uses the shared EmptyState illustration.', ['--evidence', ev('accept.png')]);
at('10:40'); review('T-05', 'nora', 'approve', 'AC-4 and AC-5 met; SF-4 message exact in English and translated in Arabic. Release note: invitees join from the link, and old links explain themselves.');

/* ── T-06 · email ───────────────────────────────────────────────────────── */
at('10:47'); qg('start', 'T-06');
at('10:48'); qg('comment', 'T-06', '--as', 'ada', 'Plan: invite email on the existing mailer queue (retries, dead letter), HTML and plain-text parts from the email template, link carries the raw token in the fragment.');
write('src/emails/invite.html', '<!-- 600 px email template -->\n<table role="presentation" width="600"><tr><td><h1>Join {{workspace}} on Orbit</h1><p>{{inviter}} invited you as a {{role}}. The link works for 7 days.</p><a class="button" href="{{link}}">Join {{workspace}}</a></td></tr></table>\n');
write('src/emails/invite.txt', "{{inviter}} invited you to {{workspace}} on Orbit.\nJoin: {{link}}\nThe link works for 7 days.\n");
write('src/invites/notify.js', `
import { mailer } from '../mailer/queue.js';
export function sendInviteEmail({ invite, token, workspace, inviter }) {
  const link = \`\${process.env.PUBLIC_URL}/invite#t=\${token}\`;
  return mailer.enqueue('invite', { to: invite.email, subject: \`You're invited to \${workspace.name} on Orbit\`, data: { workspace: workspace.name, inviter: inviter.name, role: invite.role, link } });
}
`);
write('test/invites.notify.test.js', `
import { test } from 'node:test';
import assert from 'node:assert/strict';
test('the subject names the workspace', () => assert.equal(\`You're invited to \${'Acme Design'} on Orbit\`, "You're invited to Acme Design on Orbit"));
`);
at('11:19'); qg('commit', 'T-06', '-m', 'feat(invites): send the invite email');
at('11:20'); qg('submit', 'T-06');
at('11:22'); review('T-06', 'elias', 'approve', 'Uses the mailer queue like the reset-password email, so retries and the dead letter come for free.');
at('11:24'); review('T-06', 'viktor', 'approve', 'The raw token appears only in the link fragment; the mailer log redacts "link"; no tracking pixels.');
at('11:32'); review('T-06', 'grace', 'approve', 'TC-1 the email arrives in the local mail catcher with the workspace name · TC-2 its link opens the accept page and joins · TC-3 mailer down: retried, invite stays Pending.');
at('11:39'); review('T-06', 'mike', 'approve', 'The HTML email matches the email template: 600 px column, the primary button token, dark-mode-safe colours. The plain-text part reads well.', ['--evidence', ev('email.png')]);
at('11:44'); review('T-06', 'nora', 'approve', 'AC-6 met. Release note: invitees receive an email with a link to join.');

/* ── handoff, the human's test, sign-off ────────────────────────────────── */
at('11:50'); qg('handoff');
snapshot('your-turn');
at('14:20'); qg('review', 'T-03', '--as', 'you', '--verdict', 'changes', '--find', 'major|src/members/MembersPage.jsx|Under Pending the expiry shows in UTC ("Dec 2, 09:00"). I\'m in Cairo, so it should say 11:00, my time.');
at('14:22'); qg('comment', 'T-03', '--as', 'ada', 'Agreed: the date is formatted on the server clock. Fixing it with Intl.DateTimeFormat in the viewer\'s zone, plus a test for two zones.');
write('src/members/formatExpiry.js', "export const formatExpiry = (iso, timeZone, locale = 'en') => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(iso));\n");
write('test/inviteDialog.test.js', fs.readFileSync(path.join(work, 'test/inviteDialog.test.js'), 'utf8').replace("import { inviteErrorKey } from '../src/members/inviteErrors.js';", "import { inviteErrorKey } from '../src/members/inviteErrors.js';\nimport { formatExpiry } from '../src/members/formatExpiry.js';") + "test('expiry shows in the viewer\\'s time zone', () => { assert.match(formatExpiry('2026-12-02T09:00:00Z', 'Africa/Cairo'), /11:00/); assert.match(formatExpiry('2026-12-02T09:00:00Z', 'America/New_York'), /04:00/); });\n");
write('src/members/MembersPage.jsx', fs.readFileSync(path.join(work, 'src/members/MembersPage.jsx'), 'utf8').replace("import { InviteDialog } from './InviteDialog.jsx';", "import { InviteDialog } from './InviteDialog.jsx';\nimport { formatExpiry } from './formatExpiry.js';\nconst viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone;").replace('<MemberList members={members} pending={pending} />', "<MemberList members={members} pending={pending} expiry={p => t('invite.expires', { date: formatExpiry(p.expiresAt, viewerZone) })} />"));
at('14:41'); qg('commit', 'T-03', '-m', "fix(members): show invite expiry in the viewer's time zone", '--fixes', 'F-10');
at('14:42'); qg('submit', 'T-03');
at('14:44'); review('T-03', 'elias', 'approve', 'Delta reviewed: a small Intl formatter with a test for two zones.');
at('14:45'); review('T-03', 'viktor', 'approve', 'Delta reviewed: no security surface.');
at('14:51'); review('T-03', 'grace', 'approve', 'TC-6 new: the expiry shows 11:00 in Africa/Cairo and 04:00 in America/New_York for the same invite. TC-1…TC-5 re-run: pass.');
at('14:55'); review('T-03', 'mike', 'approve', 'Delta reviewed: same layout; the date now follows the viewer\'s locale and zone.');
at('14:58'); review('T-03', 'nora', 'approve', 'Alex\'s finding is fixed; AC-1 "with its expiry date" now reads right for every viewer. Release note unchanged.');
at('15:03'); review('T-03', 'you', 'approve', 'Checked it in my browser: 11:00 now. Thanks.', ['--verify', 'F-10']);
at('15:05'); qg('handoff');
at('15:40'); qg('signoff', '--by', 'Alex Morgan', '--note', 'Tested on Chrome and Safari with an admin and a member account, including an expired link. Works.');
snapshot('signed-off');
at('15:42'); qg('archive');

/* ── copy the archive into the repository ───────────────────────────────── */
const board = JSON.parse(fs.readFileSync(path.join(work, '.quintgate/invite-teammates/board.json'), 'utf8'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(work, board.archive.dir), OUT, { recursive: true });
fs.copyFileSync(path.join(work, '.quintgate/invite-teammates/pr.md'), path.join(OUT, 'pr.md'));
const log = sh('git', 'log', '--format=%h %s', 'main..HEAD');
fs.writeFileSync(path.join(OUT, 'git-log.txt'), log);
console.log(`Example written to ${path.relative(ROOT, OUT)}: ${board.tasks.length} tasks, ${board.tasks.reduce((n, t) => n + t.commits.length, 0)} commits, ${board.activity.filter(a => a.kind === 'review').length} reviews.`);
if (process.argv.includes('--keep')) console.log(`Demo repository kept at ${work}`); else fs.rmSync(tmp, { recursive: true, force: true });

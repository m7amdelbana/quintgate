# Invite teammates

> Quintgate board · branch `feature/invite-teammates` from `main` · built by Claude Opus 5.5 in Claude Code · signed off by Alex Morgan on 2026-11-25

**[Open the interactive board →](index.html)** · it works offline: open the file in any browser.

| Tasks | Commits | Reviews | Sent back | Questions | Lead time |
|---|---|---|---|---|---|
| 6/6 | 13 | 46 | 8 | 2 | 30 h 42 min |

## Goal

Workspace admins invite teammates by email, so a new colleague can start working the same day without a support ticket.

**Users:** Workspace admin · Invited teammate

## Acceptance criteria → tasks

| | Requirement | Source | Tasks |
|---|---|---|---|
| **AC-1** | An admin enters an email and a role on Members and sends the invite → it appears under Pending with its expiry date. | spec 2.1 | [T-01](#t-01), [T-02](#t-02), [T-03](#t-03) |
| **AC-2** | A member who isn't an admin doesn't see Send invite, and the API refuses them. | spec 2.2 | [T-02](#t-02), [T-03](#t-03) |
| **AC-3** | Inviting someone who is already a member shows "Already in this workspace" under the email field. | spec 2.1, Q-02 | [T-02](#t-02), [T-03](#t-03) |
| **AC-4** | The invitee opens the link → sees the workspace name and Join, and lands on the workspace home after joining. | spec 3 | [T-04](#t-04), [T-05](#t-05) |
| **AC-5** | An expired or revoked link shows the expired message and no Join button. | spec 3.2 | [T-01](#t-01), [T-04](#t-04), [T-05](#t-05) |
| **AC-6** | The invitee receives an email with the workspace name and a link to join. | spec 2.4 | [T-06](#t-06) |

## Spec facts

| | Must be exactly | Source | Task |
|---|---|---|---|
| **SF-1** | Invites expire 7 days after they are sent. | Q-01 | T-01 |
| **SF-2** | The dialog's primary button says "Send invite". | design frame 12:34 | T-03 |
| **SF-3** | Roles offered: Admin and Member, Member preselected. | spec 2.1 | T-02, T-03 |
| **SF-4** | Expired message: "This invite has expired. Ask your admin for a new one." | spec 3.2 | T-05 |

## Out of scope

- Resending an invite (spec 5, a later iteration)
- Bulk CSV invites
- Invite links without an email address
- Changing a member's role

## Sources

- **spec** · Invites spec: docs/specs/invites.md
- **design** · Invite dialog, frame 12:34: docs/design/invite-dialog.png
- **api** · Orbit API: docs/api/openapi.yaml

## Questions and decisions

- **Q-01** (business, asked by Nora) The spec says invites expire "after a while" (2.3). How long should an invite link work?
  - **Alex Morgan:** 7 days. Same as most tools our customers use.
- **Q-02** (design, asked by Mike) The design has no error state for an email that is already a member. Use the inline field error from the sign-up form, or will you send a design?
  - **Alex Morgan:** Use the sign-up form's inline error. Copy: Already in this workspace.

## Tasks

### T-01

**Store invitations with a 7-day expiry** · DB · Done · sent back 1 time · serves AC-1, AC-5 · facts SF-1

_Why:_ Pending invites need a home; SF-1 sets their lifetime.

**Acceptance checks**

- Given a new invite, when it is saved, then it stores the email, the role, a token and an expiry 7 days later
- Given an invite 7 days old, when it is read, then it reports itself as expired

**How to test**

1. Run node --test test/*.test.js
2. Expect the expiry tests to pass at 6 days 23 hours (valid) and 7 days (expired)

**Scope:** `db/migrations/**`, `src/invites/store.js`, `test/invites.store.test.js`

**Commits**

- `49017b7` feat(invites): store invitations with a 7-day expiry [T-01] (+28 −0)
- `535c678` fix(invites): store only a hash of the invite token [T-01] (+12 −11)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ➖ no UI · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-01 | Viktor | major | src/invites/store.js:9 | The raw token is stored, so anyone with a database backup can accept any invite → store only its SHA-256 hash; the raw token lives only in the email link. | verified in `535c678` |

<details><summary><b>Conversation</b></summary>

- 2026-11-24 10:25 · **Ada** (Developer)
  > Plan: additive migration (invitations table + index on workspace and email), store.js copying the members repository pattern, expiry computed from SF-1, tests for the 7-day boundary.
- 2026-11-24 10:49 · **Ada** (Developer) committed `49017b7` feat(invites): store invitations with a 7-day expiry [T-01]
- 2026-11-24 10:50 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 5/5 passed
  - evidence: [01-T-01-check.log](evidence/01-T-01-check.log)
- 2026-11-24 10:54 · **Elias** (Engineering Manager) · ✅ approved
  > Follows the members repository pattern; the migration is additive with a down step; the boundary tests pin SF-1 at exactly 7 days.
- 2026-11-24 10:57 · **Viktor** (Security Engineer) · 🔴 changes requested
  > The token is random enough, but it is stored as-is.
  - raised F-01
- 2026-11-24 11:12 · **Ada** (Developer) committed `535c678` fix(invites): store only a hash of the invite token [T-01]
- 2026-11-24 11:13 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 6/6 passed
  - evidence: [02-T-01-check.log](evidence/02-T-01-check.log)
- 2026-11-24 11:15 · **Elias** (Engineering Manager) · ✅ approved
  > Delta reviewed: hashing in store.js, the column renamed in the same unreleased migration, one new test. Nothing else changed.
- 2026-11-24 11:17 · **Viktor** (Security Engineer) · ✅ approved
  > Verified: only a SHA-256 hash is stored (store.js:9) with a unique index; the raw token never touches the table or a log. Lookups will compare hashes.
  - verified F-01
- 2026-11-24 11:26 · **Grace** (QA Engineer) · ✅ approved
  > TC-1 valid at 6 d 23 h 59 m · TC-2 expired at exactly 7 d · TC-3 mixed-case email stored lower-case · TC-4 token never stored in clear. Whole suite green, including the members tests.
- 2026-11-24 11:30 · **Nora** (Product Owner) · ✅ approved
  > AC-1 storage and the expiry behind AC-5 hold; SF-1 is exactly 7 days (store.js:2). Release note: invites expire after a week.

</details>

### T-02

**Create and list invites through the API, admins only** · API · Done · sent back 2 times · serves AC-1, AC-2, AC-3 · facts SF-3

_Why:_ The dialog (T-03) posts here; admins see Pending from here.

**Acceptance checks**

- Given an admin, when they POST /invites with an email and a role, then they get 201 and the invite
- Given a member, when they POST /invites, then they get 403 FORBIDDEN
- Given an existing member's email, when an admin invites it, then they get 409 ALREADY_MEMBER

**How to test**

1. Start the API: npm run dev
2. POST /invites as rania@acme.design (admin) with {"email":"new@acme.design","role":"member"} and expect 201
3. Repeat as sam@acme.design (member) and expect 403 FORBIDDEN

**Scope:** `src/invites/routes.js`, `src/invites/service.js`, `test/invites.api.test.js`, `docs/api/openapi.yaml`

**Commits**

- `96e8e40` feat(invites): create and list invites, admins only [T-02] (+28 −2)
- `6a2dedb` fix(invites): look members up through the members repository [T-02] (+4 −2)
- `bcbae37` fix(invites): refuse a second pending invite for the same email [T-02] (+7 −2)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ➖ no UI · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-02 | Elias | major | src/invites/service.js:8 | Own SQL skips the soft-delete filter, so a removed member can never be invited back → use membersRepo.findByEmail() (src/members/repo.js:9). | verified in `6a2dedb` |
| F-03 | Grace | major | src/invites/service.js:12 | Two POSTs 40 ms apart create two pending invites and two emails (TC-5) → the second must answer 409 ALREADY_INVITED. | verified in `bcbae37` |

<details><summary><b>Conversation</b></summary>

- 2026-11-24 11:35 · **Ada** (Developer)
  > Plan: routes.js behind requireRole('admin'), workspace from the session; service.js validates the email and role, refuses existing members with 409 ALREADY_MEMBER; contract added to openapi.yaml.
- 2026-11-24 12:11 · **Ada** (Developer) committed `96e8e40` feat(invites): create and list invites, admins only [T-02]
- 2026-11-24 12:12 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 7/7 passed
  - evidence: [03-T-02-check.log](evidence/03-T-02-check.log)
- 2026-11-24 12:15 · **Viktor** (Security Engineer) · ✅ approved
  > requireRole('admin') guards both routes (routes.js:4–5); the workspace comes from the session, never the body; email and role validated; the token hash is stripped from the response.
- 2026-11-24 12:18 · **Elias** (Engineering Manager) · 🔴 changes requested
  > Right shape, one real problem.
  - raised F-02
- 2026-11-24 12:31 · **Ada** (Developer) committed `6a2dedb` fix(invites): look members up through the members repository [T-02]
- 2026-11-24 12:32 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 8/8 passed
  - evidence: [04-T-02-check.log](evidence/04-T-02-check.log)
- 2026-11-24 12:34 · **Elias** (Engineering Manager) · ✅ approved
  > Verified: service.js uses findByEmail(); removed members can be invited again, with a test.
  - verified F-02
- 2026-11-24 12:35 · **Viktor** (Security Engineer) · ✅ approved
  > Delta reviewed: no new surface.
- 2026-11-24 12:51 · **Grace** (QA Engineer) · 🔴 changes requested
  > TC-1…TC-4 pass. TC-5 (double submit) fails.
  - raised F-03
  - evidence: [T-02-grace-05-grace-t02.log](evidence/T-02-grace-05-grace-t02.log)
- 2026-11-24 13:08 · **Ada** (Developer) committed `bcbae37` fix(invites): refuse a second pending invite for the same email [T-02]
- 2026-11-24 13:09 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 8/8 passed
  - evidence: [06-T-02-check.log](evidence/06-T-02-check.log)
- 2026-11-24 13:20 · **Grace** (QA Engineer) · ✅ approved
  > Verified TC-5: the second POST answers 409 ALREADY_INVITED and only one row exists. TC-1…TC-6 pass.
  - verified F-03
- 2026-11-24 13:24 · **Nora** (Product Owner) · ✅ approved
  > AC-1 (create, list), AC-2 (members get 403) and AC-3 (409 ALREADY_MEMBER) hold at the API; SF-3 roles exact, Member is the default. Release note: admins can invite teammates by email.

</details>

### T-03

**Send an invite from the Members page** · UI · Done · sent back 3 times · serves AC-1, AC-2, AC-3 · facts SF-2, SF-3

_Why:_ AC-1: admins invite by email with a role.

Dialog on Members posting to POST /invites (T-02). Members who aren't admins don't see the button.

**Acceptance checks**

- Given an admin on Members, when they send a valid invite, then it appears under Pending with its expiry date
- Given an existing member's email, when they send, then the field shows "Already in this workspace"
- Given a member who isn't an admin, then Send invite isn't shown

**How to test**

1. Sign in as rania@acme.design and open Members
2. Click Send invite, enter new@acme.design, keep Member, send: expect a Pending row with an expiry date 7 days out
3. Try sam@acme.design: expect "Already in this workspace" under the email field
4. Sign in as sam@acme.design (member): expect no Send invite button

**Scope:** `src/members/**`, `src/i18n/*.json`, `test/inviteDialog.test.js` · **Design:** design/T-03-invite-dialog.png

**Commits**

- `25aead5` feat(members): send an invite from the members page [T-03] (+56 −5)
- `dc0b381` fix(members): use the kit Button with its sending state [T-03] (+7 −4)
- `5f5af57` fix(members): remove the copy-link button the brief doesn't ask for [T-03] (+0 −3)
- `58dcc2e` fix(members): show invite expiry in the viewer's time zone [T-03] (+6 −1)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-04 | Mike | major | src/members/InviteDialog.css:1 | Send invite has an 8 px radius and a custom purple; the design uses radius.md (12 px) and --primary → use <Button variant="primary">. | verified in `dc0b381` |
| F-05 | Mike | major | src/members/InviteDialog.jsx:11 | No sending state, so people click twice → show "Sending…" and disable the button, as the frame does (the Button loading prop). | verified in `dc0b381` |
| F-06 | Mike | minor | src/members/InviteDialog.css:2 | The error text is 13 px; the field error style is caption, 12/16. | verified in `dc0b381` |
| F-07 | Nora | major | src/members/InviteDialog.jsx:24 | Adds a "Copy invite link" button: not in the brief, and links without an email are out of scope → remove it, or ask Alex. | verified in `5f5af57` |
| F-10 | Alex Morgan | major | src/members/MembersPage.jsx | Under Pending the expiry shows in UTC ("Dec 2, 09:00"). I'm in Cairo, so it should say 11:00, my time. | verified in `58dcc2e` |

<details><summary><b>Conversation</b></summary>

- 2026-11-24 14:03 · **Ada** (Developer)
  > Plan: InviteDialog copying ShareDialog; posts to POST /invites (T-02); Field and Select from the kit; ALREADY_MEMBER and ALREADY_INVITED mapped to the inline error (Q-02); strings in English and Arabic.
- 2026-11-24 14:57 · **Ada** (Developer) committed `25aead5` feat(members): send an invite from the members page [T-03]
- 2026-11-24 14:58 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 10/10 passed
  - evidence: [07-T-03-check.log](evidence/07-T-03-check.log)
- 2026-11-24 15:01 · **Elias** (Engineering Manager) · ✅ approved
  > Structure matches ShareDialog; errors come from one code map; strings exist in both languages.
- 2026-11-24 15:02 · **Viktor** (Security Engineer) · ✅ approved
  > The email renders as text (no HTML injection); nothing personal goes to analytics.
- 2026-11-24 15:11 · **Grace** (QA Engineer) · ✅ approved
  > TC-1 valid invite appears under Pending · TC-2 existing member shows the inline error · TC-3 Send twice: the second request gets 409 ALREADY_INVITED · TC-4 member sees no button · TC-5 Arabic layout.
- 2026-11-24 15:26 · **Mike** (UI Designer) · 🔴 changes requested
  > Close to frame 12:34, but not the same design. Compared side by side at 1440 px, light theme.
  - raised F-04, F-05, F-06
  - evidence: [T-03-mike-08-dialog-compare.png](evidence/T-03-mike-08-dialog-compare.png)
- 2026-11-24 15:54 · **Ada** (Developer) committed `dc0b381` fix(members): use the kit Button with its sending state [T-03]
- 2026-11-24 15:55 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 10/10 passed
  - evidence: [09-T-03-check.log](evidence/09-T-03-check.log)
- 2026-11-24 16:13 · **Mike** (UI Designer) · ✅ approved
  > Verified against frame 12:34 at 375 and 1440 px, light and dark: kit Button (12 px, primary), Sending… state, caption error text, focus ring.
  - verified F-04, F-05, F-06
  - evidence: [T-03-mike-10-dialog-after.png](evidence/T-03-mike-10-dialog-after.png)
- 2026-11-24 16:21 · **Nora** (Product Owner) · 🔴 changes requested
  > AC-1 to AC-3 hold, but the dialog has something nobody asked for.
  - raised F-07
- 2026-11-24 16:29 · **Ada** (Developer) committed `5f5af57` fix(members): remove the copy-link button the brief doesn't ask for [T-03]
- 2026-11-24 16:30 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 10/10 passed
  - evidence: [11-T-03-check.log](evidence/11-T-03-check.log)
- 2026-11-24 16:43 · **Nora** (Product Owner) · ✅ approved
  > AC-1, AC-2 and AC-3 met (Grace TC-1, TC-2, TC-4; Mike's screenshots). SF-2 "Send invite" and SF-3 roles exact. Release note: admins can invite a teammate from the Members page.
  - verified F-07
- 2026-11-25 14:20 · **Alex Morgan** · 🔴 changes requested
  - raised F-10
- 2026-11-25 14:22 · **Ada** (Developer)
  > Agreed: the date is formatted on the server clock. Fixing it with Intl.DateTimeFormat in the viewer's zone, plus a test for two zones.
- 2026-11-25 14:41 · **Ada** (Developer) committed `58dcc2e` fix(members): show invite expiry in the viewer's time zone [T-03]
- 2026-11-25 14:42 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 17/17 passed
  - evidence: [19-T-03-check.log](evidence/19-T-03-check.log)
- 2026-11-25 14:44 · **Elias** (Engineering Manager) · ✅ approved
  > Delta reviewed: a small Intl formatter with a test for two zones.
- 2026-11-25 14:45 · **Viktor** (Security Engineer) · ✅ approved
  > Delta reviewed: no security surface.
- 2026-11-25 14:51 · **Grace** (QA Engineer) · ✅ approved
  > TC-6 new: the expiry shows 11:00 in Africa/Cairo and 04:00 in America/New_York for the same invite. TC-1…TC-5 re-run: pass.
- 2026-11-25 14:55 · **Mike** (UI Designer) · ✅ approved
  > Delta reviewed: same layout; the date now follows the viewer's locale and zone.
- 2026-11-25 14:58 · **Nora** (Product Owner) · ✅ approved
  > Alex's finding is fixed; AC-1 "with its expiry date" now reads right for every viewer. Release note unchanged.
- 2026-11-25 15:03 · **Alex Morgan** · ✅ approved
  > Checked it in my browser: 11:00 now. Thanks.
  - verified F-10

</details>

### T-04

**Accept an invite through the API** · API · Done · serves AC-4, AC-5

_Why:_ The accept page (T-05) and the email link (T-06) land here.

**Acceptance checks**

- Given a valid token, when the invitee accepts, then they become a member
- Given a used, expired or revoked invite, when it is accepted, then the API refuses it with a code

**How to test**

1. Create an invite, then POST /invites/accept with its token: expect 200 and a new member
2. Repeat the same request: expect 409 INVITE_USED
3. Accept an expired invite: expect 410 INVITE_EXPIRED

**Scope:** `src/invites/accept.js`, `src/invites/routes.js`, `test/invites.accept.test.js`, `docs/api/openapi.yaml`

**Commits**

- `fec23c5` feat(invites): accept an invite through the API [T-04] (+22 −0)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ➖ no UI · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-08 | Viktor | minor | src/invites/routes.js:7 | POST /invites/accept has no rate limit. Tokens are far too long to guess, but the shared auth limiter would cap the noise from scanners. | open |

<details><summary><b>Conversation</b></summary>

- 2026-11-24 16:48 · **Ada** (Developer)
  > Plan: accept.js claims the invite atomically (pending → accepted) and adds the member; used, expired and revoked invites are refused with codes.
- 2026-11-24 17:18 · **Ada** (Developer) committed `fec23c5` feat(invites): accept an invite through the API [T-04]
- 2026-11-24 17:19 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 12/12 passed
  - evidence: [12-T-04-check.log](evidence/12-T-04-check.log)
- 2026-11-24 17:21 · **Elias** (Engineering Manager) · ✅ approved
  > The transition is claimed atomically (update where status is pending); a used invite answers 409, an expired or revoked one 410. Tests cover the double accept.
- 2026-11-24 17:23 · **Viktor** (Security Engineer) · ✅ approved with notes
  > Hash lookup, single use and server-side expiry are right.
  - raised F-08
- 2026-11-24 17:31 · **Grace** (QA Engineer) · ✅ approved
  > TC-1 valid → member added · TC-2 the same link twice → 409 INVITE_USED · TC-3 expired → 410 · TC-4 revoked → 410 · TC-5 unknown token → 404.
- 2026-11-24 17:34 · **Nora** (Product Owner) · ✅ approved
  > AC-4 (join) and AC-5 (expired and revoked refused) hold at the API. Release note: invitees can join from the link.

</details>

### T-05

**Accept page for the invite link** · UI · Done · sent back 1 time · serves AC-4, AC-5 · facts SF-4

_Why:_ AC-4: invitees join from the link.

**Acceptance checks**

- Given a valid link, then the page shows the workspace name and Join
- Given an expired or revoked link, then it shows the SF-4 message and no Join

**How to test**

1. Open the link from a fresh invite: expect "Join Acme Design"
2. Click Join: expect the workspace home
3. Open the link of a revoked invite: expect "This invite has expired. Ask your admin for a new one." and no button
4. Switch the language to Arabic: expect a right-to-left layout

**Scope:** `src/invites/AcceptPage.jsx`, `src/invites/AcceptPage.css`, `src/invites/acceptState.js`, `src/i18n/*.json`, `test/acceptPage.test.js` · **Design:** design-system

**Commits**

- `effed20` feat(invites): accept page for the invite link [T-05] (+24 −2)
- `260d929` fix(invites): treat revoked invites like expired ones on the accept page [T-05] (+3 −1)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-09 | Grace | major | src/invites/acceptState.js:2 | A revoked invite still shows Join (TC-3); acceptState() checks only the date → treat revoked like expired, as AC-5 says. | verified in `260d929` |

<details><summary><b>Conversation</b></summary>

- 2026-11-25 09:07 · **Ada** (Developer)
  > Plan: AcceptPage on the auth layout from the design system; acceptState() decides valid or expired; the SF-4 message; the token read from the URL fragment so it never reaches server logs.
- 2026-11-25 09:48 · **Ada** (Developer) committed `effed20` feat(invites): accept page for the invite link [T-05]
- 2026-11-25 09:49 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 14/14 passed
  - evidence: [13-T-05-check.log](evidence/13-T-05-check.log)
- 2026-11-25 09:51 · **Elias** (Engineering Manager) · ✅ approved
  > Uses the auth layout and the shared EmptyState; the state logic is a pure, tested function.
- 2026-11-25 09:52 · **Viktor** (Security Engineer) · ✅ approved
  > The token stays in the URL fragment (never sent to the server or logged) and the page sets no-referrer.
- 2026-11-25 10:03 · **Grace** (QA Engineer) · 🔴 changes requested
  > TC-1, TC-2 and TC-4 pass; TC-3 fails.
  - raised F-09
- 2026-11-25 10:14 · **Ada** (Developer) committed `260d929` fix(invites): treat revoked invites like expired ones on the accept page [T-05]
- 2026-11-25 10:15 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 15/15 passed
  - evidence: [14-T-05-check.log](evidence/14-T-05-check.log)
- 2026-11-25 10:24 · **Grace** (QA Engineer) · ✅ approved
  > Verified TC-3: a revoked link shows the expired message and no Join. TC-1…TC-4 pass.
  - verified F-09
- 2026-11-25 10:36 · **Mike** (UI Designer) · ✅ approved
  > Matches the design system's auth layout at 375, 768 and 1440 px, light and dark, left-to-right and right-to-left. The expired state uses the shared EmptyState illustration.
  - evidence: [T-05-mike-15-accept.png](evidence/T-05-mike-15-accept.png)
- 2026-11-25 10:40 · **Nora** (Product Owner) · ✅ approved
  > AC-4 and AC-5 met; SF-4 message exact in English and translated in Arabic. Release note: invitees join from the link, and old links explain themselves.

</details>

### T-06

**Send the invite email** · LOGIC · Done · serves AC-6

_Why:_ AC-6: the link reaches the invitee.

**Acceptance checks**

- Given a new invite, then the invitee receives an email with the workspace name and a link to join
- Given the mailer fails, then the send is retried and the invite stays Pending

**How to test**

1. Send an invite to new@acme.design
2. Open the local mail catcher (http://localhost:8025): expect "You're invited to Acme Design on Orbit"
3. Click Join in the email: expect the accept page

**Scope:** `src/emails/**`, `src/invites/notify.js`, `test/invites.notify.test.js`

**Commits**

- `c783455` feat(invites): send the invite email [T-06] (+13 −0)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

<details><summary><b>Conversation</b></summary>

- 2026-11-25 10:48 · **Ada** (Developer)
  > Plan: invite email on the existing mailer queue (retries, dead letter), HTML and plain-text parts from the email template, link carries the raw token in the fragment.
- 2026-11-25 11:19 · **Ada** (Developer) committed `c783455` feat(invites): send the invite email [T-06]
- 2026-11-25 11:20 · **Ada** (Developer) ran the checks: passed
  > ✓ node --test test/*.test.js · 16/16 passed
  - evidence: [16-T-06-check.log](evidence/16-T-06-check.log)
- 2026-11-25 11:22 · **Elias** (Engineering Manager) · ✅ approved
  > Uses the mailer queue like the reset-password email, so retries and the dead letter come for free.
- 2026-11-25 11:24 · **Viktor** (Security Engineer) · ✅ approved
  > The raw token appears only in the link fragment; the mailer log redacts "link"; no tracking pixels.
- 2026-11-25 11:32 · **Grace** (QA Engineer) · ✅ approved
  > TC-1 the email arrives in the local mail catcher with the workspace name · TC-2 its link opens the accept page and joins · TC-3 mailer down: retried, invite stays Pending.
- 2026-11-25 11:39 · **Mike** (UI Designer) · ✅ approved
  > The HTML email matches the email template: 600 px column, the primary button token, dark-mode-safe colours. The plain-text part reads well.
  - evidence: [T-06-mike-17-email.png](evidence/T-06-mike-17-email.png)
- 2026-11-25 11:44 · **Nora** (Product Owner) · ✅ approved
  > AC-6 met. Release note: invitees receive an email with a link to join.

</details>

## How to test the whole feature

```text
How to test: Invite teammates
Branch feature/invite-teammates (on top of main)

T-01 · Store invitations with a 7-day expiry
  1. Run node --test test/*.test.js
  2. Expect the expiry tests to pass at 6 days 23 hours (valid) and 7 days (expired)
  Expect: Given a new invite, when it is saved, then it stores the email, the role, a token and an expiry 7 days later · Given an invite 7 days old, when it is read, then it reports itself as expired

T-02 · Create and list invites through the API, admins only
  1. Start the API: npm run dev
  2. POST /invites as rania@acme.design (admin) with {"email":"new@acme.design","role":"member"} and expect 201
  3. Repeat as sam@acme.design (member) and expect 403 FORBIDDEN
  Expect: Given an admin, when they POST /invites with an email and a role, then they get 201 and the invite · Given a member, when they POST /invites, then they get 403 FORBIDDEN · Given an existing member's email, when an admin invites it, then they get 409 ALREADY_MEMBER

T-03 · Send an invite from the Members page
  1. Sign in as rania@acme.design and open Members
  2. Click Send invite, enter new@acme.design, keep Member, send: expect a Pending row with an expiry date 7 days out
  3. Try sam@acme.design: expect "Already in this workspace" under the email field
  4. Sign in as sam@acme.design (member): expect no Send invite button
  Expect: Given an admin on Members, when they send a valid invite, then it appears under Pending with its expiry date · Given an existing member's email, when they send, then the field shows "Already in this workspace" · Given a member who isn't an admin, then Send invite isn't shown

T-04 · Accept an invite through the API
  1. Create an invite, then POST /invites/accept with its token: expect 200 and a new member
  2. Repeat the same request: expect 409 INVITE_USED
  3. Accept an expired invite: expect 410 INVITE_EXPIRED
  Expect: Given a valid token, when the invitee accepts, then they become a member · Given a used, expired or revoked invite, when it is accepted, then the API refuses it with a code

T-05 · Accept page for the invite link
  1. Open the link from a fresh invite: expect "Join Acme Design"
  2. Click Join: expect the workspace home
  3. Open the link of a revoked invite: expect "This invite has expired. Ask your admin for a new one." and no button
  4. Switch the language to Arabic: expect a right-to-left layout
  Expect: Given a valid link, then the page shows the workspace name and Join · Given an expired or revoked link, then it shows the SF-4 message and no Join

T-06 · Send the invite email
  1. Send an invite to new@acme.design
  2. Open the local mail catcher (http://localhost:8025): expect "You're invited to Acme Design on Orbit"
  3. Click Join in the email: expect the accept page
  Expect: Given a new invite, then the invitee receives an email with the workspace name and a link to join · Given the mailer fails, then the send is retried and the invite stays Pending

Then confirm the feature as a whole:
  [ ] AC-1: An admin enters an email and a role on Members and sends the invite → it appears under Pending with its expiry date.
  [ ] AC-2: A member who isn't an admin doesn't see Send invite, and the API refuses them.
  [ ] AC-3: Inviting someone who is already a member shows "Already in this workspace" under the email field.
  [ ] AC-4: The invitee opens the link → sees the workspace name and Join, and lands on the workspace home after joining.
  [ ] AC-5: An expired or revoked link shows the expired message and no Join button.
  [ ] AC-6: The invitee receives an email with the workspace name and a link to join.
  [ ] SF-1: Invites expire 7 days after they are sent.
  [ ] SF-2: The dialog's primary button says "Send invite".
  [ ] SF-3: Roles offered: Admin and Member, Member preselected.
  [ ] SF-4: Expired message: "This invite has expired. Ask your admin for a new one."
```

## The squad

| | Role | Reviews | Sent back | Findings | Fixed | Withdrawn | Waived |
|---|---|---|---|---|---|---|---|
| **Ada** | Developer | 13 commits | — | — | — | — | — |
| **Elias** | Engineering Manager | 10 | 1 | 1 | 1 | 0 | 0 |
| **Viktor** | Security Engineer | 9 | 1 | 2 | 1 | 0 | 0 |
| **Grace** | QA Engineer | 9 | 2 | 2 | 2 | 0 | 0 |
| **Mike** | UI Designer | 5 | 1 | 3 | 3 | 0 | 0 |
| **Nora** | Product Owner | 10 | 2 | 1 | 1 | 0 | 0 |

<sub>Withdrawn: the reviewer accepted the developer's answer. Waived: the human accepted it as it is. A reviewer with many withdrawn findings is noisy; tune their persona file.</sub>

<sub>Generated by [Quintgate](https://github.com/m7amdelbana/quintgate) 1.1.0.</sub>

## Invite teammates

Workspace admins invite teammates by email, so a new colleague can start working the same day without a support ticket.

### Tasks
- **T-01** Store invitations with a 7-day expiry (`49017b7`, `535c678`)
- **T-02** Create and list invites through the API, admins only (`96e8e40`, `6a2dedb`, `bcbae37`)
- **T-03** Send an invite from the Members page (`25aead5`, `dc0b381`, `5f5af57`, `58dcc2e`)
- **T-04** Accept an invite through the API (`fec23c5`)
- **T-05** Accept page for the invite link (`effed20`, `260d929`)
- **T-06** Send the invite email (`c783455`)

### Acceptance criteria
- [x] **AC-1** An admin enters an email and a role on Members and sends the invite → it appears under Pending with its expiry date. (T-01, T-02, T-03)
- [x] **AC-2** A member who isn't an admin doesn't see Send invite, and the API refuses them. (T-02, T-03)
- [x] **AC-3** Inviting someone who is already a member shows "Already in this workspace" under the email field. (T-02, T-03)
- [x] **AC-4** The invitee opens the link → sees the workspace name and Join, and lands on the workspace home after joining. (T-04, T-05)
- [x] **AC-5** An expired or revoked link shows the expired message and no Join button. (T-01, T-04, T-05)
- [x] **AC-6** The invitee receives an email with the workspace name and a link to join. (T-06)

### Spec facts
- [x] **SF-1** Invites expire 7 days after they are sent.
- [x] **SF-2** The dialog's primary button says "Send invite".
- [x] **SF-3** Roles offered: Admin and Member, Member preselected.
- [x] **SF-4** Expired message: "This invite has expired. Ask your admin for a new one."

### Out of scope
- Resending an invite (spec 5, a later iteration)
- Bulk CSV invites
- Invite links without an email address
- Changing a member's role

### How to test
```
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

### Reviews
Every task passed Elias (Engineering Manager), Viktor (Security Engineer), Grace (QA Engineer), Mike (UI Designer), Nora (Product Owner). 13 commits, 8 rounds of changes requested and resolved.

### Follow-ups (non-blocking)
- T-04 · minor · POST /invites/accept has no rate limit. Tokens are far too long to guess, but the shared auth limiter would cap the noise from scanners.

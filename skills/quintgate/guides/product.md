# Product: from a vague request to a brief

The brief is the contract the whole squad builds and reviews against. Nora accepts work
against it, Grace writes cases from it, Mike checks copy against it. A weak brief does not
save time; it moves the arguments to review, where they cost a rework round each.

**Contents:** [Start from the job](#start-from-the-job) · [Actors and permissions](#actors-and-permissions) ·
[Acceptance criteria](#acceptance-criteria) · [Spec facts](#spec-facts) · [Out of scope](#out-of-scope) ·
[Edge rules teams forget](#edge-rules-teams-forget) · [Learn from the best](#learn-from-the-best-without-copying) ·
[Vocabulary](#vocabulary) · [Asking the human](#asking-the-human) · [Checklist](#checklist)

## Start from the job

A feature request names a solution ("add an invite button"). The brief starts from the job
behind it, because the job decides what "done" means:

> When **a workspace admin** has a new colleague, they want to **give them access in a
> minute**, so that **the colleague can start working today without a support ticket**.

Write that sentence first. If you can't, you don't understand the request yet: ask. Then
write the goal as one or two sentences a customer would recognise: who gets what, and why
it matters to the business.

## Actors and permissions

List every actor who touches the feature, including the quiet ones: the person who receives
an email, the admin who audits it later, the system job that expires things. For each,
write what they may do, as a table the reviewers can test:

| Action | Owner | Admin | Member | Signed out |
|---|---|---|---|---|
| Send an invite | yes | yes | no | no |
| Revoke an invite | yes | own invites | no | no |
| Accept an invite | n/a | n/a | n/a | with the link |

Permission gaps are the most common source of security findings and business surprises.
A cell you can't fill is a question for the human.

## Acceptance criteria

Write numbered lines in the form **actor does X → sees Y**, each with its source:

- `AC-1: An admin enters an email and a role and sends the invite → the invite appears in
  Pending with its expiry date. (source: spec 2.1)`
- `AC-2: The invitee opens a valid link → they see the workspace name and a Join button,
  and after joining they land in the workspace. (source: Q-02)`

Rules:

- **Observable.** "Sees", "receives", "can", "cannot". Not "the system handles invites".
  Grace has to turn each line into a test; she can't test a mood.
- **One behaviour per line.** If a line has "and also", split it. Small criteria are what
  let the planner give every task a criterion to serve.
- **Sourced.** Every line cites where it came from: a spec section, a question id, or an
  assumption id. A criterion with no source is an opinion; it goes to the human first.
- **The spec outranks the build.** Once the plan is approved, nobody edits a criterion to
  match what was built. If the criterion is wrong, that is a question for the human, and
  the brief is amended on the record (`qg brief --amend "<why>"`).
- **Add "verify after" lines** for effects nobody sees on screen: the email that was sent,
  the audit entry, the record that expired overnight.

Bad: `AC-3: Invites should work well on mobile.`
Good: `AC-3: On a 375 px wide screen, the invite form fits without horizontal scrolling and
every control is reachable with the on-screen keyboard open.`

## Spec facts

Spec facts are the exact values the build must contain, one fact per line:

- `SF-1: Invites expire 7 days after they are sent.`
- `SF-2: The button label is "Send invite".`
- `SF-3: An admin can have at most 50 pending invites.`
- `SF-4: Roles offered: Admin, Member. Member is preselected.`

Pull out every label, limit, duration, role name, format, number and message the sources
state. These are where "close enough" drift lives: a 30-day expiry where the spec said 7,
"Invite" where the spec said "Send invite". Each fact is assigned to the task that
implements it, and Nora searches the diff for every one.

## Out of scope

List the neighbours explicitly, especially the obvious ones:

- Bulk invites from a CSV file.
- Resending an expired invite (a later iteration).
- Inviting people outside the company's email domain.

Reviewers reject extras by pointing at this list. An empty list means every "small, nice
addition" turns into an argument. When the human hasn't said, propose the list and let
them strike lines out.

## Edge rules teams forget

Walk this list for every feature. Each item is either covered by a criterion, a fact, an
out-of-scope line, or a question.

- **Limits and quotas:** maximums, minimums, rate limits, plan limits, what happens at the
  limit (message, upgrade path, silent cap?).
- **Roles:** every action by every role, including signed out, suspended and the last
  admin leaving or being removed.
- **Notifications:** who is told, when, through which channel, in which language, and
  what happens if delivery fails.
- **States:** empty, loading, error, partial data, offline, and the first-run experience.
- **Time:** whose clock decides "today", deadlines and schedules; time zones and daylight
  saving; what "7 days" means (exactly 168 hours, or end of the seventh calendar day?).
- **Money:** currency, rounding, taxes, refunds, partial payments, and which side computes
  the amount (always the server).
- **Deletion:** soft or hard, what happens to children and references, the undo window,
  and what an export or backup still contains.
- **Concurrency:** two admins acting on the same record; double clicks; two devices.
- **Existing data:** records created before the change; how they migrate or behave.
- **Abuse:** what a malicious user could do with this feature at scale.
- **Audit:** who did what and when, for anything involving money, access or deletion.
- **Languages and accessibility:** every new string translated; screen-reader names.

## Learn from the best without copying

Before writing criteria for a familiar job (invites, billing, comments, file sharing),
study how two or three respected products handle it. Look for decisions, not decoration:
how long their links last, what they do at the limit, how they word the failure. Write
what you adopt and why in the brief's notes:

> Notes: the pending-invite list shows the expiry date, because users of comparable
> products otherwise ask support why an invite "stopped working".

Never copy logos, illustrations, marketing copy or pixel layouts. Patterns are shared
knowledge; assets and words belong to their owners.

## Vocabulary

Pick one term per concept and use it everywhere: in the brief, the code, the interface,
the emails and the errors. If the product says "member", don't introduce "user",
"teammate" and "collaborator" for the same thing. If a status is "Pending", it is not
"Awaiting" on another screen. Put the glossary in the brief's notes when there is any
ambiguity, and use the product's existing words when there is a product already.

## Asking the human

Questions are cheap at intake and expensive after a build. Ask well:

- **Batch them.** One message, at most five questions, the ones that change the build.
- **Make them answerable in seconds.** Options, a recommended default, and why it matters.
- **Quote the gap.** "The spec says invites 'expire after a while' (2.3). How long?"
- **Record the words, not your summary.** `qg answer Q-03 "<their words>"`.

Good: `qg ask business "How long should an invite link work?" --options "24 hours|7 days|30 days" --default "7 days" --why "The spec says 'a while'; this decides the expiry message and the cleanup job."`

## Checklist

- [ ] The job sentence and the goal are written and make sense to a non-engineer.
- [ ] Every actor and every permission is in the table; no blank cells.
- [ ] Every criterion is observable, single, sourced, and numbered AC-n.
- [ ] Every exact value from the sources is a spec fact SF-n.
- [ ] Out of scope names the obvious neighbours.
- [ ] Every edge rule above is covered, out of scope, or asked.
- [ ] Assumptions are listed with their reasons.
- [ ] One term per concept, matching the product's existing vocabulary.

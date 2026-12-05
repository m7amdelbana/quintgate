# Planning: from a brief to tasks

A good plan is a list of small, ordered tasks where every task delivers something a
reviewer can verify, and the tasks together deliver the whole brief and nothing else.

**Contents:** what a task is · ordering · writing each field · traceability · the plan
gate · changing the plan

## What a good task is

- **A vertical slice.** It delivers observable behaviour, end to end where possible ("an
  admin can send an invite": route, validation, storage, email, test), not a horizontal
  layer ("all the models").
- **Small.** XS, S or M: roughly half a day of focused human work and well under 400
  changed lines. `qg plan` refuses L and XL; `qg commit` refuses commits over the size
  limit. If it doesn't fit, it's two tasks.
- **One commit.** The task's work lands as one commit, plus small fix commits for review
  findings.
- **Testable on its own.** Each task has checks a reviewer can run and steps a person can
  follow.

## Ordering

1. Contracts and data first (schema, migration, API shape), so later tasks build on
   something real.
2. Risky unknowns early, so a surprise changes the plan, not the deadline.
3. Screens after the APIs they call. A screen task with no API behind it ships dead buttons.
4. Polish last: copy, empty states, analytics, only when the brief asks for them.

Dependencies are explicit (`dependsOn`); tasks land in that order.

## Writing each field

```json
{
  "title": "Send an invite from the members page",
  "type": "ui",
  "serves": ["AC-1", "AC-2"],
  "facts": ["SF-2"],
  "why": "AC-1: admins invite by email with a role.",
  "description": "Dialog from the members page, wired to POST /invites (T-02).",
  "acceptance": [
    "Given an admin on Members, when they submit a valid email and a role, then the invite appears as Pending",
    "Given an address that is already a member, when they submit, then the field shows the inline error from SF-3"
  ],
  "howToTest": [
    "Sign in as admin@example.test and open Members",
    "Click Invite, enter new.person@example.test, choose Member, click Send invite",
    "Expect a Pending row for new.person@example.test with role Member"
  ],
  "scope": ["src/members/InviteDialog.tsx", "src/members/InviteDialog.test.tsx", "src/i18n/*.json"],
  "design": "https://design.example.com/file/abc?node=12-34",
  "dependsOn": ["T-02"],
  "estimate": "M"
}
```

- **title:** starts with a verb, says the outcome, at most 90 characters.
- **type:** `ui`, `api`, `db`, `logic`, `test`, `infra` or `docs`. `ui` (or `"ui": true`)
  means the task needs Mike and a design reference.
- **serves / facts:** the brief's `AC-n` and `SF-n` this task delivers.
- **acceptance:** 1–5 Given/When/Then checks for this slice. They are narrower than the
  feature's criteria and must be observable.
- **howToTest:** steps a person can follow without reading code: the test data, the
  clicks or the request, and what they should see. Grace refines it; the human uses it at
  the end.
- **scope:** the files and globs the task may change, including its tests, migrations,
  translations and fixtures. Narrow but complete. `qg commit` enforces it.
- **design:** a frame link, an image path in the repo, or `design-system` when the task
  only reuses existing components. A missing design is a question, listed in `blockedBy`.
- **blockedBy:** question ids (`Q-04`) the task must wait for.

## Traceability (enforced)

`qg plan` refuses a plan where:

- a task serves no acceptance criterion (**nothing more**);
- an acceptance criterion or spec fact has no task (**nothing less**);
- a UI task has no design reference and no design question blocking it;
- a task is L or XL, depends on something missing, or the dependencies form a loop.

Fix the plan, not the rule. If a task feels necessary but serves no criterion, either the
brief is missing a requirement (ask) or the task is an extra (drop it).

## The plan gate

Nora and Elias review the plan before any code: run `qg prompt PLAN --as nora` and
`qg prompt PLAN --as elias` in fresh subagents (see [reviews.md](reviews.md)). Then show the
human the plan (the board's Brief tab, or `qg show PLAN`) and ask for approval in one
message: the tasks, the assumptions you made, and anything you recommend. Record only their
actual answer:

```bash
qg review PLAN --as you --verdict approve --note "Approved in chat: 'looks right, go'"
```

`qg config autopilot on` drops the human from the plan gate, only when the human asked for
that.

## Changing the plan

Discoveries happen. Add tasks with `qg plan more.json --append --reason "<why>"`. When the
human changes a requirement mid-build (answered as a question, then `qg brief … --amend`),
bring the cards of tasks that are not done in line with `qg plan changes.json --amend
"<why>"`: list only the tasks that change, with their ids and the fields that change; each
keeps its stage, commits, reviews and findings. Either way the plan goes back to Nora, Elias
and the human for approval. Replace the plan with `--replace` only before any task has
started. Never quietly widen a task's scope to absorb new work.

# Building: one task, one commit

Ada builds one task at a time on the feature branch. The goal of every task is a commit a
reviewer can understand in ten minutes and trust: it does the card, all of the card, and
nothing else.

**Contents:** start · read before you write · build · prove it · commit · submit · when
things go wrong

## Start

```bash
qg start T-03      # refuses until the plan is approved, dependencies are done and no question blocks it
qg show T-03       # the card: criteria, spec facts, scope, design, how to test, decisions
```

## Read before you write

1. Open every file in scope, and the callers of every function, type, endpoint or column
   you will change. Search for them; don't guess.
2. Find one existing feature that does something similar. That is the pattern to copy:
   folder layout, naming, error handling, state, tests, copy style.
3. Check whether the codebase keeps copies of the layer you touch (a web and a mobile
   client, two apps sharing a kit, a generated SDK). A fix to one copy usually belongs in
   all of them, and the card says which.
4. Post the plan as Ada, in 2–5 bullets:

```bash
qg comment T-03 --as ada "Plan: dialog in src/members/ copying ShareDialog; posts to /invites (T-02); \
reuses Field + Button; errors from SF-3; tests in InviteDialog.test.tsx"
```

## Build

- The smallest diff that meets every acceptance check. No new abstraction until the second
  caller needs it.
- Reuse what exists: components, tokens, helpers, validators, API clients, copy. A second
  way of doing what the codebase already does one way is a finding.
- Data changes touch only the fields they mean to. Prefer targeted updates over reading a
  partial record and saving it back.
- Every new string goes through the project's translation system, in every language the
  project ships.
- No new dependency, pattern, schema change or setting that the plan didn't mention:
  ask first (`qg ask decision …`).
- Out of scope, out of the diff. Found a bug elsewhere? Note it, don't fix it:
  `qg comment T-03 --as ada "Out of scope: … (not touched)"`.
- Never ship a control that does nothing. Leave it out and ask.

## Prove it

1. Run the project's checks (the ones `init` recorded; `qg config` shows them).
2. Run the thing: call the endpoint, render the screen at the widths the design covers,
   click through the flow, open the app. A compile, a 200 or a green unit test alone proves
   nothing about what a person sees.
3. Walk each acceptance check and each spec fact on the card. Search the diff for every
   `SF-n` value to confirm it is exactly right.
4. Save evidence where reviewers can see it: screenshots, response bodies, terminal output.
   Attach it with `--evidence` on a comment; reviewers attach theirs on reviews.
5. Never point anything at production data or production services.

## Commit

```bash
qg commit T-03 -m "feat(members): send an invite from the members page"
```

`qg commit` stages exactly the changed files, checks them, commits and links the commit to
the task. It refuses when:

- **a changed file is outside the task's scope:** revert it, use `--only-scope` to leave it
  out, or keep it with `--allow-outside "<why this task needs it>"` (Elias reads that);
- **the commit is too big** (over 1,000 changed lines, lockfiles excluded): split the
  task, or `--allow-large "<why>"`;
- **something looks like a secret** (keys, tokens, private keys, `.env` files): move it to
  configuration; `--allow-secret "<why>"` only for a harmless test fixture (Viktor reads
  that).

It warns, for the reviewers, about debug output, TODOs and placeholder text.

The message is conventional (`feat(area): what changed`) and ends with the task id, which
`qg` adds. Fixes for review findings are their own commits and close the findings:
`qg commit T-03 -m "fix(members): use the Button token radius" --fixes F-07`.

If something committed outside `qg` (a hook, a formatter), link it with
`qg link T-03 <sha>`; it is flagged because it skipped the checks.

## Submit

```bash
qg submit T-03     # needs T-03's changes committed, runs the checks, then moves it to Code review
```

## Work in parallel

A task in review never blocks the next one: as soon as you submit, start the next task
(`qg next` says which can start). Two tasks can also be built at the same time when their
files don't overlap; `qg start` refuses a second task that touches the same files. With two
tasks in progress, `qg commit T-04` leaves T-05's changes out of the commit by itself. If a
task comes back while another is being built and both touch a file, stash the other task's
changes (`git stash push -- <files>`), commit the fix, then `git stash pop`.

Reviewers see each task's own commit: when other work is in the folder, their prompt tells
them to use `qg checkout T-03`, a clean copy at the task's last commit.

A resubmission after changes needs a new commit. Answering a finding with words alone
doesn't count: `qg reply F-07 --as ada "<evidence>"` records your reasoning, and the
reviewer decides.

## When things go wrong

- **Checks fail:** fix the cause. Never skip, loosen or delete a test, a lint rule or a
  type to get green. A genuinely flaky test is reported as a finding, not retried until
  it passes.
- **The environment is broken** (a service won't start, credentials are missing): ask an
  `access` question with exactly what you tried and what you need. Don't stub the code.
- **Three real attempts at the same error** with no progress: stop and ask. Repeating an
  attempt without changing anything doesn't count.
- **The card is wrong or incomplete:** ask. The spec outranks the build.
- **New work appears mid-build:** ask, then `qg plan more.json --append --reason "…"`.
- **Context lost** (a long session, a new chat): `qg status`, `qg next`, `qg show T-xx`.
  The board is the memory.

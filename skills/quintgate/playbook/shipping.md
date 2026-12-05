# Shipping: handoff, sign-off, archive

The feature is finished when a human has tested it and the board is archived in the
project. Not before.

## Handoff

```bash
qg handoff
```

It refuses until every task is done, no question is open and the tree is clean. Then it
runs the checks once more on the whole branch (a done task can still break a neighbour),
writes `.quintgate/<slug>/pr.md` and prints the test guide.

Send the human one message:

- what was built, in two or three plain sentences (the release notes from Nora's
  approvals are a good start);
- the board link: its banner now says **Your turn** and lists every task's steps with
  checkboxes;
- the test guide from `qg guide`, and the test accounts or data they need;
- anything they must check by eye because no reviewer could (no browser, no device).

Then wait. Don't run more commands that change the feature while they test.

## When the human finds a problem

Record it on the task, in their words, and the task goes back through the gates:

```bash
qg review T-04 --as you --verdict changes --find "major||The invite email subject says Invitation, the spec says 'You're invited to {workspace}'."
```

Fix it like any other finding, then run `qg handoff` again when every task is done.

## Sign-off

Only when the human says it works:

```bash
qg signoff --by "<their name>" --note "<what they said, if anything>"
```

Never sign off on their behalf, and never read silence as a yes.

## Archive

```bash
qg archive          # writes docs/quintgate/<date>-<slug>/ and commits it on the feature branch
```

The archive holds:

- `index.html`: the full interactive board, read-only and offline, with every comment,
  finding, verdict and piece of evidence;
- `README.md`: the same story in Markdown, rendered by your git host: goal, criteria-to-
  task traceability, questions and decisions, every task with its checks, how-to-test,
  commits, findings and conversation, and the squad's numbers;
- `board.json` and `evidence/`: the raw data.

Use `--dir` for another location and `--no-commit` to leave it uncommitted.

## The pull request

`.quintgate/<slug>/pr.md` is a ready-made description: goal, tasks with their commits,
acceptance criteria checked off, how to test, the reviews and any non-blocking follow-ups.
Pushing the branch and opening the pull request are visible to other people: ask the human
before you do either, and do it only when they say so.

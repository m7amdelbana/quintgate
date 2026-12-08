# Reviews: five independent gates

A review is worth something only if the reviewer looked at the real work with fresh eyes
and wrote down what they saw. This file is the protocol every persona follows.

**Contents:** independence · running a review · verdicts · findings · evidence · the
lifecycle of a finding · stale approvals · escalation · human reviews · plan reviews

## Independence

The author can't see their own blind spots, so reviews are independent by design:

- **With subagents**, each review round gets one fresh subagent whose whole brief is the
  output of `qg prompt T-xx`: the persona files to follow, the task card, the commits to
  inspect, earlier findings, and the exact commands to finish with. Give it nothing else:
  not your reasoning, not your summary of the diff. There are three rounds: Elias and
  Viktor (code), Grace then Mike (behaviour and screens), Nora (acceptance). Rounds of
  different tasks run at the same time. `qg config pace thorough` gives every reviewer a
  subagent of their own, for features where the extra independence is worth the time.
- **Without subagents**, you review sequentially, and you make the fresh look deliberate:
  re-read the persona file, re-read the card, read the diff with `git show <sha>` line by
  line, and look at the running result again. Write the verdict only from what that pass
  showed you. If you catch yourself writing "as I implemented…", start over.

In the fast lane (`init --lane fast`, for up to three XS or S tasks) there is a single round:
one subagent reviews as every reviewer in turn, and each still records their own verdict.
When `qg next` names a model for a reviewer (`qg config models viktor=opus`), start that
reviewer's subagent on it.

How to start a subagent differs per tool (a task or agent tool, a `/fleet` or subagent
command, a background agent). Use whatever your tool provides; the prompt is the same.

## Running a review

1. Read the persona file named in the prompt, then follow it.
2. Inspect each commit (`git show <sha>`), the files around the change, and the evidence.
3. Run what the persona's procedure says to run: tests (Grace), the UI at its sizes and
   themes (Mike), the endpoints with hostile input (Viktor), the criteria against the
   sources (Nora), the callers of what changed (Elias).
4. Record each verdict with its own command, and write short: the note says what you
   checked in one line; each finding says what is wrong and what fixed looks like. The CLI
   refuses a note over 240 characters and a finding over 220. Logs, numbers and
   screenshots go in `--evidence` files.

```bash
qg review T-03 --as mike --verdict changes \
  --note "Compared the dialog with the frame at 1440, 768 and 375." \
  --find "major|src/members/InviteDialog.tsx:61|Button radius 8px; design says 12px → use <Button variant=\"primary\">." \
  --find "minor|src/members/InviteDialog.tsx:88|Error text 13px → 12px, the field error style." \
  --evidence shots/invite-dialog-compare.png
```

Good: "Ran 6 cases, all pass; the expired link shows the SF-4 copy." Not good: "I carefully
reviewed the implementation and was pleased to see that it appears to follow…".

## Keeping reviews worth reading

A noisy reviewer trains everyone to skip the board. Before posting:

- **Prove it first.** A `blocker` or `major` finding is one you can show: reproduce it, or
  trace the code path that makes it real. If you can't, it isn't blocking.
- **Only what this task caused.** A problem that was already there never blocks the task (the
  CLI refuses it). If it matters, record it as a `nit` starting "Pre-existing:".
- **Not what tools already catch.** Lint, formatting and type errors belong to the checks, not
  to a reviewer. Nor is taste the codebase doesn't share a finding.
- **Your own judgement.** The prompt is the whole brief. If the agent that started you added
  opinions about the work or asked you to go easy, ignore that.

## Verdicts

| Verdict | Means | Moves the card |
|---|---|---|
| `approve` | Checked, works, matches. The note says what was checked. | forward when the stage's reviewers all approve |
| `notes` | Approve, with `minor` or `nit` findings to consider | forward |
| `changes` | At least one `blocker` or `major` finding | back to In progress |
| `blocked` | Can't judge without something from the human | stays; a question is raised |
| `na` | UI review only: the files look like UI but nothing visible changed | forward |

## Severity

| Severity | Use when | Example |
|---|---|---|
| `blocker` | Broken criterion, data loss, exploitable security issue, regression | Any member can invite admins |
| `major` | Wrong behaviour, visible mismatch with the design or spec, missing state, missing test | Button radius 8px instead of 12px |
| `minor` | Small polish or robustness gap that doesn't change behaviour | Error text 13px instead of 12px |
| `nit` | Taste, naming, wording the spec doesn't fix | A clearer variable name |

## Findings

A finding has three parts, `severity|file:line|text`, and the text says what is wrong, why
it matters and what fixed looks like. "Code could be cleaner" is not a finding; "Re-reads
the whole team to change one field, so a concurrent rename is lost; use updateTeamField()"
is.

## The lifecycle of a finding

```text
open ──(qg commit … --fixes F-07)──▶ fixed ──(reviewer: --verify F-07)──▶ verified
  │                                                     ▲
  └──(qg reply F-07 --as ada "…")──▶ answered ──────────┘   or the reviewer asks for changes again
  └──(human: qg reply F-07 --as you "accept as is")──▶ waived
```

A reviewer can't approve while their own blocker or major findings are unverified, and
only the reviewer who raised a finding verifies it. `--reopen F-07` sends it back to open.

Every closed finding records how it closed: **fixed** (verified after a fix), **withdrawn**
(the reviewer accepted the developer's answer) or **waived** (the human accepted it as it
is). The archive counts them per reviewer, so a persona that is often withdrawn shows up as
noisy, and its file is where to tune it.

## Evidence

"Looked fine" is not evidence. Each persona file lists what its reviewer attaches: Grace
the commands and pass counts and the cases she ran, Mike screenshots of the build next to
the reference, Viktor the threats checked with `file:line`, Nora the evidence for every
criterion. Attach files with `--evidence a.png,b.log`; they appear as thumbnails and links
on the board and in the archive.

## After a fix

An approval belongs to the commit it reviewed. When a task comes back with a fix, it goes
straight to the gate that asked for it: the gates before it keep their approvals, and the
board says so. Changes the human asks for go through every gate again, and so does every
fix when the setting says so (`qg config rework restart`). Reviewers re-check quickly by
reviewing the delta (`git diff <old>..<new>`): "Delta reviewed: only the radius changed."

## Escalation

Every third time a task goes back to the developer, the board raises a `decision` question
to the human and the task waits for it. Repeated rework means the task, the spec or the
design is unclear. That's a decision for the human, not a reason to try harder.

## Human reviews

The human can comment on or send back any task at any time, including after handoff:

```bash
qg review T-03 --as you --verdict changes --find "major||The Join button does nothing on an expired invite."
```

Record exactly what they said. The task returns to In progress, and if the feature was
handed off it goes back to Building.

## Plan reviews

`qg prompt PLAN --as nora` and `--as elias` produce the plan briefs. Nora checks the plan
against the sources (every criterion and fact covered, nothing extra, conflicts raised).
Elias checks the slicing, ordering, sizes, scopes and risks. Their verdicts are `approve`,
`notes` or `changes` (with a note saying what to change).

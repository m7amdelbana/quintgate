# Customizing Quintgate

Everything that defines the squad and the process is a file you can edit.

## The squad

Each persona is a Markdown file in `skills/quintgate/team/` with frontmatter the board reads:

```yaml
---
id: mike                 # used in commands: qg review T-03 --as mike
name: Mike               # shown on the board
role: UI Designer
gate: design             # build | review | qa | design | accept
plan: true               # optional: also signs the plan (Nora and Elias do by default)
color: "#EC4899"          # the persona's colour: ring, badge, tile
icon: pen                 # tile glyph: code | merge | shield | flask | pen | target | user
motto: "Close enough is a different design."
avatar: ./avatars/mike.png   # optional; defaults to assets/avatars/<id>.svg
checks:                  # the five lines shown on the Team tab
  - Matches the design reference, measured, not eyeballed
---
```

The body is the reviewer's whole procedure: what to look at, how to measure, what evidence to attach,
the verdicts and what the persona never does. Reviewer subagents read it word for word.

- **Rename or re-skin:** change `name`, `role`, `color`, `icon`, `motto` or the avatar (SVG, PNG, JPEG or WebP).
  Draw avatars edge to edge as squares: the board crops them as circles on cards and as rounded
  squares on the Team page, so keep the face inside the central circle.
- **Add a reviewer:** add a file with a new `id` and an existing `gate`. Every reviewer at a gate must
  approve before the task moves on, so a second security engineer at `review` is one more required
  approval.
- **Remove a gate:** delete or move the persona. A gate with no reviewer is skipped automatically.
- **The developer** is the persona with `gate: build`. There must be exactly one.
- `you` is reserved for the human.

Changes apply to boards created after the change: `init` copies the team into `.quintgate/kit/`.

## Settings per board

```bash
qg config                                     # show the settings
qg config checks "npm run lint" "npm test"    # the commands submit and handoff run
qg config autopilot on                        # the plan needs only Nora and Elias (only if the human asks)
qg config wip 2                               # tasks built at once (never on the same files)
qg config pace fast                           # one reviewer subagent per round; thorough: one per reviewer
qg config rework resume                       # a fix goes back to the gate that asked; restart: every gate
qg config lane fast                           # small changes: ≤3 XS/S tasks, the human signs the plan, one review round
qg config models viktor=opus,mike=sonnet      # the model each reviewer's subagent runs on; --clear removes them
qg config maxRework 3                         # rounds before the human is asked how to go on
qg config largeCommit 400                     # warn above this many changed lines
qg config hugeCommit 1000                     # refuse above this many (lockfiles don't count)
qg config model "<model>"  /  qg config tool "<tool>"
```

`init` takes the checks and the lane too: `--check "npm test" --check "npm run lint" --lane fast`.
The lane is chosen before building starts.

## Project standards

`docs/quintgate/standards.md` is the one place for the rules every feature in the repository must
follow: naming, the stack's patterns, error handling, the definition of done. Start from
`skills/quintgate/templates/standards.md`. When it exists, every reviewer's prompt points at it and
findings cite its rules. Keep it short: a rule nobody can check is a wish.

## Where things go

- Live boards: `.quintgate/<feature>/`, ignored through `.git/info/exclude`.
- Archives: `docs/quintgate/<date>-<feature>/`. Choose another place with `qg archive --dir <path>`, or
  skip the commit with `--no-commit`.
- Several features at once: one board per branch. `qg` picks the board for the current branch;
  `--board <slug>` overrides it.

## The board's look

The board is one HTML file, `skills/quintgate/assets/board.html`: CSS variables at the top for both
themes, then plain JavaScript. `init` copies it into the repository's `.quintgate/kit/`, so a change
reaches a repository the next time `init` runs there with the updated skill; from then on every board
in that repository uses it.

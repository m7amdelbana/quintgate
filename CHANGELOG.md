# Changelog

## 1.1.0 · 2026-12-08

Lessons from comparing Quintgate with the other spec, review and workflow skills.

- **Fast lane for small changes:** `qg init "…" --lane fast` (or `qg config lane fast` before
  building) takes up to three XS or S tasks. The human alone signs the plan and every gate reviews in
  a single round; each reviewer still records their own verdict.
- **Quieter reviews:** the reviewer brief asks for a blocking finding to be proven first, leaves out
  what the task didn't cause, what tools already catch and taste, and tells the reviewer to ignore any
  opinions from the agent that started it. A blocking finding that starts "Pre-existing:" is refused.
- **How each finding closed:** fixed, withdrawn (the reviewer accepted the developer's answer) or
  waived (the human accepted it). The archive counts them per reviewer, so a noisy persona shows.
- **Cheaper reviews:** `qg prompt` hands the reviewer the task's whole diff as one file, and
  `qg config models viktor=opus,…` names the model each reviewer's subagent runs on.
- **Project standards:** `docs/quintgate/standards.md` (template in `templates/standards.md`) is
  pointed at in every reviewer prompt; `qg doctor` says whether a project has one.
- **Nora's acceptance table:** each criterion and fact is met, partial, missing or contradicts, and
  anything unrequested is listed.
- **Safe parallel saves:** the board is saved under a lock with a revision check, so two qg commands
  at once never lose an update; the second is asked to run again.
- **JSON for scripts:** `next`, `status`, `show` and `questions` take `--json`, with a versioned schema.
- **Releases:** one version, stamped into every manifest by `tools/release.mjs`; CI checks they agree,
  and pushing a `v*` tag publishes a GitHub release with this file's notes. Issue and pull-request
  templates, and a security policy.
- **Antigravity CLI** install line.

## 1.0.0 · 2026-12-05

The first release.

- **The skill:** `SKILL.md`, a playbook for each phase (intake, planning, building, reviews,
  shipping), templates for the brief and the plan, and seven expert guides for building from zero.
- **The squad:** Ada builds; Elias, Viktor, Grace, Mike and Nora guard five gates, each with a full
  review procedure, evidence rules and an illustrated avatar.
- **The `qg` CLI:** a zero-dependency Node script that holds the board and enforces traceability,
  scoped commits, a secret scan, commit size limits, independent gates, approvals tied to the commit
  they reviewed, escalation after repeated rework, handoff, sign-off and the archive.
- **Fast by default:** one reviewer subagent per round (code; QA and screens; acceptance), rounds of
  different tasks at the same time, the next task built while earlier ones are in review, two tasks
  built at once when their files differ, and a fix that goes back only to the gate that asked for it
  (`qg config pace thorough` and `rework restart` for the strict version). `qg checkout` gives
  reviewers a clean copy of a task's commit while other work goes on.
- **Short by default:** notes, comments, findings, questions and plan fields have length limits, and
  the board clamps long text; the activity page is a one-line-per-event log with task filters.
- **Changes mid-build:** `qg plan --amend` updates the cards of tasks that aren't done after the human
  changes a requirement; a minor finding or nit can be fixed in a later task and verified there; a
  repository's kit updates itself when the installed skill is newer.
- **The board:** one self-contained HTML file with live updates from disk or a local server: an app
  shell with the feature, progress and squad, lanes with progress icons that fold away when empty,
  cards with reviewer rings, a task drawer with a gate pipeline, conversations and evidence, the
  brief with traceability, questions, activity, the team, a test checklist for the human, and light,
  dark and system themes.
- **The identity:** one logo, six illustrated personas with glossy role tiles, Hanken Grotesk,
  Bricolage Grotesque and JetBrains Mono embedded offline, and README artwork outlined for GitHub.
- **The archive:** HTML, Markdown and JSON committed with the feature, with evidence and design images.
- **Install:** `npx skills add`, a Claude Code marketplace, a Gemini CLI extension, an Agent Plugins
  manifest and `install.sh`.
- **Two real runs:** `examples/invite-teammates`, replayed by `tools/demo/build.mjs`, and
  `examples/speed-test`, a page built from a design with every review done by a fresh subagent.

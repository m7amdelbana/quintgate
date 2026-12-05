# Changelog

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

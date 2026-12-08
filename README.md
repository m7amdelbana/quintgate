<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
  <img alt="Quintgate: build exactly what was asked. Five expert reviewers and a live board, for any AI coding agent." src="docs/assets/hero-light.svg" width="100%">
</picture>

An open [Agent Skill](https://agentskills.io) that makes your AI coding agent build a feature **exactly** to the
business spec and the design: on its own branch, one commit per task, on a live board, where five
expert reviewers must approve every task.

[![License: MIT](https://img.shields.io/badge/license-MIT-131316)](LICENSE)
[![Tests](https://github.com/m7amdelbana/quintgate/actions/workflows/ci.yml/badge.svg)](https://github.com/m7amdelbana/quintgate/actions/workflows/ci.yml)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-open%20standard-7552FA)](https://agentskills.io)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-1FA855)](skills/quintgate/scripts/qg.mjs)

[Quick start](#quick-start) · [How it works](#how-it-works) · [The squad](#the-squad) · [The board](#the-board) · [Real runs](#real-runs) · [Install](#install) · [What's different](#whats-different) · [FAQ](#faq)

<table>
<tr>
<td width="50%"><a href="docs/video/quintgate-feature-story.mp4"><img src="docs/video/quintgate-feature-story-poster.png" alt="Watch one feature go from request to sign-off" width="100%"></a><br><sub><b>One feature, start to finish</b> · 87 s, with sound</sub></td>
<td width="50%"><a href="docs/video/quintgate-ad.mp4"><img src="docs/video/poster.png" alt="Watch Quintgate in 50 seconds" width="100%"></a><br><sub><b>Quintgate in 50 seconds</b> · silent</sub></td>
</tr>
</table>

</div>

## Why

Coding agents are fast, and confidently approximate. Quintgate turns each of their habits into a gate
that refuses to let it through.

| Agents tend to | Quintgate instead |
|---|---|
| Add a "helpful" extra nobody asked for | Every task must serve a numbered acceptance criterion. Nora rejects anything out of scope. |
| Miss a business rule buried in the spec | The spec becomes criteria (`AC-n`) and exact facts (`SF-n`), and the plan is refused until each has a task. |
| Ship a screen that is close to the design | Mike compares the build with the design, measured, in every state, size and theme. |
| Guess when a design, an API or a rule is missing | It asks you, with options and a default, and only the work that needs the answer waits. |
| Dump one huge commit | One task, one scoped commit. Bulk commits, secrets and out-of-scope files are refused. |
| Break an old flow and say "done" | Elias checks every caller, Grace runs the whole suite, and every verdict carries evidence. |

> **Nothing more. Nothing less. Nothing broken.**

## Quick start

```bash
npx skills add m7amdelbana/quintgate
```

Then ask your agent:

```text
Use quintgate to build "Invite teammates" from docs/specs/invites.md and the screens in docs/design/.
```

It opens a branch and a live board, writes a brief, asks you what's missing, gets the plan signed,
then builds task by task through five gates. When everything passes, the board hands you a test
checklist. After you sign off, the whole board is committed to `docs/quintgate/`.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/flow-dark.svg">
  <img alt="Brief, questions, plan, build, five gates, your test, archive" src="docs/assets/flow-light.svg" width="100%">
</picture>

Two parts work together. **The skill** ([`skills/quintgate`](skills/quintgate)) is what any model reads: a
`SKILL.md`, a playbook for each phase, six persona files and expert guides. **The `qg` CLI** is one
zero-dependency Node file that holds the board and **enforces** the process, so the rules don't depend on
how disciplined the model is feeling.

<details>
<summary><b>What the CLI refuses</b></summary>

| Refusal | Why |
|---|---|
| A task that serves no criterion, or a criterion or fact with no task | Nothing more, nothing less |
| A UI task with no design reference and no open design question | Design is never invented |
| An L or XL task, or a dependency loop | Small, reviewable slices |
| Starting a task before the plan is signed, its dependencies are done or its questions are answered | Order and consent |
| Two tasks in progress on the same files | Parallel work never mixes commits |
| Files outside the task's scope, more than 1,000 changed lines, anything that looks like a secret | No drive-by changes, no bulk dumps, no leaked keys |
| Submitting with failing checks, uncommitted changes to the task's files, or no fix after changes were requested | Evidence, not intentions |
| A note over 240 characters, a finding over 220, a comment over 280 | A board people actually read |
| A reviewer at someone else's gate, the builder reviewing their own work, approvals over unverified findings | Independent gates |
| A blocking finding about a problem the task didn't cause | Reviews about this task, not the whole codebase |
| Two commands saving the board at once (the second is told to run again) | Parallel work never loses an update |
| Sign-off without a name, archiving before sign-off | The human decides |

</details>

## The squad

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/squad-dark.svg">
  <img alt="Ada the developer, Elias the engineering manager, Viktor the security engineer, Grace the QA engineer, Mike the UI designer and Nora the product owner" src="docs/assets/squad-light.svg" width="100%">
</picture>

| | Gate | Guards |
|---|---|---|
| **Ada** · Developer | builds | small, honest, tested commits inside the task's scope |
| **Elias** · Engineering Manager | code review | scope, the codebase's own conventions, every caller still working |
| **Viktor** · Security Engineer | code review | access per object and tenant, input, secrets, abuse |
| **Grace** · QA Engineer | QA testing | every criterion as a real test, edge cases, the whole suite |
| **Mike** · UI Designer | UI review | the design, measured, in every state, size and theme |
| **Nora** · Product Owner | acceptance | the brief exactly: every criterion and fact, nothing extra |

Each persona is a Markdown file with a full review procedure and evidence rules. With subagents, each
review round runs in a fresh one that never saw the builder's reasoning: Elias and Viktor review the
code together, Grace tests it and Mike checks the screens, then Nora accepts it.
[Rename them, re-skin them or add your own](docs/customize.md).

## The board

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/board-dark.png">
  <img alt="The live Quintgate board: a sidebar with the feature, progress and the squad, and lanes from To do to Done" src="docs/assets/board-light.png" width="100%">
</picture>

A real development board that the agent writes as it works. It's one HTML file: open it from disk or
serve it live. It needs no account, no server and no internet.

- **Every gate on every card.** Each reviewer's avatar rings green when approved, red when changes are requested.
- **Empty gates fold away**, so the whole flow fits on one screen, and cards glide between lanes as work moves.
- **The full story per task:** criteria, exact facts, how to test, scope, design, commits, findings and the conversation, with evidence.
- **An activity log that reads like `git log`:** one line per event, filtered by person or task.
- **Light, dark or system theme**, right-to-left text, keyboard shortcuts and deep links.

**Mike sends it back. Ada fixes it. Mike verifies.** Every review is a comment with a verdict, findings
that point at a file and line, and evidence. The fix goes straight back to Mike; the earlier
approvals stay:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/thread-dark.png">
  <img alt="A task's conversation: Mike requests changes with three findings and a screenshot, Ada commits the fix, the earlier approvals stay, and Mike verifies each finding" src="docs/assets/thread-light.png" width="100%">
</picture>

When every task has passed, the board hands over to you:

<img alt="Your turn: every task's test steps as a checklist" src="docs/assets/yourturn-light.png" width="100%">

## Real runs

### A speed test page, from one design image

[`examples/speed-test`](examples/speed-test) is a real run: a one-line request and a design image,
built end to end with every review done by a fresh reviewer subagent. Open the
[interactive board](examples/speed-test/index.html) or read [the story](examples/speed-test/README.md).

<img src="docs/assets/speed-test-design-vs-build.png" alt="The design next to the build: the same dial, readout, button, info row and dock" width="100%">

**4 tasks · 8 commits · 44 reviews · 34 findings · signed off.** What was caught before the human saw it:

| Who | What they caught |
|---|---|
| Ada | Uploads of 1 MB and more stalled Chrome, which no test with a fake network could see |
| Ada | The page scrolled sideways at phone width, and a message crossed the resting needle |
| Viktor | One malformed URL crashed the page's local server |
| Mike | A button sitting 1 px too high, a dial face a shade too warm, a message running past the dial's edge |
| Nora, Elias | 19 findings on the plan before any code: unconfirmed limits and copy, missing tests |

**Changing your mind is part of the process.** While testing, the human asked to drop the design's
avatar. Instead of a quiet edit, the request was recorded in their own words (Q-05) and the brief was
updated. Elias and Nora caught that the task card still described the avatar, so the plan was amended
and approved again, and the fix went back through all five gates before sign-off.

### Invite teammates, replayed

[`examples/invite-teammates`](examples/invite-teammates) is a complete, archived run on *Orbit*, a small
fictional team app, produced by the real CLI ([`tools/demo/build.mjs`](tools/demo/build.mjs) replays it).
Open its [`index.html`](examples/invite-teammates/index.html) for the interactive board, or read the
[Markdown story](examples/invite-teammates/README.md).

**6 tasks · 13 commits · 46 reviews · signed off.** What the squad caught before the human saw it:

| Who | What they caught |
|---|---|
| Nora | A "Resend" action slipped into the plan, though resending was out of scope |
| Viktor | Invite tokens stored in plain text |
| Elias | A hand-written query that skipped the soft-delete filter |
| Grace | A double click creating two invites, and revoked links still showing Join |
| Mike | Wrong button radius and colour, no "Sending…" state |
| Nora | A "Copy invite link" button nobody asked for |

<details>
<summary><b>The feature branch</b>: one commit per task, fixes on their own</summary>

```text
docs(quintgate): archive the "Invite teammates" board
fix(members): show invite expiry in the viewer's time zone [T-03]
feat(invites): send the invite email [T-06]
fix(invites): treat revoked invites like expired ones on the accept page [T-05]
feat(invites): accept page for the invite link [T-05]
feat(invites): accept an invite through the API [T-04]
fix(members): remove the copy-link button the brief doesn't ask for [T-03]
fix(members): use the kit Button with its sending state [T-03]
feat(members): send an invite from the members page [T-03]
fix(invites): refuse a second pending invite for the same email [T-02]
fix(invites): look members up through the members repository [T-02]
feat(invites): create and list invites, admins only [T-02]
fix(invites): store only a hash of the invite token [T-01]
feat(invites): store invitations with a 7-day expiry [T-01]
```

</details>

## Install

Quintgate is a standard [Agent Skill](https://agentskills.io). It needs an agent that can run shell
commands, plus **git** and **Node.js 18+**.

| Tool | Install |
|---|---|
| **Any of 70+ agents** | `npx skills add m7amdelbana/quintgate` (`-g` for every project) |
| **Claude Code** | `/plugin marketplace add m7amdelbana/quintgate`, then `/plugin install quintgate@quintgate` |
| **OpenAI Codex** | `codex plugin marketplace add m7amdelbana/quintgate` |
| **Gemini CLI** | `gemini extensions install https://github.com/m7amdelbana/quintgate` |
| **Antigravity CLI** | `npx skills add m7amdelbana/quintgate` |
| **GitHub Copilot** | `copilot plugin install m7amdelbana/quintgate` |
| **Grok Build, OpenCode, Cline, Goose, Factory, Zed, Kilo, Amp, Antigravity** | `npx skills add m7amdelbana/quintgate` |
| **Manual** | `git clone https://github.com/m7amdelbana/quintgate && ./quintgate/install.sh` |

Start it with `/quintgate` (`$quintgate` in Codex), or just describe the feature you want built. Paths
and subagents per tool: [docs/compatibility.md](docs/compatibility.md).

## Building from zero

No spec, no design, no backend? Quintgate writes them first, asks you what only the business can
answer, and records every other decision as an assumption you approve. The guides read like a principal
engineer's notes, not a template:
[from zero](skills/quintgate/guides/from-zero.md) ·
[product](skills/quintgate/guides/product.md) ·
[design](skills/quintgate/guides/design.md) ·
[backend](skills/quintgate/guides/backend.md) ·
[web](skills/quintgate/guides/web.md) ·
[mobile](skills/quintgate/guides/mobile.md) ·
[existing code](skills/quintgate/guides/existing-code.md)

## The CLI

After `init`, the agent drives everything with `node .quintgate/qg.mjs` (`qg` below). You can too:

```text
qg next                    what to do now, with the exact command
qg status                  the board in your terminal
qg show T-03               a task card: criteria, facts, scope, commits, reviews
qg serve --open            the live board at http://localhost:4747
qg prompt T-03             the brief for the next review round, for one reviewer subagent
qg checkout T-03           a clean copy of a task's last commit, to review it while work goes on
qg guide                   the test guide for the whole feature
qg config pace thorough    one subagent per reviewer, for features that deserve it
qg config models viktor=opus   the model each reviewer's subagent runs on
qg init "…" --lane fast     small changes: up to three small tasks, one review round
qg status --json           the board for scripts (also next, show and questions)
```

Full command card: [`SKILL.md`](skills/quintgate/SKILL.md#command-card).

## What's different

Quintgate stands on good ideas: per-task review with subagents
([superpowers](https://github.com/obra/superpowers)), spec-first development
([spec-kit](https://github.com/github/spec-kit), [Kiro](https://kiro.dev)), agile personas
([BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD)) and archived changes
([OpenSpec](https://github.com/Fission-AI/OpenSpec)). It puts them to work on one question: *did we
build exactly what was asked?*

| | What it means for you |
|---|---|
| **The design is a gate** | Mike measures the build against your design in device pixels, in every state, size and theme, and sends back whatever is off. |
| **The business is a gate** | Nora checks every criterion and exact fact (copy, limits, durations) and sends back anything nobody asked for. |
| **Rules live in code** | The `qg` CLI refuses untraced tasks, out-of-scope files, bulk commits, secrets, self-review and sign-off without a human. The rules hold however the model feels that day. |
| **It asks before it guesses** | A missing screen, API or rule becomes a question with options and a recommended answer, and only the work that depends on it waits. |
| **Reviews you can read** | Named reviewers, findings that point at a file and line, and evidence, on a live board instead of buried in an agent's log. |
| **Fast where it's safe** | One reviewer subagent per round, tasks in parallel when their files differ, fixes that go back only to the gate that asked, and a fast lane for small changes. |
| **A record that stays** | The whole board (decisions, reviews, evidence) is committed with the feature, as HTML and Markdown. |
| **Any model, any agent** | Markdown plus one zero-dependency Node file: Claude, GPT, Gemini, Grok or a local model. |

## FAQ

<details><summary><b>Does it work with GPT, Gemini, Grok and local models?</b></summary>

Yes. The skill is Markdown plus a Node script, and `qg next` tells any model the exact next step.
</details>

<details><summary><b>Do I need an agent with subagents?</b></summary>

No. With subagents, each review round runs in a fresh context from `qg prompt`. Without them, the agent
does the reviews itself, one after another, re-reading the persona file and the diff each time.
</details>

<details><summary><b>Isn't five reviews per task slow?</b></summary>

No. One reviewer subagent covers a whole round (code; QA and screens; acceptance), rounds of
different tasks run at the same time, the next task is built while earlier ones are in review, and a
fix goes back only to the gate that asked for it. Notes and findings are capped at a couple of
sentences, so nobody reads essays. `qg config pace thorough` and `qg config rework restart` bring
back one subagent per reviewer and full re-reviews when a feature deserves them. For a small
change, `--lane fast` keeps every gate but runs them in one round, and only you sign the plan.
</details>

<details><summary><b>When shouldn't I use it?</b></summary>

For one-line fixes, questions about code and exploratory spikes. Quintgate is for features that must
match a spec or a design, and for anything you would want reviewed before it ships.
</details>

<details><summary><b>Can I change the squad or the rules?</b></summary>

Yes. Rename or re-skin the personas, add your own, and set the checks, the pace and the limits per
board. See [docs/customize.md](docs/customize.md).
</details>

<details><summary><b>What if I disagree with a reviewer?</b></summary>

You have the final say: answer the escalation question, or waive a finding with
`qg reply F-07 --as you "Accept as is"`.
</details>

<details><summary><b>Does it push code or open pull requests?</b></summary>

Never on its own. It commits on the feature branch and writes a pull-request description; pushing waits
for your go-ahead.
</details>

<details><summary><b>Does anything leave my machine?</b></summary>

No. The CLI makes no network calls and has no telemetry; the live server listens on `127.0.0.1` only.
</details>

## Contributing

Contributions are welcome: bug reports, new guides, sharper personas, support for another agent.

- **Found a bug?** [Open an issue](https://github.com/m7amdelbana/quintgate/issues/new) with what you ran,
  what you expected, and the output of `node .quintgate/qg.mjs doctor`.
- **Found a security problem?** Report it privately, as [SECURITY.md](SECURITY.md) explains.
- **Changing behaviour?** Read [CONTRIBUTING.md](CONTRIBUTING.md) first. The CLI keeps zero
  dependencies, every new rule comes with an end-to-end test, and `SKILL.md` stays under 500 lines.

```bash
npm test                         # the end-to-end tests, each in a throwaway git repository
node tools/release.mjs set 1.2.0 # one version into every manifest (then CHANGELOG, tag, push)
npm run demo                     # rebuild examples/invite-teammates through the real CLI
npm install && npm run assets    # rebuild the README artwork
npm run video                    # re-render the 50-second ad (macOS, with Chrome and Swift)
npm run video:story              # re-render the narrated feature story
./install.sh --link              # use your checkout as the installed skill
```

## Author

<div align="center">

**Mohamed Elbana**<br>
Software Engineer

[![Email](https://img.shields.io/badge/Email-m7amdelbana%40gmail.com-131316?logo=gmail&logoColor=white)](mailto:m7amdelbana@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-m7amdelbana-0A66C2?logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZD0iTTMuNiA4LjZoMy43VjIwLjRIMy42ek01LjQ1IDIuNmEyLjE1IDIuMTUgMCAxIDEgMCA0LjMgMi4xNSAyLjE1IDAgMCAxIDAtNC4zek05LjYgOC42aDMuNTV2MS42MmguMDVjLjUtLjk0IDEuNy0xLjkzIDMuNS0xLjkzIDMuNzUgMCA0LjQ0IDIuNDcgNC40NCA1LjY4djYuNDNoLTMuN3YtNS43YzAtMS4zNi0uMDMtMy4xMS0xLjktMy4xMS0xLjkgMC0yLjE5IDEuNDgtMi4xOSAzLjAxdjUuOEg5LjZ6Ii8%2BPC9zdmc%2BCg%3D%3D)](https://www.linkedin.com/in/m7amdelbana/)
[![GitHub](https://img.shields.io/badge/GitHub-m7amdelbana-181717?logo=github&logoColor=white)](https://github.com/m7amdelbana)
[![Phone](https://img.shields.io/badge/Phone-%2B20%20114%20933%206618-1FA855?logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNOC41IDEuNWg3YTIuNSAyLjUgMCAwIDEgMi41IDIuNXYxNmEyLjUgMi41IDAgMCAxLTIuNSAyLjVoLTdBMi41IDIuNSAwIDAgMSA2IDIwVjRhMi41IDIuNSAwIDAgMSAyLjUtMi41ek04IDQuNXYxM2g4di0xM3pNMTAuNSAxOS4yaDN2MS40aC0zeiIvPjwvc3ZnPgo%3D)](tel:+201149336618)

If Quintgate helps you ship what was asked, a star helps others find it.

</div>

## License

[MIT](LICENSE) © 2026 Mohamed Elbana: use it, change it and ship it, even commercially, as long as the
copyright notice stays.

| Part | License |
|---|---|
| The skill, the `qg` CLI, the board, the docs and the artwork | [MIT](LICENSE) |
| The bundled fonts: Hanken Grotesk, Bricolage Grotesque, JetBrains Mono | [SIL Open Font License 1.1](skills/quintgate/assets/fonts/OFL.txt) |
| The videos in [`docs/video`](docs/video) | Watch and share them; the narration is a macOS system voice, so don't reuse the audio |

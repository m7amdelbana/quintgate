# Intake: from a request to a brief

The brief is the contract for the whole feature. Every task, every review and the final
sign-off are checked against it, so it has to say exactly what the business wants, where
each requirement comes from, and what is deliberately left out.

**Contents:** read the sources · the definition of ready · write the brief · ask the
questions · when sources disagree · when the human says "just decide"

## 1. Read the sources before writing anything

Collect every source of truth and read it, not just the request:

- **The request itself**: the ticket, the message, the user story.
- **Specs**: PRD, BRD, product docs, the acceptance criteria in the ticket.
- **Designs**: design-file frames, exported images, a design system, screenshots of an
  existing screen it must match.
- **Contracts**: OpenAPI/GraphQL schemas, API docs, the existing endpoints it calls.
- **The code it touches**: the feature's neighbourhood, one similar feature to copy, the
  project's instruction files (AGENTS.md, CLAUDE.md, CONTRIBUTING, ADRs).
- **The project's standards**: `docs/quintgate/standards.md`, if it exists. Every reviewer
  checks the work against it. In an existing codebase without one, offer to write it from
  `templates/standards.md` once; it then serves every feature after this one.
- **The business's words**: how the product already names these things on screen.

If a design file or document is linked but you can't open it, that is an `access` question.
Don't describe a design you haven't seen.

## 2. The definition of ready

Copy this into your notes and tick it honestly. Every unticked line becomes a question or
an explicit assumption.

```text
[ ] Goal in one sentence: who gets what, and why it matters to the business
[ ] Every behaviour a person can observe is an AC-n line with a source
[ ] Every exact value (copy, limits, durations, roles, formats, prices) is an SF-n line
[ ] Every new or changed screen has a design reference (frame, image or design system)
[ ] Every endpoint it calls or adds has a contract, existing or written in the brief
[ ] Who can do what, and what everyone else sees instead
[ ] Empty, loading, error and offline states are specified or covered by the design system
[ ] Where the data lives, what migrates, what happens to existing data
[ ] The obvious neighbours are listed as out of scope
[ ] A safe place to run and test it (local or test environment, test accounts), never production
```

## 3. Write the brief

Start from [templates/brief.md](../templates/brief.md) and save it as
`.quintgate/<slug>/brief.md`, then run `qg brief .quintgate/<slug>/brief.md`.

**Acceptance criteria (`AC-n`)** describe behaviour a person can check, one per line:
`AC-3: A member who opens an expired invite sees "This invite has expired" and a button to
ask the admin for a new one. (source: spec §2.4)`

- Write "actor does X → sees Y", not implementation (`uses Redis` is not a criterion).
- One behaviour per line. If a line has "and", it is probably two lines.
- Cite the source in `(source: …)`. A criterion that only came from the human's answer
  cites the question: `(source: Q-02)`.
- Never add a criterion the sources don't support. That is how extras sneak in.

**Spec facts (`SF-n`)** are the exact values reviewers check character by character: copy
("Send invite", not "Invite"), limits (20 invites a day), durations (7 days), roles
(Admin, Member), formats, thresholds. Quote copy exactly as the source writes it.

**Out of scope** names the neighbours a helpful developer would be tempted to build:
"Resending an invite", "Bulk CSV import", "Invite links without an email". Nora rejects
anything on this list.

**Assumptions** are decisions you made where no source exists. Each one is confirmed by the
human when they approve the plan, or asked as a question first if it changes behaviour.

## 4. Ask the questions

Ask when the answer changes what gets built and no source answers it. First look in the
code and the documents yourself; never ask what you can find.

```bash
qg ask design "There's no design for the invite dialog's error state (email already a member). \
Use the inline field error from the sign-up form, or will you send a design?" \
  --options "Use the sign-up form's inline error|I'll send a design" \
  --default "Use the sign-up form's inline error" --why "Blocks the dialog task (T-03)."
```

- **Types:** `business` (rules), `design` (screens, states, copy), `api` (contracts),
  `data` (sources, migrations, existing data), `access` (credentials, environments),
  `decision` (a trade-off only the business can make), `other`.
- **One batch.** Collect every question, then send them in one message, word for word as
  `qg questions` prints them, and wait. A drip of questions wastes the human's day.
- **Make them answerable in seconds:** concrete, with options, a recommended default and
  what it blocks. Bad: "Any preferences for the invite flow?" Good: "Should an invite
  expire? The spec says 'about a week'. (a) 7 days (b) never (c) admin chooses."
- **Blocking is explicit:** before the plan exists, questions block planning; later, pass
  `--blocks T-xx` for the tasks that must wait. Work that doesn't depend on the answer
  carries on.
- Record each answer with the human's own words: `qg answer Q-02 "7 days, like Slack"`.

## 5. When sources disagree

Quote both and ask (`qg ask business`). Don't pick the one that is easier to build. Typical
conflicts: the design shows a field the spec doesn't mention; the API returns a value the
screen formats differently; the ticket and the PRD give different limits.

## 6. When the human says "just decide"

Decide like an expert, using the guides (product, design, backend). Write each decision in
the brief's assumptions with a one-line reason, and point it out when you ask for plan
approval. The decision is yours, but the human still approves it.

# From zero: no spec, no design, no backend

Sometimes the request is one line ("build me a team task app") and nothing exists yet: no
spec, no screens, no API. Quintgate still builds to a spec and a design. You write them
first, the human confirms them, and the squad holds the build to them exactly like it would
hold it to documents a product team wrote.

## The one rule

Every decision is one of three things:

1. **In a source**: the human's request, an answer to a question, a document they shared.
2. **Asked**: `qg ask <type> "…"` with options and a default, and the work waits.
3. **Assumed and recorded**: written in the brief's Assumptions with the reason, so the
   human sees it when they approve the plan and can overturn it in one sentence.

There is no fourth kind. "I just picked something reasonable" is how a build drifts from
what the business wanted without anyone noticing.

## The order

Work through these in order. Each step produces something the next step builds on, and
each one ends with a human decision, so a wrong turn costs one message instead of a rewrite.

| Step | You produce | Guide | Ends when |
|---|---|---|---|
| 1. Product | `brief.md`: goal, actors, AC-n, SF-n, out of scope | [product.md](product.md) | The human answers the business questions |
| 2. Design | A direction, tokens, components, screen references | [design.md](design.md) | The human picks a direction |
| 3. Architecture | Short decision records and a data model | [backend.md](backend.md) | The human accepts the stack and the hard choices |
| 4. Backend | The API contract, then the build | [backend.md](backend.md) | Normal gates, task by task |
| 5. Clients | Web and mobile screens | [web.md](web.md), [mobile.md](mobile.md) | Normal gates, task by task |

Steps 1 to 3 happen during intake (playbook/intake.md). Steps 4 and 5 are ordinary
Quintgate tasks with the five gates. The design and the decision records live in the
repository (`docs/design/`, `docs/decisions/`) so reviewers can point at them.

## Step 1: Product

Write the brief from the request alone, then find the holes. Ask about what only the
business can know, in one message, no more than five questions, each multiple choice with
a default:

- Who uses it, and which single job must work on day one?
- Limits, roles and money: who may do what, how much, how often, for how long?
- What does "done" look like for the human: the moment they would show it to someone?

Decide yourself (and record) the things the market has already settled: email addresses
are case-insensitive, reset links expire, lists are paginated, times are stored in UTC.

## Step 2: Design

Don't open an editor and start styling. Study three to five products that solve the same
job well, note the patterns (not the pixels), and write a one-paragraph direction:
density, tone, how it should feel to use. Then build the smallest design system that keeps
every screen consistent: tokens, the dozen components the feature needs, and every state.

Ask the human (`qg ask design`):
- Brand assets: a logo, colours or fonts that must be used?
- Light, dark or both? Which languages, and any right-to-left?
- Two directions at most, side by side, with a recommended one.

Export each screen (an image or an HTML mock) to `docs/design/`, and point each UI task's
`design` field at it. From then on Mike reviews against those files, as if a designer had
made them.

## Step 3: Architecture and data

Write one short decision record per choice that would be expensive to reverse: language
and framework, data store, auth, hosting, how tenants are separated. Each record has the
context, the options considered, the choice and the reason. Prefer boring, well-supported
defaults; novelty is a cost the human didn't ask to pay.

Ask (`qg ask decision`) only what constrains the choice: languages the team can maintain,
where it must run, budget, data that must stay in a region, compliance rules.

Model the data before any endpoint: every record's owner (which tenant), its identifier
(and whether that identifier ever leaves the system), its lifecycle from creation to
closed, and what must never change once written.

## Steps 4 and 5: Build

Now the feature is a normal Quintgate feature: plan the tasks, get the plan signed, and
build them one at a time through the five gates. Backend tasks first when the clients need
them, but always in vertical slices a person can test (playbook/planning.md).

## What to ask and what to decide

| Topic | Ask the human | Decide and record |
|---|---|---|
| Who the users are, what they pay, what they may do | Always | Never |
| Exact words the product shows (names, statuses, errors) | When they carry business meaning | Ordinary interface copy, in the product's voice |
| Limits, durations, quotas, prices | Always | Never |
| Visual direction | Offer two, recommend one | The token values within the chosen direction |
| Stack and hosting | When there are real constraints | Mainstream defaults otherwise |
| Conventions every product follows | No | Yes, listed under Assumptions |

## Traps

- **Designing in code.** Screens built before a direction is chosen get rebuilt. Agree on
  the direction first, then build.
- **Twenty questions.** A wall of questions gets skimmed. Ask the five that change the
  build; record the rest as assumptions the human can overturn.
- **Silent defaults.** An unrecorded assumption is drift with a delay. Write it down.
- **Copying a competitor.** Learn the pattern; never copy logos, illustrations, copy or
  layouts pixel for pixel. The result must be the human's product, not someone else's.
- **Gold plating from zero.** With no spec, everything looks in scope. The out-of-scope
  list matters most here: write the obvious neighbours into it.

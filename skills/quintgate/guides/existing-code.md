# Existing code: nothing broken

In a codebase that already works, the new feature is rarely what goes wrong. What goes
wrong is the old flow nobody looked at: the second app that kept a copy of the changed
component, the report that read a renamed field, the hook that rewrote a record on save.
"Nothing broken" is a method, not a hope.

**Contents:** [Read before you write](#read-before-you-write) · [Copies of the same layer](#copies-of-the-same-layer) ·
[Pin old behaviour first](#pin-old-behaviour-first) · [Change compatibly](#change-compatibly) ·
[Registries and allow-lists](#registries-and-allow-lists) · [Verify the verifier](#verify-the-verifier) ·
[Config and generated files](#config-and-generated-files) · [Every commit is deployable](#every-commit-is-deployable) ·
[Acceptance stories](#acceptance-stories) · [Never production](#never-production) ·
[Bugs you find on the way](#bugs-you-find-on-the-way) · [Checklist](#checklist)

## Read before you write

Before changing a line, map the neighbourhood:

1. **The project's own rules.** Instruction files (AGENTS.md, CLAUDE.md), CONTRIBUTING,
   decision records, lint and format configs. They outrank your habits.
2. **Callers.** Search for every symbol you will change: function and type names, route
   paths, event names, translation keys, database columns, feature-flag names. Search
   strings, not just imports; dynamic lookups don't show up in a call graph.
3. **The pattern to copy.** One existing feature that does something similar. Match its
   structure, naming, error handling and tests, even where you'd have done it differently.
4. **Data flows.** Where the data comes from, who else writes it, who reads it later
   (reports, exports, jobs, other services).

Write what you found in your plan comment on the task, so Elias can check it.

## Copies of the same layer

Many codebases keep copies of the same code: a shared kit copied into several apps, a
web and a mobile client, a server rule mirrored in the client for instant feedback, a
generated SDK. A fix in one copy usually needs the same fix in the others. Find the copies
before you change one, and either port the change to all of them in the same task or say
on the card why one is left alone. If two copies must stay identical, a test that compares
them is cheaper than remembering.

## Pin old behaviour first

Before changing legacy behaviour, write characterization tests that pin what it does
today, quirks included. Then change it deliberately, and update only the assertions the
brief asked you to change. A test that fails unexpectedly is information: something
depended on that behaviour.

## Change compatibly

- **APIs:** add, don't change. New fields are optional, old fields keep their meaning,
  removals go through deprecation. Mobile apps in people's pockets call your API for
  months after you ship.
- **Databases:** expand, migrate, contract (see [backend.md](backend.md)). Never rename or
  drop something running code reads in the same release.
- **Events and messages:** consumers you don't own may parse them. Version the payload.
- **Config and settings:** a new setting's default preserves today's behaviour.
- **Risky changes** ship behind a flag that is off by default, and the flag is removed once
  the change is live.
- **Records:** change the field you mean to with a targeted update. Reading a partial
  record and saving it back can wipe or regenerate fields the read didn't load.

## Registries and allow-lists

Codebases often hold central lists: routes, permissions, plan allow-lists, export and
backup registries, dependency injection, translation namespaces, feature flags. A new
thing that isn't added to its registry is silently missing: blocked by a deny-by-default
gate, absent from backups, surviving a reset. Grep for how an existing sibling is
registered and register yours the same way, in the same commit.

## Verify the verifier

A green check is only evidence if it checked your change:

- A type-check run against a config that includes no files passes with nothing checked.
  Confirm the command covers the files you changed.
- A test run that suddenly reports fewer tests than before is a finding, not a pass.
- Run the specific test file you added and watch it fail without your change, then pass
  with it.
- A linter scoped to `src/` says nothing about `app/`.

## Config and generated files

- Edit config files (JSON, YAML, TOML, plists) textually, changing only the lines you mean
  to. Parsing and re-serialising a file drops comments, reorders keys and churns the diff.
- Regenerate generated files (clients, lockfiles, schema types, snapshots) with the
  project's own generator, never by hand, and list them in the task's scope.

## Every commit is deployable

Someone may pull, deploy or release while you work. Every commit leaves the branch working:
no half-applied migrations, no feature visible before its flag, no build that only passes
once the next task lands. Order the tasks so each one is safe on its own.

## Acceptance stories

If the project keeps end-to-end stories (use cases, e2e suites, test plans that agents or
people run), a feature that changes what people do updates those stories in the same
work: a new flow gets a new story, changed screens and labels are fixed in every story that
walks through them, a removed feature's stories are retired. Story ids are never reused.

## Never production

Run and test against a local or test environment with seed data. Don't point a
development build, a test or a migration at production, don't copy real customer data into
fixtures, and don't call real third-party services from tests: use fakes. If a fix can only
be verified in production, that is a question for the human, with a plan.

## Bugs you find on the way

You will find unrelated bugs. Don't fix them inside the task: a drive-by fix is unreviewed
scope that can break something else. Note each one on the board
(`qg comment T-xx --as ada "Out of scope: …"`), and the human decides whether it becomes
a task.

## Checklist

- [ ] Project rules read; every caller of what changes found and checked.
- [ ] The pattern to copy identified and followed.
- [ ] Copies of the same layer found; the change ported or the exception explained.
- [ ] Legacy behaviour pinned by tests before it changed.
- [ ] API, schema, event and config changes are backward compatible.
- [ ] New things registered in every registry their siblings are in.
- [ ] Each check confirmed to cover the changed files.
- [ ] Config edited textually; generated files regenerated by the tool.
- [ ] Each commit deployable on its own.
- [ ] Acceptance stories updated with the feature.
- [ ] Nothing ran against production.

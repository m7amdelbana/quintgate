# Backend: APIs and data like the experts

Most backend drift isn't a wrong algorithm. It's an error nobody can translate, a number the
client was trusted with, a record that reopened, or an identifier that changed under a link
someone printed. This guide is the set of decisions experienced teams make once and keep.

**Contents:** [Contract first](#contract-first) · [Resources and naming](#resources-and-naming) ·
[The error envelope](#the-error-envelope) · [Validation at the boundary](#validation-at-the-boundary) ·
[Access](#access) · [The server decides](#the-server-decides) · [State and concurrency](#state-and-concurrency) ·
[Ledgers](#ledgers) · [Identifiers that leave the system](#identifiers-that-leave-the-system) ·
[Time](#time) · [Lists](#lists) · [Data changes](#data-changes) · [Dangerous operations](#dangerous-operations) ·
[Logs and secrets](#logs-and-secrets) · [Jobs](#jobs) · [AI features](#ai-features) · [Testing](#testing) ·
[Checklist](#checklist)

## Contract first

Write the contract before the handler: an OpenAPI or GraphQL schema in the repository,
with an example request and response for every endpoint, including the error responses.
Reviewers check the code against the contract, and the client tasks build against it
before the server exists. A contract change is a reviewed change like any other.

## Resources and naming

- Plural nouns for collections (`/invites`, `/projects/{id}/members`). Nest only to show
  ownership, one level deep.
- Actions that aren't plain updates are sub-resources with a verb:
  `POST /invites/{id}/revoke`, `POST /invoices/{id}/pay`. They are easier to authorize,
  audit and make idempotent than a `PATCH` that happens to change a status.
- One casing for JSON fields everywhere. Timestamps are ISO 8601 in UTC. Money is an
  integer of the smallest unit plus a currency code, never a float.
- Identifiers are opaque strings. Don't expose auto-increment ids that leak volume or
  invite guessing.

## The error envelope

Every error has the same shape, and its `code` is part of the contract:

```json
{ "error": { "code": "INVITE_EXPIRED", "message": "Invite expired at 2026-03-01T10:00:00Z", "meta": { "inviteId": "inv_8f2" } } }
```

- **`code`** is stable, uppercase and specific. Clients map it to translated, friendly
  text. Tests assert codes, never messages.
- **`message`** is for developers and logs. Clients never show it to people, because it
  is untranslated and can leak internals.
- **`meta`** carries what a client needs to place the error: `field: "email"` puts it
  under the right input, `index: 3` points at the bad line of a batch.
- A new code is a contract change: add its client mapping and translations in the same
  feature.

Status codes: 400 for input that will never be valid, 401 not signed in, 403 signed in but
not allowed, 404 not found (also for "exists but not yours", so ids can't be probed), 409
for state conflicts (already accepted, record closed), 429 with `Retry-After`, and 5xx only
for faults on the server's side.

## Validation at the boundary

Every endpoint validates its input with an explicit schema before any logic runs: types,
lengths, ranges, formats, enums. A malformed id or an impossible date answers 400 with a
code. A database driver throwing a 500 at bad input is a bug, and so is an invalid date
silently read as "no filter", which turns a report into an all-time report.

Decide once whether unknown fields are stripped or rejected, and never let the body set
what the server owns: `ownerId`, `tenantId`, `role`, `price`, `status`, timestamps.

## Access

- Authentication on every route, job and socket event. Every sign-in path ends in the same
  account checks (disabled, locked, pending, unverified). A new path that skips them is a
  hole.
- Authorization per object: can this caller act on this record? The tenant comes from the
  session, never from a parameter, and every query is scoped by it.
- Deny by default. A new route is reachable only after it is added to the allow-list of
  each plan or role that should reach it. If the client keeps its own copy of that list,
  a test compares the two so they can't drift apart.
- Hiding a button is not access control. The server refuses regardless of the UI.

## The server decides

Anything that costs money, grants rights or enforces a limit is computed on the server:
prices, totals, discounts, taxes, quotas, permissions, availability. The server ignores the
client's number, recomputes, stores the result and returns it. A client that sends an
item's price is sending a suggestion the server throws away.

The same holds for business settings with defaults and overrides (a branch inheriting a
workspace setting): one function computes the effective value, and every code path reads
that function, never the raw field.

## State and concurrency

- Statuses move through explicit transitions. Write them down; reject the others with 409.
- Closed records (cancelled, refunded, revoked) never reopen. A later request that would
  reopen one answers 409 with a code.
- Claim a transition atomically: `UPDATE invites SET status='accepted' WHERE id=$1 AND
  status='pending' RETURNING *`. No rows means someone else won; answer 409. Two clicks
  never process twice.
- Creates accept an idempotency key (a header, or a client-generated id unique per
  tenant). A repeat returns the original result instead of a duplicate. This is what makes
  retries, flaky networks and offline sync safe.

## Ledgers

Points, credits, stock and balances are ledgers, not counters:

- Every change is an append-only entry with its reason and actor. Entries are never
  edited or deleted; a correction is a new entry.
- An operation records exactly what it took, and its reversal gives back exactly that,
  not a recomputation from today's rules.
- A cached balance is derived from the ledger and never set directly. No create or update
  path writes it.
- Unique constraints stop double effects: one earn per order, one reversal per entry.

## Identifiers that leave the system

Some identifiers live outside your database: in emails, on paper, in QR codes or short
links, in other systems' records, in bookmarks. Once one leaves, it must never change or be
reused.

- Protect them in the data layer so no save can change or clear them.
- When a change is truly intended, keep the old value as an alias that still resolves.
- Update single fields with targeted updates. Reading a partial record (a projection that
  leaves the identifier out) and saving it back can trigger "fill in if missing" logic and
  mint a new identifier, breaking every copy outside.

## Time

Store instants in UTC. Decide "today", opening hours, deadlines, schedules and report day
boundaries on the business's clock, from a configured time zone, never the server's and
never the device's. Report endpoints accept a time zone and fall back to the business's.
Test the day a deadline crosses a daylight-saving change.

## Lists

Paginate everything that can grow: cursors for feeds and anything that changes while
being read, offset only for small, stable sets. Cap the page size. Sort by a stable key
with a tiebreaker (`created_at, id`) so pages never repeat or skip. Totals are often
expensive: return them only when a screen needs them.

## Data changes

- Migrations are reversible, or ship with a written roll-forward plan.
- Change shapes in three steps: expand (add the new column), migrate (backfill in batches,
  idempotently), contract (remove the old one in a later release). Running code never
  meets a column that vanished in the same deploy.
- Every new tenant-scoped table is registered wherever the system enumerates tenant data:
  export, import, backups, account deletion, factory reset, duplicate merges. A table that
  isn't there leaks into a "fresh start" or goes missing from a backup.

## Dangerous operations

Wiping a tenant, restoring a backup, deleting an account, mass changes: require a typed
confirmation phrase, the account password checked on the server, a strict rate limit that
counts failures, and a snapshot taken first (if the snapshot fails, abort). Audit every
attempt, failures included; that's your intrusion signal. Passwords travel in request
bodies, never in query strings.

Backups carry a format version and a checksum. Restore checks both and refuses on a
mismatch.

## Logs and secrets

Secrets come from the environment and never appear in code, fixtures or responses.
Logs are structured, with a request id. A redaction step removes any key containing
password, token, secret, apikey, authorization, cookie or similar, both when the log is
written and when it is shown, and a test covers it. Name new sensitive fields so the rule
catches them.

Responses keep one envelope. If the client unwraps `{ data }`, extra results go inside
`data`, or they're silently dropped. Binary downloads live on paths the JSON middleware
skips.

## Jobs

Background jobs are idempotent (safe to run twice), retried with backoff, sent to a
dead-letter queue after the last retry, and observable: you can see what's queued,
running and failed. Scheduled jobs run on the business's clock and are safe if two
instances start at once.

## AI features

- Every number the AI says comes from a tool or query on the server, computed like the
  matching report. The model never produces figures from its own head.
- The model name and its settings are configuration, never hard-coded.
- Usage limits are enforced on the server, per tenant, before the call.
- Tests and local runs use a fake provider. Never call a paid model from a test.

## Testing

Unit-test the rules (transitions, pricing, limits). Integration-test against a real
database in a container, not mocks of it. Contract tests assert status codes and error
codes. Run everything against a local environment with seed data. Production data and
production services are never a test fixture.

## Checklist

- [ ] The contract (with error examples) is in the repo and matches the code.
- [ ] Every error has a stable code, a client mapping and translations.
- [ ] Input is validated by a schema; bad input answers 4xx, never 5xx.
- [ ] Every query is scoped to the caller's tenant; new routes are deny-by-default.
- [ ] The server computes every price, total, limit and permission.
- [ ] Transitions are explicit and claimed atomically; closed records stay closed.
- [ ] Creates are idempotent; ledgers are append-only.
- [ ] Identifiers that leave the system can't change; single fields use targeted updates.
- [ ] Time uses the business's zone; pagination is stable.
- [ ] Migrations are reversible; new tenant data is registered everywhere it must be.
- [ ] Secrets are redacted in logs; dangerous operations are gated and audited.

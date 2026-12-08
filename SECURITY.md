# Security

## What Quintgate runs on your machine

- **The `qg` CLI** (`skills/quintgate/scripts/qg.mjs`): one Node file with no dependencies. It reads
  and writes files under `.quintgate/` and `docs/quintgate/`, runs `git`, and runs the check
  commands *you* configure (`qg config checks …`). It makes no network calls and has no telemetry.
- **The live board** (`qg serve`): a small HTTP server on `127.0.0.1` only. It serves the board
  folder and image files from your repository (never anything under `.quintgate/` other than the
  board, and only image types from elsewhere). Stop it with Ctrl+C.
- **The board** (`index.html`): a static page. It renders board text as text, never as HTML.
- **The skill's Markdown files**: instructions your agent reads. Review them like any code you
  run: an agent follows what a skill says.

The CLI refuses commits that look like they contain secrets (keys, tokens, `.env` files), but it
is a guard rail, not a secret scanner. Keep your own scanning in CI.

## Reporting a vulnerability

Please report it privately through
[GitHub's security advisories](https://github.com/m7amdelbana/quintgate/security/advisories/new),
not in a public issue. Include the version (`qg version`), what you ran and what happened. You'll get
an answer within a week, and a fix or a plan for one as soon as it is confirmed.

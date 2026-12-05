# Working on this repository

Quintgate is an Agent Skill (`skills/quintgate/`) plus its zero-dependency CLI
(`skills/quintgate/scripts/qg.mjs`) and board (`skills/quintgate/assets/board.html`).

- Run `npm test` after every change. Tests drive the real CLI in throwaway git repositories.
- Keep `qg.mjs` dependency-free and compatible with Node 18+. Refusals use
  `refuse(title, why, next)`: say what happened, why, and the command to run instead.
- Keep `SKILL.md` under 500 lines and its frontmatter to the open-standard fields (`name`,
  `description`, `license`, `compatibility`, `metadata`).
- The board is one self-contained HTML file: no external scripts, fonts or images.
- After changing the board or what the CLI records, run `npm run demo` and refresh the screenshots
  in `docs/assets/`. After changing avatars or the art, run `npm install` once, then `npm run assets`.
- Follow the visual identity in CONTRIBUTING.md: the three bundled typefaces, one hue per persona,
  status colours with one meaning each, rounded-square avatars and tiles, no decorative cards.
- Examples stay generic and fictional. No real companies, people or products.
- Commit messages are conventional (`feat(cli): …`, `fix(board): …`, `docs: …`).

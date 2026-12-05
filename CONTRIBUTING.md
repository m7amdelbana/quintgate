# Contributing

Thanks for helping make Quintgate better. A few principles keep it what it is.

## Principles

- **Zero dependencies.** `qg.mjs` and the board run with nothing but Node 18+ and git. Don't add a
  package; write the twenty lines instead.
- **Rules live in code when they can.** If the skill says "never", the CLI should refuse it, with a
  message that says what happened, why, and what to do instead. Prose is for judgement; code is for
  rules.
- **Every rule has a reason.** In the skill files, pair each "never" with the alternative and the
  consequence. Agents follow rules they understand.
- **SKILL.md stays under 500 lines.** Detail goes into the playbook, the guides or the persona files,
  linked one level deep.
- **Generic examples.** The skill serves every kind of product. Keep examples neutral (invites,
  projects, billing, files) and never time-sensitive.
- **Test what you refuse.** A new refusal or gate gets an end-to-end test in `tests/qg.test.mjs`.

## Working on it

```bash
npm test            # end-to-end tests: each one drives the real CLI in a throwaway git repository
npm run demo        # rebuild examples/invite-teammates through the real CLI
npm install         # once, before the next line: the art build outlines text with opentype.js
npm run assets      # rebuild the README artwork (hero, squad, flow) from the avatars and fonts
./install.sh --link # use your checkout as the installed skill while you work on it
```

## The visual identity

- **Type:** Hanken Grotesk for text, Bricolage Grotesque for headings, JetBrains Mono for ids and
  code, all under the SIL Open Font License. `init` embeds them into every board
  (`skills/quintgate/assets/fonts`); the README art uses TTF copies (`tools/fonts`) to turn text into
  outlines, because GitHub blocks fonts inside images.
- **Colour:** each persona owns one hue (Ada blue, Elias violet, Viktor coral, Grace amber, Mike pink,
  Nora teal) and each lane uses its gate's hue. Status colours mean one thing each: green approved,
  red changes or blocked, amber re-check.
- **Shapes:** avatars and tiles are rounded squares (30% radius); cards 12 px, lanes 16 px, panels
  18 to 20 px. Glossy tiles carry one glyph each and are the only decoration.
- **Restraint:** no gradients behind text, no emoji, no decorative cards. If something on a screen
  doesn't help someone decide or act, it goes.

The README screenshots come from the demo: run `npm run demo`, then open
`tools/demo/snapshots/*/index.html?static=1&theme=light` (or `examples/invite-teammates/index.html`)
and capture them at 1440 px wide.

## Pull requests

- One change per pull request, with the reason in the description.
- `npm test` passes; new behaviour has a test.
- If you change what the board shows or what the CLI records, rebuild the demo and the screenshots.
- If you change a persona, keep the frontmatter fields the board reads: `id`, `name`, `role`, `gate`,
  `color`, `motto`, `checks` (and `plan: true` for plan reviewers).

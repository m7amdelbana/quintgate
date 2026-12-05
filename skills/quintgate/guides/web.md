# Web: front ends that feel engineered

A good web front end is mostly invisible: it's fast, it never lies about the state of the
data, it never loses what someone typed, and it works with a keyboard and in every language
the product ships. This guide covers the decisions behind that.

**Contents:** [Structure](#structure) · [Server data](#server-data) · [Errors](#errors) ·
[Forms](#forms) · [Accessibility](#accessibility) · [Performance](#performance) ·
[Theming](#theming) · [Languages and direction](#languages-and-direction) ·
[URLs](#urls) · [Search engines and link previews](#search-engines-and-link-previews) ·
[Security](#security) · [Testing](#testing) · [Checklist](#checklist)

## Structure

- Organise by feature (`src/invites/…`), not by file type. A feature folder holds its
  screens, components, hooks, API calls, tests and translations.
- One API client for the whole app, with interceptors for auth, error mapping and retries.
  Screens never call `fetch` directly.
- Base URLs come from configuration. Links you send to people (emails, receipts, shared
  pages) are built from the configured public origin, never from `window.location.origin`,
  which is wrong as soon as the app and the public site live on different domains.
- Reuse the design system's components (see [design.md](design.md)). A screen that needs
  something new adds it to the system first.

## Server data

- Keep server data in a query cache (TanStack Query, SWR, Apollo, RTK Query or the
  framework's loader), separate from local UI state.
- **A list is loading until its first answer.** Use a "loaded once" state, not a `loading`
  flag that starts false, or the screen flashes "No invites yet" before the request even
  starts. A screen with two sources waits for both.
- **A failed load is never "nothing here".** Show an error state with Try again when there
  is no data; when there is stale data, keep it on screen with a "Couldn't refresh" notice.
  Services reject on server errors; never catch an error and return `[]`.
- Don't refetch on window focus or reconnect for screens that fill a form from the server:
  the refetch overwrites what the person is typing. Opt live lists in deliberately.
- Optimistic updates only when you can roll them back, and roll back visibly.
- Cancel requests the person no longer needs (they changed the filter, left the page).

## Errors

- An error boundary per route, so one broken widget doesn't blank the app.
- Map server error codes to translated text in one place. Never show the server's raw
  `message`.
- Tell three cases apart: offline or unreachable ("You're offline", retry when back),
  server fault ("Something went wrong on our side", retry), and refusal (a 4xx with a code:
  explain it, don't retry).
- A 401 sends the person to sign in and brings them back to the same place afterwards.

## Forms

- Labels always visible, validation on blur and submit, errors placed under the field
  using the server's `meta.field`.
- The submit button shows progress and can't be pressed twice; the server is idempotent
  anyway (see [backend.md](backend.md)).
- On failure, everything the person typed is still there. Navigating away from unsaved
  changes asks first.
- Disabled buttons say why, nearby. A silent disabled button is a dead end.

## Accessibility

- Semantic HTML first: real buttons, links, lists, headings in order, one `h1`, landmarks.
  ARIA only fills gaps that HTML can't.
- Focus moves on purpose: to the new page's heading after navigation, into a dialog when it
  opens, back to the trigger when it closes.
- Everything works with a keyboard; focus is always visible; nothing traps it except a
  modal dialog.
- Run an automated checker (axe) in CI, then test by hand with a keyboard and a screen
  reader. The automated check catches about a third of real problems.

## Performance

Budgets, measured at the 75th percentile on a mid-range phone:

| Metric | Budget |
|---|---|
| Largest Contentful Paint | under 2.5 s |
| Interaction to Next Paint | under 200 ms |
| Cumulative Layout Shift | under 0.1 |

How to stay inside them:

- Ship less JavaScript: split by route, lazy-load what isn't on screen, check the bundle
  report when a dependency is added.
- Images have width and height (or an aspect ratio), modern formats and lazy loading below
  the fold. Reserve space for anything that loads late, so nothing jumps.
- Fonts: subset per script (`unicode-range`), `font-display: swap`, preload only the face
  used above the fold.
- Virtualise long lists. Debounce search inputs. Keep work off the main thread during
  typing.

## Theming

Design tokens are CSS custom properties. Light and dark are two sets of values, switched by
`prefers-color-scheme` and an explicit choice the person can make and the app remembers. No
component contains a raw colour. Test every screen in both themes; dark mode is where
missing tokens show up.

## Languages and direction

- All copy goes through the translation system, with plural rules, never string
  concatenation. Every key ships in every language the product supports.
- Use logical CSS properties (`margin-inline-start`, `inset-inline-end`) so right-to-left
  layouts mirror themselves. Mark user-written text with `dir="auto"`.
- Format dates, numbers, currencies and relative times with `Intl`, in the person's locale
  and the business's time zone.
- In font stacks, list the face for the main script first and the face for the other
  script second, unless one face covers both well.

## URLs

- Every state worth sharing has a URL: the selected item, the tab, the filters. Back and
  forward work.
- Moved pages answer with a 301 to the new address. Links people already shared or printed
  keep working forever.
- A real 404 page that helps the person go somewhere useful.

## Search engines and link previews

- Only public pages are indexable (sign-in, marketing, help, legal), each with a title,
  description and canonical URL. Signed-in screens carry `noindex`.
- Don't block a `noindex` page in `robots.txt`: a blocked crawler can't see the `noindex`
  and the page stays listed. Block crawling only where nothing should ever be read.
- Link-preview bots (chat apps, social networks) don't run JavaScript. The preview tags and
  image must be in the HTML the server sends.

## Security

- Nothing secret in the bundle: everything shipped to the browser is public.
- Never inject user content as HTML (`dangerouslySetInnerHTML`, `v-html`) without a
  sanitiser. Prefer text.
- Session tokens in `HttpOnly`, `Secure`, `SameSite` cookies where possible; CSRF
  protection for cookie-authenticated writes; a Content Security Policy.
- External links use `rel="noopener noreferrer"`. Open external apps with a real
  `<a href>` the person clicks: pop-up blockers drop `window.open` called after an await.

## Testing

- Unit tests for logic and formatting; component tests for each state (loading, empty,
  error, long content).
- End-to-end tests drive the real flow in a real browser (Playwright or similar) against a
  local environment with seed data. Never against production.
- Screenshot each new screen at three widths (for example 375, 768 and 1440) in both themes
  and attach them for the UI review.

## Checklist

- [ ] Loading until the first answer; a failed load shows an error, not an empty list.
- [ ] Errors are mapped from codes to translated text; raw messages never shown.
- [ ] Forms keep input on failure and can't submit twice.
- [ ] Keyboard, focus and screen-reader names work; axe is clean.
- [ ] Inside the performance budgets; no layout shift.
- [ ] Tokens only; both themes checked; right-to-left checked if supported.
- [ ] Shareable states have URLs; old URLs redirect.
- [ ] Public pages indexable, everything else `noindex`.
- [ ] No secrets in the bundle; no unsanitised HTML.
- [ ] End-to-end test of the real flow on a local environment.

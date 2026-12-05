# Design: when there is no design

If the project has a design (a design file, screenshots, a design system), follow it and
skip this guide: Mike reviews against the reference, not against taste. This guide is for
the other case, when you must create the design yourself and still end up with something
that looks made by a careful team rather than generated.

**Contents:** [Direction first](#direction-first) · [Tokens](#tokens) · [Status colours](#status-colours) ·
[Components](#components) · [Every state](#every-state) · [Destructive actions](#destructive-actions) ·
[Forms](#forms) · [Accessibility](#accessibility) · [Languages and direction](#languages-and-direction) ·
[Motion](#motion) · [Microcopy](#microcopy) · [AI-template tells](#ai-template-tells) ·
[Handing the design to tasks](#handing-the-design-to-tasks)

## Direction first

Before any styling, study three to five products known for this kind of screen and write
down patterns, not looks. Useful references:

- **Linear** for dense, keyboard-first work lists and fast, quiet motion.
- **Stripe** for forms, settings, money and error messages that say what to do.
- **GitHub** for lists, filters, empty states and permission-aware actions.
- **Vercel** for restrained dashboards with one accent colour.
- **Apple Human Interface Guidelines** and **Material 3** for platform conventions:
  navigation, sheets, touch targets, system controls.

Then write one paragraph: who uses this, how often, on which devices, and how it should
feel (dense or airy, quiet or expressive). Offer the human at most two directions as
screenshots or HTML mocks, recommend one, and record their choice. Everything below is
derived from that choice.

## Tokens

Components never use raw values; they use tokens. One file defines them, so a change of
mind is one edit, and a raw value in a diff is a visible finding.

- **Colour roles, not colour names.** `background`, `surface`, `surface-raised`, `text`,
  `text-secondary`, `text-muted`, `border`, `primary`, `on-primary`, `focus`, plus the
  status roles below. A component asks for `text-secondary`, never for `#6B7280`.
- **Dark mode is its own set of values.** Don't invert. Surfaces get lighter as they rise
  (in light mode, shadows do that job), text drops to about 90% white, and saturated
  colours are toned down so they don't vibrate on dark backgrounds.
- **Type scale:** a short ladder such as 12, 13, 14, 16, 20, 24, 32 px with set line
  heights (about 1.5 for body, 1.2 for headings) and two or three weights. Body text at
  14–16 px for apps, never smaller than 12 px for anything a person must read.
- **Spacing:** a 4 px base (4, 8, 12, 16, 24, 32, 48, 64). Related things sit closer than
  unrelated things; that alone does most of the layout work.
- **Radii:** one value per component class (for example 8 for controls, 12 for cards,
  16 for dialogs), used consistently. Mixed radii are the fastest tell of an unplanned UI.
- **Elevation:** two or three levels (resting card, popover, dialog). More levels read as
  noise.
- **Motion:** durations (about 120, 200, 300 ms) and one or two easing curves.

## Status colours

Give each status colour exactly one meaning and keep it everywhere:

| Role | Meaning | Examples |
|---|---|---|
| info | in focus, new, sent | "Sent", "New" |
| success | done, ready, available | "Joined", "Paid" |
| warning | in progress, attention soon | "Expires tomorrow" |
| danger | needs action now, failed, late, owes | "Payment failed" |
| neutral | closed, cancelled, archived | "Revoked", "Expired" |

Use soft backgrounds with strong text for badges, never colour alone: every status also
has a word, and the important ones an icon. Never borrow status colours for decoration,
categories or brand moments; a red category tag teaches people to ignore red.

## Components

Build each component once and reuse it: button (primary, secondary, ghost, destructive),
text field, select, checkbox and switch, dialog, sheet or drawer, toast, badge, list row,
table, tabs, skeleton, empty state, avatar. A screen that needs something new adds it to
the set first. A hand-rolled look-alike of an existing component is a finding even when
it looks identical today, because it won't change when the original does.

Give the empty state its own small illustration set drawn with the token colours, so
every "nothing here" in the product looks like it belongs to the same family.

## Every state

Design each screen in every state it can be in, before calling it done:

- **Loading:** a list is loading until its first answer arrives. Show a skeleton shaped
  like the content; never flash "No projects yet" before the request has finished.
- **Empty, first run:** say what this place is for and offer the one action that fills it.
- **Empty, from a search or filter:** a different message ("No tasks match 'urgent'") with
  a way to clear the filter. It must never look like the data is gone.
- **Error:** a failed load is never shown as "nothing here". Say it failed, offer Try
  again, and if there was data before, keep showing it with a "Couldn't refresh" notice.
- **Partial and stale:** some data loaded, some didn't; say which.
- **Offline:** what still works, what is queued, what is unavailable.
- **Permission-limited:** controls the person can't use are hidden or explained, never
  shown as live buttons that fail.
- **Long content:** long names, 40% longer translations, many items, one item, missing
  images.

## Destructive actions

- An action that can't be undone (delete, revoke, remove a member, cancel a subscription)
  asks first, in a dialog that names the item and the consequence, with a red button that
  says the verb: "Remove Sam from Design? They lose access to its 14 projects." with
  **Remove member**, never "Are you sure?" with **OK**.
- An action that can be undone acts at once and offers Undo in a toast for about five
  seconds. Asking for confirmation on reversible actions trains people to click through
  dialogs without reading them.

## Forms

- Labels above fields, always visible; placeholders are examples, never labels.
- Validate on blur and on submit, not on every keystroke. Error text says how to fix it:
  "Use a work email, like name@company.com", not "Invalid input".
- The submit button shows progress and can't be pressed twice. On failure, every value the
  person typed is still there.
- Required fields are the default; mark the optional ones.

## Accessibility

Meet WCAG 2.2 AA as a floor:

- Contrast at least 4.5:1 for text and 3:1 for large text and interface parts.
- Visible focus on every interactive element; logical focus order; everything reachable
  and operable by keyboard; dialogs trap focus and return it when they close.
- Targets at least 24×24 CSS px on the web, and 44×44 pt (iOS) or 48×48 dp (Android) for
  touch.
- Every icon button has an accessible name; images have alt text or are marked decorative.
- Never carry meaning by colour alone. Respect reduced-motion settings.

## Languages and direction

- Plan for text 30–40% longer than English. Nothing truncates that must be read.
- Right-to-left mirrors the layout and directional icons (back, forward, progress
  arrows), not logos, media controls, numbers or charts' time axes.
- Give each script a font that has it. In a font stack, list the Latin face first and the
  other script's face second when the Latin face lacks that script; a font that covers
  both scripts, listed first, takes over the other script's letters and changes the look.
- Dates, numbers and currencies come from the locale APIs, not string templates.

## Motion

- Quick and purposeful: 150–300 ms, ease-out for things entering, a little faster for
  things leaving. Motion explains a change; it never decorates.
- Things move from where they live. Nothing flies in from a corner, and nothing shifts the
  layout after the page has loaded.
- Only the part that repeats animates repeatedly (a skeleton's shimmer, a live dot), never
  the whole container.
- Reduced-motion settings turn transitions into instant changes.

## Microcopy

- Sentence case for everything except names. Buttons are verbs ("Send invite", "Save
  changes"), not "Submit" or "OK".
- Errors say what happened and what to do next, without blame or codes: "We couldn't send
  the invite. Check the email address and try again."
- Use the product's vocabulary consistently (one term per concept; see
  [product.md](product.md)). No jargon the user didn't bring.
- No placeholder copy anywhere, ever: real words before review.

## AI-template tells

Things that make an interface look generated, and what to do instead:

| Tell | Instead |
|---|---|
| A purple-to-blue gradient on everything | One accent colour from the direction, used sparingly |
| Emoji in headings and buttons | Words, and an icon set with one stroke weight |
| Everything centred | Left-aligned reading lines; centre only short, isolated moments |
| A marketing hero on an app screen | The work itself, first: lists, data, the primary action |
| Lorem ipsum, "Item 1", "John Doe" | Realistic sample data that matches the product |
| Generic stock or 3D illustrations | A small, consistent illustration set drawn with tokens, or none |
| Radii of 4, 8, 12 and 24 on one screen | One radius per component class |
| A shadow on every element | Borders and spacing first; shadows only for elevation |
| Raw hex and arbitrary pixel values | Tokens for every colour, size and space |
| Buttons that do nothing yet | Leave them out; a dead control is worse than a missing one |
| Gray-on-gray text to look "clean" | Contrast that passes AA |
| Three competing primary buttons | One primary action per view |

## Handing the design to tasks

Export every screen (an image, or an HTML mock rendered to an image) into `docs/design/`,
named after the screen and state: `invite-dialog.png`, `invite-dialog-error.png`. Each UI
task's `design` field points at its files, and the token file is the reference for
anything not pictured. Mike reviews against those files; if he finds the design itself is
wrong, that is a question for the human, not a quiet change.

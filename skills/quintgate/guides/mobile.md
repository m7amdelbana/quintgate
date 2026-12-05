# Mobile: apps that feel native

People judge a mobile app in seconds, by whether it behaves like the rest of their phone.
The keyboard, the back gesture, the touch targets, the way lists load and the way it
behaves offline matter more than any colour choice. This guide applies to iOS, Android and
cross-platform frameworks alike.

**Contents:** [Platform first](#platform-first) · [Touch and layout](#touch-and-layout) ·
[Keyboard and focus](#keyboard-and-focus) · [Loading and lists](#loading-and-lists) ·
[Build screens small](#build-screens-small) · [Motion](#motion) · [Offline and sync](#offline-and-sync) ·
[Security](#security) · [Permissions](#permissions) · [Haptics](#haptics) ·
[Languages](#languages) · [Accessibility](#accessibility) · [Release hygiene](#release-hygiene) ·
[Two platforms, one spec](#two-platforms-one-spec) · [Testing](#testing) · [Checklist](#checklist)

## Platform first

Follow the Human Interface Guidelines on iOS and Material on Android: their navigation
(tab bars, stacks, sheets), their system controls, their back behaviour (the Android back
button pops the screen or closes the sheet), safe areas and dynamic type. A custom
control that imitates a system one ages badly and breaks accessibility for free.

## Touch and layout

- Touch targets at least 44×44 pt on iOS and 48×48 dp on Android, including icon buttons.
- The primary action sits where a thumb reaches it. Destructive actions are never next to
  the primary one.
- Short, focused tasks open in a sheet. Long forms (adding a customer, editing a profile)
  open full screen.
- Test the smallest supported phone and the largest tablet, both orientations on tablets.

## Keyboard and focus

- Use the system keyboard with the right type (email, number, phone, URL) and return key
  ("Next" moves to the next field, "Done" or "Send" submits).
- The focused field scrolls itself above the keyboard. Nothing important hides behind it.
- Drive focus from state, but don't fight the OS: move focus only when your state changes,
  and let the platform win while it's mid-change, or the keyboard flickers and closes.
- One field that changes its kind as the person types (an email-or-phone field) stays one
  field, so the keyboard never closes mid-typing.
- Number pads for PINs, codes and amounts are fine. A custom keyboard for text is not.

## Loading and lists

- A list is loading until its first answer. A `loading` flag that starts false shows "No
  customers yet" before the request begins; use a "loaded once" flag. A screen with two
  sources waits for both.
- Empty, error and offline are three different screens. A failed load says so and offers
  retry; it never pretends the list is empty.
- Pull to refresh where people expect it; paginate long lists; keep scroll position when
  coming back.

## Build screens small

Build each screen from small view components rather than one giant body. Deep, inline view
bodies can overflow the main thread's stack on real devices in debug builds even though the
simulator, which has a larger stack, runs them fine. Test on device-like constraints, and
open every screen you change on the smallest stack you support.

## Motion

- Small fixed layouts (a keypad, a short grid) use plain stacks, not lazy grids. Lazy cells
  lay out a pass late, and inside an animation they fly in from a corner.
- Start an entrance animation after the first layout, not during it.
- Only what repeats animates repeatedly (a skeleton's pulse, a live indicator).
- Respect the system's reduce-motion setting.

## Offline and sync

- Work done offline is saved per account and per tenant, under keys that sign-out never
  touches. Signing out or a session expiring must never delete unsynced work.
- Sync sends a queue only when the signed-in account owns that queue.
- Every queued create carries a client-generated id, so a retry can never duplicate it
  (see [backend.md](backend.md)).
- A refusal from the server (a 4xx other than auth, timeout or rate limit) is shown to the
  person, never saved as offline work and never retried forever.
- Decide conflict rules up front and write them in the brief: last write wins, server
  wins, or ask the person.

## Security

- Tokens and secrets live in the Keychain (iOS) or Keystore (Android), never in
  preferences, plain files or the binary.
- Validate every deep link and its parameters as hostile input.
- Hide sensitive screens in the app switcher snapshot; keep personal data out of logs.
- Pin certificates only if the threat model needs it, and plan how to rotate them.

## Permissions

Ask for a permission at the moment it's needed, after a short screen that explains why.
Handle "no" gracefully, with a path to Settings when the feature truly needs it. Never ask
for everything at first launch.

## Haptics

Give each haptic one meaning (sent or saved, refused or error, selection changed, item
added), play them through one helper, and offer a setting that turns them all off. A haptic
that fires for unrelated events teaches people to ignore it.

## Languages

- Copy lives in the platform's string catalogs, keyed with context, with plural variants
  from the platform's plural rules. Format specifiers must survive into every translation.
- Never ship a key without every supported language.
- The app can run in a language different from the device's; resolve strings in the
  app's chosen language.
- Right-to-left mirrors layouts and directional icons (back, forward), not logos, media
  controls or numbers.

## Accessibility

VoiceOver and TalkBack labels on every control, dynamic type up to the accessibility
sizes without clipping, sufficient contrast in both themes, and no feature that only
works with a gesture.

## Release hygiene

- QA hooks, demo modes and test launch arguments exist only in debug builds and point at
  local or test backends, never production.
- Store rules: account deletion inside the app where required, no forbidden payment links,
  accurate privacy labels.
- Crash reporting on, with personal data scrubbed. Version and build numbers increase
  with every release.

## Two platforms, one spec

When an app exists on iOS and Android, one of them is the specification (or a shared
document is). Mirror file and type names across the two so they can be read side by side,
and port every behaviour change to the other platform in the same piece of work. Only real
platform differences are allowed to differ.

## Testing

Unit-test logic. Drive the real app in UI tests like a person would: tap, type, scroll,
rotate, switch language, go offline. Run them on the smallest and largest devices. Take
screenshots in both themes and both directions for the UI review.

## Checklist

- [ ] System navigation, back behaviour, safe areas and dynamic type respected.
- [ ] Targets at least 44 pt / 48 dp; the right keyboard; fields stay above it.
- [ ] Loading until the first answer; empty, error and offline are distinct.
- [ ] Screens built from small views; opened on a small stack in debug.
- [ ] Offline work survives sign-out and syncs idempotently to the right account.
- [ ] Secrets in Keychain/Keystore; deep links validated.
- [ ] Permissions asked in context; haptics with one meaning each and an off switch.
- [ ] Every string in every language, with plurals; right-to-left checked.
- [ ] Debug hooks never ship; tested on real device sizes.

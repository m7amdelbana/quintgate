# Internet speed test page

> Quintgate board · branch `feature/internet-speed-test-page` from `main` · built by Claude Opus 5.5 in Claude Code · signed off by Mohamed Elbana on 2026-12-05

**[Open the interactive board →](index.html)** · it works offline: open the file in any browser.

| Tasks | Commits | Reviews | Sent back | Questions | Lead time |
|---|---|---|---|---|---|
| 4/4 | 8 | 44 | 6 | 5 | 9 h 25 min |

## Goal

Anyone can open one web page and find out how fast their internet connection really is,
on a screen that matches the provided design.

**Users:** A person checking their connection's speed in a browser, on a computer or a phone

## Acceptance criteria → tasks

| | Requirement | Source | Tasks |
|---|---|---|---|
| **AC-1** | A person who opens the page sees the Speed Test screen laid out as the design, without the avatar: the title, the gear and ring icons, the dial with its scale, the readout, the button, the info row and the dock. | design; Q-04; Q-05 | [T-02](#t-02), [T-04](#t-04) |
| **AC-2** | Opening the page starts a test straight away: first download, then upload. | Q-02 | [T-01](#t-01), [T-02](#t-02) |
| **AC-3** | While a test runs, the needle and the number follow the measured speed as it changes. | request; design | [T-01](#t-01), [T-02](#t-02) |
| **AC-4** | The arrow before the number shows what is being measured: ↓ while downloading, ↑ while uploading. | design; Q-02 | [T-02](#t-02) |
| **AC-5** | Pressing Cancel while a test runs stops it straight away: the needle and the number stop following the test and no more test data is sent or received. | design, the Cancel button | [T-01](#t-01), [T-02](#t-02) |
| **AC-6** | When a test finishes, the download and the upload results stay on screen, and Test again, in place of Cancel, runs a new test. | Q-02; assumption A-9 | [T-03](#t-03) |
| **AC-7** | After Cancel, the screen says the test was cancelled and offers Test again. | assumption A-8 | [T-02](#t-02) |
| **AC-8** | When the test can't reach the test servers or the connection drops, the person sees that the test failed and can try again, and no speed is shown for the failed test. | assumption A-6 | [T-01](#t-01), [T-03](#t-03) |
| **AC-9** | The info row shows the person's real public IP, their internet provider and their operating system. | Q-03 | [T-04](#t-04) |
| **AC-10** | The gear, the ring and the dock icons look as in the design, do nothing when clicked, take no keyboard focus, and screen readers skip them. | Q-04; Q-05 | [T-04](#t-04) |
| **AC-11** | On a phone-width screen (390 px), the whole screen fits the width: nothing overlaps and nothing scrolls sideways. | assumption A-5 | [T-04](#t-04) |

## Spec facts

| | Must be exactly | Source | Task |
|---|---|---|---|
| **SF-1** | The title reads "Speed Test". | design | T-04 |
| **SF-2** | The dial's scale reads 0, 5, 10, 20, 50, 100, 200, evenly spaced from bottom left (0) to bottom right (200), 45° apart. | design | T-02 |
| **SF-3** | The unit under the number reads "Mbps". | design | T-02 |
| **SF-4** | The button reads "Cancel" while a test runs. | design | T-02 |
| **SF-5** | The button reads "Test again" after a test finishes or is cancelled. | Q-02; assumption A-8 | T-02, T-03 |
| **SF-6** | A finished test shows "↓ <download>" and "↑ <upload>" side by side in the readout's place, each with "Mbps" under it. | Q-02; assumption A-9 | T-03 |
| **SF-7** | A failed test reads "Test failed" in place of the number and "Check your connection and try again." in place of the unit, and the button reads "Try again". | assumption A-6 | T-03 |
| **SF-8** | A cancelled test reads "Test cancelled" in place of the number. | assumption A-8 | T-02 |
| **SF-9** | Speeds of 10 Mbps and more show as whole numbers ("85"); below 10 they show one decimal ("8.4"). | the design's "85"; assumption A-7 | T-02 |
| **SF-10** | The info row reads "IP:", "Provider:" and "OS:", in that order, each label followed by its value, separated by thin vertical lines as designed. A value that can't be read shows "–". | Q-03; design | T-04 |
| **SF-11** | The operating system reads macOS, Windows, iOS, Android, ChromeOS or Linux. | Q-03; design shows "macOS" | T-04 |
| **SF-12** | The test downloads from https://speed.cloudflare.com/__down and uploads to https://speed.cloudflare.com/__up; the IP and the provider come from https://speed.cloudflare.com/meta. | Q-01 | T-01, T-04 |
| **SF-13** | Each direction measures for 10 seconds, or until 250 MB have moved, whichever comes first. | assumption A-10 | T-01 |

## Out of scope

- Signing in and accounts
- The avatar from the design (removed at the human's request, Q-05)
- Settings (the gear) and whatever the ring icon opens
- The other tools in the dock
- Detecting a VPN or a proxy
- Choosing a test server or location
- Ping, jitter, latency and packet loss
- Saving, sharing or comparing results, and history
- Dark mode and other languages
- Hosting and deployment

## Sources

- **spec** · The request: "build a small web page to internet speed", in chat on 5 December 2026
- **design** · Speed Test screen, test running: docs/design/speed-test.png
- **api** · Cloudflare speed test endpoints (Q-01): https://speed.cloudflare.com/__down, /__up and /meta
- **other** · Answers to Q-01 to Q-04: the board's Questions tab

## Questions and decisions

- **Q-01** (api, asked by Ada) There is no backend in the request. Where should the test download from and upload to?
  - **Mohamed Elbana:** Cloudflare's public speed servers
- **Q-02** (business, asked by Ada) The design shows only a test in progress (↑ 85 with Cancel). What should a whole test do?
  - **Mohamed Elbana:** Auto-start: download then upload
- **Q-03** (design, asked by Ada) The info row reads VPN IP, Proxy, Provider and OS. A web page can read your public IP, your provider and your OS, but it can't tell whether a VPN or a proxy is on. What should the row show?
  - **Mohamed Elbana:** IP, Provider and OS (real)
- **Q-04** (design, asked by Ada) The avatar, the gear, the ring and the five dock icons exist only inside the flattened design image, and the request gives them no behaviour. What should they be?
  - **Mohamed Elbana:** As designed, not clickable
- **Q-05** (design, asked by Ada) The avatar photo at the top left of the card: keep it as designed, or remove it?
  - **Mohamed Elbana:** remove this image as not part i want

## Tasks

### T-01

**Measure download, then upload, against Cloudflare's speed servers** · LOGIC · Done · serves AC-2, AC-3, AC-5, AC-8 · facts SF-12, SF-13

_Why:_ Every state on the screen depends on a real measurement that streams live readings, stops on Cancel and fails loudly instead of reporting 0.

A small engine (src/speedtest.js) runs download then upload through a transport, reports live Mbps, honours an AbortSignal and rejects on failure. Each direction is a series of requests, never one big one: the first asks for 100 kB, and each next one is sized from the speed so far to last about a second (at most 50 MB), until 10 seconds or 250 MB. The real transport (src/cloudflare.js) talks to speed.cloudflare.com: streamed fetch for download, XMLHttpRequest upload progress for upload. No screen yet.

**Acceptance checks**

- Given a network that moves 10 MB a second, when a test runs, then download readings of about 80 Mbps arrive first, then upload readings, and the test ends with both results
- Given a test in progress, when it is cancelled, then the open request is aborted, no new request starts and the test ends as cancelled
- Given a request that fails or answers with an HTTP error, when a test runs, then it ends as failed and reports no speed
- Given a very fast network, when one direction runs, then it stops at 10 seconds or 250 MB, whichever comes first
- Given any network, when one direction runs, then it makes a series of requests that start at 100 kB and grow to last about a second each, at most 50 MB, never one request for the whole test
- Given the real transport, then downloads go only to https://speed.cloudflare.com/__down and uploads only to https://speed.cloudflare.com/__up

**How to test**

1. Run: npm test
2. Expect test/speedtest.test.mjs and test/cloudflare.test.mjs to pass: live readings, the download-then-upload order, the growing request sizes, cancel, failure, the 10 s / 250 MB limits and the endpoints

**Scope:** `package.json`, `src/speedtest.js`, `src/cloudflare.js`, `test/speedtest.test.mjs`, `test/cloudflare.test.mjs`

**Commits**

- `5e8fd8d` feat(speedtest): measure download, then upload, against Cloudflare's speed servers [T-01] (+475 −0)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ➖ no UI · Nora ✅

<details><summary><b>Conversation</b></summary>

- 2026-12-04 23:06 · **Ada** (Developer)
  > Plan: (1) src/speedtest.js: runSpeedTest({ transport, signal, onReading, clock, limits }) measures download, then upload. Each direction is a series of requests (100 kB first, then sized from the last request to last about a second, at most 50 MB) until 10 s or 250 MB (SF-13). A live reading is the speed over the last second, at most every 100 ms. A deadline timer also ends a stalled request. No data means SpeedTestError, never 0; Cancel means AbortError and the open request is aborted. (2) src/cloudflare.js: the transport for speed.cloudflare.com (SF-12): streamed fetch for __down, XMLHttpRequest upload progress for __up, both abortable. (3) node:test with a fake clock and a fake network (order, live readings, request sizes, limits, stall, cancel, failure), and transport tests with a fake fetch and a fake XHR, never the real network. (4) package.json: npm test, no dependencies, Node 18+.
- 2026-12-04 23:18 · **Ada** (Developer) committed `5e8fd8d` feat(speedtest): measure download, then upload, against Cloudflare's speed servers [T-01]
- 2026-12-04 23:18 · **Ada** (Developer)
  > Tried it for real in headless Chrome against speed.cloudflare.com (evidence attached). Full run: 20.0 s (10 s per direction), download 39.2 Mbps, upload 13.8 Mbps, 171 live readings, none from the download after the upload began. Cancel at 2.5 s: AbortError, 5 requests before, 0 after, 0 readings after. Found and fixed before submitting: a large typed-array upload body stalled Chrome (1 MB and up, through XHR and fetch alike); upload bodies are now Blob slices, which stream (5 MB in 2.7 s with progress; abort at 1.5 s works). The result is the throughput of one connection over the whole 10 s, so it can read a little lower than tools that open several connections at once.
  - evidence: [T-01-ada-01-T-01-real-run.txt](evidence/T-01-ada-01-T-01-real-run.txt)
- 2026-12-04 23:18 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 18/18 passed
  - evidence: [02-T-01-check.log](evidence/02-T-01-check.log)
- 2026-12-04 23:19 · **Viktor** (Security Engineer) · ✅ approved
  > Read all of src/speedtest.js and src/cloudflare.js plus package.json. No dependencies added (no supply-chain surface). No secrets, no user-controlled input reaches a URL: SERVER is a constant and only the numeric bytes (clamped to 100 kB-50 MB by the engine) is interpolated into __down?bytes=; upload goes only to /__up, so no SSRF or injection. No HTML output, no storage, no logging of data. Upload sends zeros, no personal data. Abort is cleaned up (listeners removed, reader cancelled, xhr.abort) so no leaked requests after Cancel; 250 MB/10 s caps bound bandwidth abuse. Hardening idea only: nothing exploitable found.
- 2026-12-04 23:19 · **Elias** (Engineering Manager) · ✅ approved
  > Read commit 5e8fd8d in full (5 files, all in scope, no dependencies, no drive-bys). npm test: 18/18 pass. Checked: download then upload order with live readings; request series 100 kB growing to ~1 s, capped 50 MB; 10 s / 250 MB limits (deadline timer aborts a stalled request); cancel aborts the open request and starts no new one (AbortError); HTTP and network errors throw SpeedTestError, zero data rejects instead of reporting 0; endpoints are only speed.cloudflare.com/__down and /__up. Code is small, clear and has no dead code. Tests would fail without the change. I did not run a live browser test.
- 2026-12-04 23:20 · **Grace** (QA Engineer) · ✅ approved
  > npm test 18/18 pass. Real headless Chrome vs speed.cloudflare.com (3s limit): download 47.9 then upload 17.6 Mbps, 43 live readings in order, 6.0s total. Cancel at 1.5s rejected AbortError at 1502ms. Read code against checks 1-6: series 100kB growing to 1s/50MB cap, 10s/250MB limits, HTTP error/network failure reject SpeedTestError, moved==0 never reported as 0, endpoints only __down/__up. /meta (SF-12 IP/provider) is not in this task's scope/files.
- 2026-12-05 04:21 · **Nora** (Product Owner) · ✅ approved
  > Read git show 5e8fd8d, src/speedtest.js, src/cloudflare.js and ran npm test: 18/18 pass. AC-2: runSpeedTest runs download then upload in order. AC-3: live onReading with direction and Mbps, tested. AC-5: Cancel aborts the open request, starts no new one and rejects with AbortError. AC-8: request error, HTTP error or no data rejects with SpeedTestError and returns no speed; a stall with no data fails rather than reporting 0. SF-13: LIMITS is 10 s / 250 MB, tested both. SF-12: only /__down and /__up on speed.cloudflare.com; /meta is not in this task's scope. Checks 1-6 each have a matching test (100 kB first, 50 MB cap, series of requests). Nothing extra: no UI, no other endpoints, no new settings. Release note: The speed test now measures your real download and then upload speed against Cloudflare, shows it live, stops when you cancel and reports a failure instead of a false 0.

</details>

### T-02

**Run a live test on the designed dial as soon as the page opens** · UI · Done · sent back 2 times · serves AC-1, AC-2, AC-3, AC-4, AC-5, AC-7 · facts SF-2, SF-3, SF-4, SF-5, SF-8, SF-9

_Why:_ The dial is the page: AC-2 to AC-5 are what a person watches, and AC-7 keeps Cancel from leaving a dead screen.

index.html with the card, the dial (scale, ticks, needle, hub), the readout and the button, styled from the design at half its pixel size. src/dial.js maps a speed to the needle's angle as A-3 says (the design's needle position at 85 is illustrative); src/readout.js formats the readout; src/controller.js runs the T-01 engine and decides what the screen shows (running, cancelled), tested against a fake engine; src/app.js binds it to the page and starts it on load. npm start serves the page locally. The header, the info row and the dock come in T-04; the finished and failed screens in T-03.

**Acceptance checks**

- Given the page opens, when it loads, then a test starts by itself and the readout shows ↓ and the live download speed, then ↑ and the live upload speed
- Given a live speed, then the needle points at it on the scale (evenly between labels, resting on 200 above it) and the dark ticks trail behind the needle
- Given 85.4 Mbps the number reads 85; given 8.43 Mbps it reads 8.4
- Given a running test, when Cancel is pressed, then no test request starts afterwards, the needle returns to 0, the readout reads Test cancelled and the button reads Test again
- Given the cancelled screen, when Test again is pressed, then a new test starts with ↓
- Given a fake engine, when the controller starts, is cancelled and is started again, then npm test shows the running, cancelled and restarted states, and that a cancelled test's late readings are ignored

**How to test**

1. Start it: npm start, then open http://localhost:5173 in Chrome
2. Watch: ↓ with a live number while downloading, then ↑ while uploading; the needle follows the number
3. Reload, open DevTools › Network and press Cancel during the download: no new speed.cloudflare.com request starts after the press, and the screen reads Test cancelled with Test again
4. Press Test again: a new test starts with ↓
5. Compare the dial, the readout and the button with docs/design/speed-test.png at the same size

**Scope:** `index.html`, `src/styles.css`, `src/app.js`, `src/controller.js`, `src/dial.js`, `src/readout.js`, `test/controller.test.mjs`, `test/dial.test.mjs`, `test/readout.test.mjs`, `scripts/serve.mjs`, `package.json`, `README.md` · **Design:** design/T-02-speed-test.png

**Commits**

- `7a69c31` feat(page): run a live test on the designed dial as soon as the page opens [T-02] (+636 −0)
- `033154b` fix(server): answer 404 to a malformed address instead of crashing [T-02] (+78 −18)
- `840f9c6` fix(page): match the design's dial face and button edge, shadow and position [T-02] (+15 −7)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-20 | Viktor | major | scripts/serve.mjs:22 | decodeURIComponent(url.pathname) is outside the try/catch. Any local request with a malformed escape (GET /%E0%A4%A) throws in the async handler, the unhandled rejection kills the server process (reproduced: server down afterward). Fix: wrap the decode in try/catch and answer 404 (or move it inside the existing try), and add a test or check for it. | verified in `033154b` |
| F-21 | Viktor | nit | scripts/serve.mjs:39 | Flagged debug output is just the startup console.log with the URL; acceptable for a dev server, no secret in it. | verified |
| F-22 | Mike | major | src/styles.css:187 | Readout arrow-and-number block measures 74x30 device px against the design's 90x37 (about 20% smaller, vertical centre 3.5px low, so the unit sits 4px low as well). .readout__line font-size 24px reads too small; the design number is about 29-30px css with the arrow scaled to match. Fix: raise the size, then re-measure with bbox until the number and unit centres match within 1px. | verified |
| F-23 | Mike | minor | src/styles.css:96 | Dial face fill is a warm grey-green (#eff3f1 to #f5f5f2) where the design's is a cool near-white with a pale blue tint, and the design has a visible 1px edge ring. Fix: sample the design face colours and match them. | verified in `840f9c6` |
| F-24 | Mike | minor | src/styles.css:228 | Button in the design has a darker blue 1px rim (a visible outline) and a neutral grey drop shadow; the build has a light rim and a blue glow. The design's button sits 2px lower (centre y 1035.5 vs 1033.5 device px). Fix: match rim colour and shadow, and the 1px offset. | verified in `840f9c6` |

<details><summary><b>Conversation</b></summary>

- 2026-12-05 04:22 · **Ada** (Developer)
  > Plan: (1) index.html + src/styles.css: the card and the dial as designed at half the image's pixel size (ticks as CSS conic gradients, the dark trail masked to end at the needle, labels on a 115 px circle, needle and hub), the readout and the blue button; checked by overlaying screenshots on the design. (2) src/dial.js: angleFor(mbps), evenly between labels and resting on 200 (A-3). src/readout.js: formatSpeed (rounds first, so 9.96 reads 10) and the readout per state. (3) src/controller.js: start, cancel and Test again around the T-01 engine; a cancelled run's late readings are ignored; tested with a fake engine. src/app.js only binds it to the page and starts it on load. (4) scripts/serve.mjs (npm start, 127.0.0.1 only, no files outside the project), README run steps. (5) A visually hidden status line tells screen readers which phase is running, since the number changes ten times a second.
- 2026-12-05 04:35 · **Ada** (Developer) committed `7a69c31` feat(page): run a live test on the designed dial as soon as the page opens [T-02]
- 2026-12-05 04:35 · **Ada** (Developer)
  > Built and checked against the design by screenshot at 2x with the card where the design puts it: every scale label, the readout and the button land within one device pixel (half a CSS pixel) of the design. Found on the way: the design PNG is tagged Display P3, so its colours are given as color(display-p3 …) with sRGB fallbacks, which is why the blue now matches. Real run in Chrome against speed.cloudflare.com: ↓ 59 Mbps while downloading, ↑ while uploading, Cancel shows Test cancelled with the needle back at 0 and 0 requests after the press, Test again starts a new download. Also fixed before submitting: Test cancelled at the number's size crossed the resting needle, so messages use a smaller style. The local server refuses dotfiles and path traversal (404) and answers the favicon with 204, so the console is clean. 34 tests pass.
  - evidence: [T-02-ada-03-T-02-design-vs-page.png](evidence/T-02-ada-03-T-02-design-vs-page.png), [T-02-ada-04-T-02-difference.png](evidence/T-02-ada-04-T-02-difference.png), [T-02-ada-05-T-02-flow.png](evidence/T-02-ada-05-T-02-flow.png), [T-02-ada-06-T-02-cancelled.png](evidence/T-02-ada-06-T-02-cancelled.png)
- 2026-12-05 04:35 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 34/34 passed
  - evidence: [07-T-02-check.log](evidence/07-T-02-check.log)
- 2026-12-05 04:36 · **Ada** (Developer)
  > On the leftover flag: scripts/serve.mjs:39 is the server's startup line (it prints the address to open after npm start), kept on purpose.
- 2026-12-05 04:36 · **Viktor** (Security Engineer) · 🔴 changes requested
  > Read all of 7a69c31 (serve.mjs, app.js, controller.js, readout.js, index.html CSP). Static server traversal is handled: /../, /%2e%2e/, dotfiles (.git) and non-listed extensions all returned 404. Page has a CSP (default-src self, connect-src speed.cloudflare.com), uses textContent only, no innerHTML/eval, no secrets. Found a reproducible crash: curl http://localhost:5173/%E0%A4%A made decodeURIComponent throw inside the async handler (unhandled rejection) and the node process exited; afterwards port 5173 refused connections and pgrep found no serve.mjs. I caused this during review, so the server on 5173 is now down and needs npm start. Cancel path in controller aborts the signal and ignores late readings, fine.
  - raised F-20, F-21
- 2026-12-05 04:39 · **Elias** (Engineering Manager) · ✅ approved
  > Read all of 7a69c31: all files in scope, no drive-bys. controller/dial/readout are small and tested against a fake engine (cancel, late readings ignored, restart, double start); npm test 34/34. Live Chrome run at 808x693@2x: auto-starts with down arrow and live number, Cancel gives 0 requests afterwards, Test cancelled, Test again, needle -135deg; Test again restarts with down arrow. Dial, readout, button match the design. serve.mjs:39 is the normal startup message, not debug output. Finished-test screen is T-03's.
  - evidence: [T-02-elias-08-run.png](evidence/T-02-elias-08-run.png), [T-02-elias-09-cancel.png](evidence/T-02-elias-09-cancel.png)
- 2026-12-05 04:39 · **Ada** (Developer) committed `033154b` fix(server): answer 404 to a malformed address instead of crashing [T-02]
- 2026-12-05 04:39 · **Ada** (Developer) replied to F-21
  > Agreed: scripts/serve.mjs prints the address to open after npm start, on purpose. Nothing else is logged.
- 2026-12-05 04:39 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 38/38 passed
  - evidence: [10-T-02-check.log](evidence/10-T-02-check.log)
- 2026-12-05 04:40 · **Elias** (Engineering Manager) · ✅ approved
  > Read both commits and the files on disk. Scope holds (serve.test.mjs is the F-20 check). Controller, dial, readout and app match the criteria. Cancel aborts the run and clears current, so late readings are ignored. Test again restarts with download. Dial angles are right: 5 gives -90, 200 and above rests at 135. SF-9 rounding is correct. The F-20 fix puts the decode inside try and returns 404, with a test. npm test passes 38/38. Did not drive the browser.
- 2026-12-05 04:40 · **Viktor** (Security Engineer) · ✅ approved
  > Re-read 033154b and scripts/serve.mjs. F-20 fixed: decodeURIComponent is inside try/catch (serve.mjs:27-31) and answers 404; a catch on the async handler (:19-22) turns any other failure into 500 so no unhandled rejection can stop the server. Live probes on the running server: /%E0%A4%A -> 404, /%00.js -> 404, / -> 200. test/serve.test.mjs covers malformed escapes, dotfiles, traversal (/../.., /%2e%2e/), non-asset types and favicon. Traversal guard unchanged: file.startsWith(root+sep), dotfile segments refused, extension allow-list, GET only, 127.0.0.1 bind. src has no innerHTML/eval/document.write. npm test 38/38. F-21: startup log prints only the URL, no secret; accepted.
  - verified F-20, F-21
- 2026-12-05 04:41 · **Grace** (QA Engineer) · ✅ approved
  > npm test 38/38 pass. Live runs in headless Chrome at 808x693@2x. TC-1 auto-start: a test starts on load and shows down arrow with live number (47, needle 40deg), then up arrow (2.3, needle -114deg); console clean. TC-2 needle: matches angleFor, dark trail ends at needle tip; screenshot matches design layout (scale 0..200, readout, Mbps, Cancel). TC-3 SF-9 covered by readout tests. TC-4 Cancel in download and in upload: 0 requests to speed.cloudflare.com afterwards (5 s watched), readout 'Test cancelled', button 'Test again', needle -135deg. TC-5 Test again starts a new test with down arrow and Cancel; real new requests seen. TC-6 controller tests cover running, cancelled, restart and ignoring late readings. Edge: rapid double click after cancel starts then cancels cleanly, no stuck state. Header, info row and dock absent by design (T-04).
  - evidence: [T-02-grace-11-down.png](evidence/T-02-grace-11-down.png), [T-02-grace-12-up.png](evidence/T-02-grace-12-up.png), [T-02-grace-13-cancelled.png](evidence/T-02-grace-13-cancelled.png)
- 2026-12-05 04:42 · **Mike** (UI Designer) · 🔴 changes requested
  > Rendered at 808x693 @2x in the design's state (arrow up, 85, Cancel, needle 52deg) and compared with docs/design/speed-test.png (side crops, diff, bbox). Matches: dial ring, tick trail, scale labels (within 1px), needle and hub, Mbps unit size, button size and copy. Cancel flow works: readout 'Test cancelled', button 'Test again', needle back to 0. Mismatches: the readout number is visibly smaller than designed; the dial face and the button rim differ in colour. Not checked: other widths (the card is a fixed 800px design). Evidence in the attached files.
  - raised F-22, F-23, F-24
  - evidence: [T-02-mike-14-side-dial.png](evidence/T-02-mike-14-side-dial.png), [T-02-mike-15-side-readout.png](evidence/T-02-mike-15-side-readout.png), [T-02-mike-16-side-button.png](evidence/T-02-mike-16-side-button.png), [T-02-mike-17-diff.png](evidence/T-02-mike-17-diff.png), [T-02-mike-18-cancelled.png](evidence/T-02-mike-18-cancelled.png)
- 2026-12-05 04:45 · **Ada** (Developer) committed `840f9c6` fix(page): match the design's dial face and button edge, shadow and position [T-02]
- 2026-12-05 04:45 · **Ada** (Developer) replied to F-22
  > The 74x30 block came from the comparison helper, not the page: it cancels the live test and then writes 85 into the readout, but it left the readout in its message style (the cancelled screen's 16 px), so 85 was drawn at 16 px. With the helper fixed to put the readout back in its running style, the page's running readout measures 90x36 against the design's 90x37, number and unit centres within half a device pixel (measurements and side-by-side attached). The real running screen always uses the 24 px style (see T-02-flow.png: ↓ 59).
- 2026-12-05 04:45 · **Ada** (Developer)
  > Evidence for F-22, F-23 and F-24.
  - evidence: [T-02-ada-19-T-02-F22-measurements.txt](evidence/T-02-ada-19-T-02-F22-measurements.txt), [T-02-ada-20-T-02-F22-readout-button-dial.png](evidence/T-02-ada-20-T-02-F22-readout-button-dial.png), [T-02-ada-21-T-02-F22-cause-message-style.png](evidence/T-02-ada-21-T-02-F22-cause-message-style.png)
- 2026-12-05 04:45 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 38/38 passed
  - evidence: [22-T-02-check.log](evidence/22-T-02-check.log)
- 2026-12-05 04:46 · **Viktor** (Security Engineer) · ✅ approved
  > Re-reviewed after 033154b/840f9c6. serve.mjs: malformed escape now caught -> 404 (F-20 fix confirmed live: /%E0%A4%A 404, server still up). Probed traversal (..%2f, %2e%2e), dotfiles (/.git/config), /%00 -> all 404; startsWith(root+sep) check, extension allow-list, dotfile block, GET-only, bound to 127.0.0.1. Client: src/app.js writes only textContent, no innerHTML/eval; no secrets, no external input rendered. Controller ignores late readings after cancel and aborts the run (AC-5). Latest changes are CSS only.
- 2026-12-05 04:46 · **Elias** (Engineering Manager) · ✅ approved
  > Read all three commits and the files on disk. All 12 first-commit files are in scope; the server fix adds only test/serve.test.mjs, which covers F-20. controller.js ignores a cancelled run's late readings by checking 'current === run', aborts the signal, and restarts with a download. dial.js angles match SF-2 and rest on 200 above it. readout.js matches SF-3, SF-4, SF-5, SF-8 and SF-9, rounding 9.96 to 10. The transport aborts both fetch and XHR on the signal. The malformed-URL decode is now inside the try/catch. npm test: 38/38 passed. Controller tests use a fake engine. F-22's pixel size was not re-measured by me; Ada's reply explains the helper left the readout in its message style.
- 2026-12-05 04:47 · **Grace** (QA Engineer) · ✅ approved
  > npm test 38/38 pass. Real Chrome runs at 808x693@2x: TC-1 opens and auto-starts, down shows arrow-down and 51 Mbps, needle 46.2deg (between 20 and 50 labels... follows number), then up arrow-up 2.9, needle -108.5deg: PASS (AC-2,3,4). TC-2 Cancel during upload: Test cancelled, button Test again, needle -135deg (AC-5,7, SF-8, SF-5). TC-3 Cancel during download x3, then 3s watch: 0 speed.cloudflare.com requests after press (one earlier +1ms POST was the click racing the mark, not reproducible). TC-4 Test again restarts with arrow-down and Cancel. TC-5 no console errors. Visual compare of down.png with docs/design/speed-test.png: dial, ticks, labels, readout, button match; header, info row and dock are T-04 by scope. Controller tests use a fake engine and cover late readings ignored. F-20 verified fixed, F-22 reply is credible (readout 24px running style matches design).
  - evidence: [T-02-grace-23-down.png](evidence/T-02-grace-23-down.png), [T-02-grace-24-up.png](evidence/T-02-grace-24-up.png), [T-02-grace-25-cancelled.png](evidence/T-02-grace-25-cancelled.png)
- 2026-12-05 04:48 · **Mike** (UI Designer) · ✅ approved
  > Re-rendered with compare.mjs at design state; bbox: readout 90x36 vs 90x37 (centre within 0.5px), unit centre within 0.5px, button 256x92 identical box and centre. Dial face, rim and button edge/shadow match side by side (F-23, F-24 fixed). F-22 confirmed: helper artifact, running readout matches.
  - verified F-22, F-23, F-24
  - evidence: [T-02-mike-26-side-dial.png](evidence/T-02-mike-26-side-dial.png), [T-02-mike-27-side-readout.png](evidence/T-02-mike-27-side-readout.png), [T-02-mike-28-side-button.png](evidence/T-02-mike-28-side-button.png)
- 2026-12-05 04:48 · **Nora** (Product Owner) · ✅ approved
  > Read controller, dial, readout, app and index.html; npm test 38/38; viewed Grace's cancelled screenshot. AC-2 auto-start via controller.start() on load; AC-3/4 arrow and number follow readings (down then up); AC-5/7 cancel aborts, ignores late readings, needle to 0, shows Test cancelled + Test again; Test again restarts with down. SF-2 scale 0..200 at 45 deg steps, SF-3 Mbps, SF-4 Cancel, SF-5 Test again, SF-8 Test cancelled, SF-9 formatSpeed rounds 85.4->85, 8.43->8.4. Nothing extra beyond a sr-only status and a dev serve script, both supportive. Release note: The page now opens straight into a live speed test on a dial, and you can cancel and test again.

</details>

### T-03

**Keep both results on screen when a test ends, and say when it fails** · UI · Done · serves AC-6, AC-8 · facts SF-5, SF-6, SF-7

_Why:_ AC-6 is the answer the person came for; AC-8 keeps a failure from looking like a slow connection.

The finished screen (both results side by side in the readout's style, Test again) and the failed screen (Test failed, Try again), built on T-02's readout and button.

**Acceptance checks**

- Given a test that finishes, then the needle returns to 0, the readout shows ↓ <download> and ↑ <upload> side by side, each with Mbps under it, and the button reads Test again
- Given the finished screen, when Test again is pressed, then a new test starts with ↓
- Given the test servers can't be reached or the connection drops mid-test, then the readout reads Test failed and Check your connection and try again., the needle returns to 0, no speed is shown and the button reads Try again
- Given the failed screen, when Try again is pressed, then a new test starts with ↓
- Given a fake engine that finishes or fails, then npm test shows the controller's finished and failed states

**How to test**

1. npm start, open http://localhost:5173 and let the test finish: both results side by side, with Test again
2. Press Test again: a new test starts with ↓
3. Reload and switch DevTools › Network to Offline during the download: the screen reads Test failed with Try again, and shows no speed
4. Switch back to Online and press Try again: a new test starts

**Scope:** `index.html`, `src/styles.css`, `src/app.js`, `src/controller.js`, `src/readout.js`, `test/controller.test.mjs`, `test/readout.test.mjs` · **Design:** design/T-03-speed-test.png

**Commits**

- `f3b93ce` feat(page): keep both results on screen when a test ends, and say when it fails [T-03] (+181 −48)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-25 | Mike | nit | src/styles.css:~215 | On the failed screen the line Check your connection and try again. is about 210px wide and its ends run about 3px past the inner dial edge at that height (screenshot ui3/fail.png). Optional: let it wrap or shrink it slightly. | verified in `a56a981` |

<details><summary><b>Conversation</b></summary>

- 2026-12-05 04:48 · **Ada** (Developer)
  > Plan: (1) src/controller.js: the run's outcome now counts. Finished shows { phase: finished, results }, and any failure of the current run shows { phase: failed }; a cancelled or replaced run's outcome is ignored, so Cancel never turns into Test failed. (2) src/readout.js: every state is one or two items (arrow, number or message, the line under it). Finished is ↓ download and ↑ upload with Mbps (SF-6) and Test again (SF-5); failed is Test failed / Check your connection and try again. / Try again (SF-7), with no speed. (3) index.html + src/styles.css + src/app.js: a second readout item side by side for the results; the needle returns to 0 (A-9, A-6). (4) Tests: controller (finished, failed, Test again and Try again, late outcomes ignored) and readout (finished and failed words). Checked in Chrome: a real finished run, and a failure by cutting the network mid-test.
- 2026-12-05 04:51 · **Ada** (Developer) committed `f3b93ce` feat(page): keep both results on screen when a test ends, and say when it fails [T-03]
- 2026-12-05 04:51 · **Ada** (Developer)
  > Tried for real in Chrome against speed.cloudflare.com. A full test ends on ↓ 54 Mbps and ↑ 3.4 Mbps side by side with Test again, the needle at 0, and the screen-reader status 'Download 54 Mbps, upload 3.4 Mbps'. Cutting the network 2.5 s into the download shows Test failed / Check your connection and try again. with Try again and no speed; back online, Try again starts a new download (↓ 58). Found and fixed before submitting: with the results at the running readout's height the resting needle ran into the left result and three-digit speeds (↓ 940 ↑ 120) ran into the 200 label, so the results row sits just below the scale labels (screenshots attached). The console line in the offline run is the browser reporting the request the test cut off. 44 tests pass.
  - evidence: [T-03-ada-29-T-03-finished-real-run.png](evidence/T-03-ada-29-T-03-finished-real-run.png), [T-03-ada-30-T-03-failed-network-drop.png](evidence/T-03-ada-30-T-03-failed-network-drop.png), [T-03-ada-31-T-03-try-again.png](evidence/T-03-ada-31-T-03-try-again.png), [T-03-ada-32-T-03-results-clear-of-needle-and-labels.png](evidence/T-03-ada-32-T-03-results-clear-of-needle-and-labels.png)
- 2026-12-05 04:51 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 44/44 passed
  - evidence: [33-T-03-check.log](evidence/33-T-03-check.log)
- 2026-12-05 04:51 · **Viktor** (Security Engineer) · ✅ approved
  > Read f3b93ce in full (index.html, app.js, controller.js, readout.js, styles.css, tests). Client-only change with no endpoints, storage, secrets or new dependencies. All output is written with textContent (app.js render), with no innerHTML. Failed state carries no engine error text or speed, so nothing leaks to the DOM. Stale runs are guarded by current===run, so a cancelled or replaced run cannot overwrite state. No exploitable issue found.
- 2026-12-05 04:52 · **Elias** (Engineering Manager) · ✅ approved
  > Read f3b93ce in full: only in-scope files. Controller ignores stale or cancelled runs, so cancel is not a failure, and a failure never carries a speed. Readout and render handle one or two items, and the old single-item callers are updated. Tests cover finished, failed, restart and late-replaced runs, and would fail without the change. Live run in headless Chrome: the finished screen shows both results side by side with Test again, and Test again starts with a down arrow. Going offline gives Test failed with the exact SF-7 texts and Try again, and Try again after going online starts a new test. In the failed screenshot the needle was still easing back, so I read its value after the run. Spacing of the results row vs the 0 and 200 labels is tight but clear.
  - evidence: [T-03-elias-34-elias-finished.png](evidence/T-03-elias-34-elias-finished.png), [T-03-elias-35-elias-failed.png](evidence/T-03-elias-35-elias-failed.png)
- 2026-12-05 04:53 · **Grace** (QA Engineer) · ✅ approved
  > npm test 44/44 pass. Real headless-Chrome runs against localhost:5173. TC-1 finished: phase finished, readout shows down 59 and up 19 side by side each with Mbps, needle --needle -135deg (0), button Test again (AC-6, SF-5, SF-6). TC-2 Test again click: new running test starts with the down readout, button Cancel. TC-3 servers unreachable (host-resolver block) and network cut mid-test (--offline): phase failed, readout 'Test failed' / 'Check your connection and try again.', no speed shown, needle -135deg, button Try again, status text matches (AC-8, SF-7). TC-4 Try again after restoring network: new test starts, runs and finishes (46/20). Re-clicking Try again with servers still blocked fails again, as expected. Reviewed the diff: controller guards stale runs (cancelled/replaced runs cannot overwrite state), failed state carries no results; new controller and readout tests assert finished/failed outcomes. Screenshots checked: layout clear of the 0/200 labels, no undefined/NaN. Edge noted, not a defect: second arrow svg reuses #arrow-fade from the first item, fine as long as the first item is never hidden.
  - evidence: [T-03-grace-36-finished.png](evidence/T-03-grace-36-finished.png), [T-03-grace-37-failed.png](evidence/T-03-grace-37-failed.png)
- 2026-12-05 04:55 · **Mike** (UI Designer) · ✅ approved with notes
  > Rendered at 808x693 @2x against docs/design/speed-test.png. Finished (real test): needle back at 0, down-arrow 27 and up-arrow 13 side by side each with Mbps under, in the running readout's type, button Test again; pressing it starts a new test. Failed (servers unreachable): Test failed / Check your connection and try again. in place of number and unit, needle at 0, no speed, button Try again, status text matches. Copy matches SF-5/6/7. Styles reuse the readout tokens. Only the dial, readout and button were checked; the header and info row are not on the page yet (other tasks). Not checked: other widths, keyboard focus.
  - raised F-25
  - evidence: [T-03-mike-38-fin.png](evidence/T-03-mike-38-fin.png), [T-03-mike-39-fail.png](evidence/T-03-mike-39-fail.png)
- 2026-12-05 04:56 · **Ada** (Developer) replied to F-25
  > Agreed: at 12 px the detail line is about 200 px wide, and 108 px below the centre the face is only about 180 px across. T-03 has moved on to acceptance, so the fix lands with T-04's style changes: the message readout moves 7 px up, where the face is wide enough and the resting needle has already ended. Mike can check it in T-04's UI review.
- 2026-12-05 04:56 · **Nora** (Product Owner) · ✅ approved
  > Checked commit f3b93ce (readout.js, controller.js, app.js, index.html, styles.css, tests) and evidence T-03-grace-36/37, ada-32, check log (44/44). AC-6 met: finished state shows both results, needle returns to 0 (render uses mbps only while running), button Test again; button click calls start when not running, so Test again and Try again start a new test with a down arrow (AC-6, AC-8, checks 2 and 4, covered by controller test). AC-8 met: any rejection of a current run gives phase failed, with no speed; cancel is not treated as failure. SF-5/6/7 exact: Test again, down/up arrows with Mbps under each, Test failed, Check your connection and try again., Try again. No extra features found; F-25 is a 3px nit deferred to T-04. Release note: when a speed test ends you now see both download and upload speeds and can run it again, and if the connection fails you are told so and can try again.
  - evidence: [T-03-grace-36-finished.png](evidence/T-03-grace-36-finished.png), [T-03-grace-37-failed.png](evidence/T-03-grace-37-failed.png), [T-03-ada-32-T-03-results-clear-of-needle-and-labels.png](evidence/T-03-ada-32-T-03-results-clear-of-needle-and-labels.png)

</details>

### T-04

**Frame the screen as designed: header, info row with real details, and dock** · UI · Done · sent back 2 times · serves AC-1, AC-9, AC-10, AC-11 · facts SF-1, SF-10, SF-11, SF-12

_Why:_ AC-1 needs the whole design on screen, AC-9 makes the info row real, AC-10 keeps the decorative icons inert and AC-11 covers phones.

Header: the title centred, the gear and ring at the right, no avatar (Q-05). Info row and dock at the bottom; icons cut from the design into assets/. src/info.js reads IP and provider from /meta, the OS from the browser. Phone layout (AC-11).

**Acceptance checks**

- Given the page opens, then the title Speed Test is centred at the top with the gear and ring at the right, there is no avatar (Q-05), and the info row and dock sit at the bottom as designed
- Given the page is served over http, when it loads, then the info row reads IP: <the public IP>, Provider: <the provider's name> and OS: <this device's system>
- Given the IP or the provider can't be read (the request fails, or the page is opened as a file), then that value reads –
- Given the gear, the ring or a dock icon, when it is clicked or tabbed to, then nothing happens; it takes no focus and screen readers skip it
- Given a 390 px wide screen, then the card fills the width, the dial shrinks to fit and the info row wraps without overlapping
- Given index.html, then npm test checks that the gear, ring and dock icons are images hidden from screen readers, with no link, button or tabindex, and that there is no avatar

**How to test**

1. npm start and open http://localhost:5173
2. Compare the header, the info row and the dock with docs/design/speed-test.png
3. Check the IP and the provider against https://speed.cloudflare.com, and the OS against this computer
4. Click every icon and press Tab through the page: nothing happens, and focus lands only on the button
5. Narrow the window to 390 px: everything fits and nothing overlaps

**Scope:** `index.html`, `src/styles.css`, `src/app.js`, `src/info.js`, `test/info.test.mjs`, `test/markup.test.mjs`, `assets/*` · **Design:** design/T-04-speed-test.png

**Commits**

- `a56a981` feat(page): frame the screen as designed: header, info row with real details, and dock [T-04] (+292 −1)
- `9b37df7` fix(page): wrap the failed screen's second line inside the dial [T-04] (+7 −0)
- `da61697` fix(page): remove the avatar, as asked in Q-05 [T-04] (+5 −10)

**Gates:** Elias ✅ · Viktor ✅ · Grace ✅ · Mike ✅ · Nora ✅

**Findings**

| | By | Severity | Where | Finding | Status |
|---|---|---|---|---|---|
| F-26 | Mike | nit | src/styles.css:277 | F-25 not fully gone: 'Check your connection and try again.' (12px, 211px wide) still touches the inner dial edge at the bottom of its line box (about 3-5px past at 808 width). Let it wrap to two lines or use max-width about 190px. | verified in `9b37df7` |
| F-27 | Mohamed Elbana | major | src/styles.css | Fix it first (F-26): on the failed screen, "Check your connection and try again." must stay inside the dial face before sign-off. | fixed in `9b37df7` |
| F-28 | Mohamed Elbana | major | index.html | Remove the avatar (Q-05): "remove this image as not part i want". AC-1 and AC-10 no longer include it. | fixed in `da61697` |

<details><summary><b>Conversation</b></summary>

- 2026-12-05 04:57 · **Ada** (Developer)
  > Plan: (1) index.html + src/styles.css: the header row (avatar, Speed Test, gear and ring), the info row as a description list (IP:, Provider:, OS: with the design's thin dividers) and the dock, placed where the design puts them at half its pixel size. The icons are cut from the design image into assets/ at 2x, keeping its Display P3 profile, as Q-04 chose: decorative images (alt=""), the icon groups aria-hidden, no links, buttons or tabindex. (2) src/info.js: the IP and the provider from https://speed.cloudflare.com/meta (SF-12) and the OS from the browser, named as SF-11 lists them; anything unreadable shows – (SF-10). src/app.js fills the row on load. (3) Phones (AC-11): at 600 px and below the info row stacks without dividers, and under 380 px the dial zooms down to fit. (4) Tests: test/info.test.mjs (meta OK, fetch rejects, non-OK status, missing field, not JSON; OS names) and test/markup.test.mjs (the icons are decorative, with nothing focusable). (5) Also fixes Mike's F-25 from T-03: the message readout moves 7 px up so the failed screen's detail line stays inside the face.
- 2026-12-05 05:01 · **Ada** (Developer) committed `a56a981` feat(page): frame the screen as designed: header, info row with real details, and dock [T-04]
- 2026-12-05 05:01 · **Ada** (Developer)
  > Built and checked. Against the design at 2x (sample values in the info row, never a real IP): avatar, gear, ring and all five dock icons within one device pixel, info row centre within half a pixel, title within one pixel. Real data in Chrome: the IP and the provider equal Cloudflare's /meta answer and the OS reads macOS (values withheld in the evidence; they identify the tester). Phones: found and fixed a sideways scroll at 390 px (the page's grid column grew to the 800 px card); now 390, 360 and 320 px have no sideways scroll and nothing outside the card. F-25 from T-03 is fixed here: the message readout moved 7 px up. 55 tests pass.
  - evidence: [T-04-ada-40-T-04-design-vs-page.png](evidence/T-04-ada-40-T-04-design-vs-page.png), [T-04-ada-41-T-04-phone-390.png](evidence/T-04-ada-41-T-04-phone-390.png), [T-04-ada-42-T-04-checks.txt](evidence/T-04-ada-42-T-04-checks.txt)
- 2026-12-05 05:01 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 55/55 passed
  - evidence: [43-T-04-check.log](evidence/43-T-04-check.log)
- 2026-12-05 05:02 · **Viktor** (Security Engineer) · ✅ approved
  > Checked a56a981 diff. Tainted data: IP/provider come from Cloudflare /meta and are written only with textContent (src/app.js info row), type-checked and trimmed in src/info.js text(); no innerHTML/eval/insertAdjacent anywhere in src or index.html (grep empty). OS is a fixed map, never raw UA text. CSP in index.html:6 (default-src 'self'; connect-src speed.cloudflare.com only) already covers the meta fetch and local PNG assets; no new origins, no secrets, no cookies, no new packages. Fetch failures and non-OK/non-JSON bodies resolve to null so the row shows the dash; no unhandled rejection. Icons are plain img alt='' under aria-hidden containers with no a/button/tabindex, tests enforce it. Dev server (scripts/serve.mjs) unchanged: GET only, allow-listed types, no dotfiles, root-confined. Privacy: the user's IP is displayed locally and sent nowhere except the Cloudflare request that returns it. npm test passes.
- 2026-12-05 05:02 · **Elias** (Engineering Manager) · ✅ approved
  > Read commit a56a981 and the files on disk; every changed file is in scope. npm test passes 55/55. In headless Chrome the header, info row and dock match the layout. The info row's IP and provider match Cloudflare /meta (true), OS is macOS, and there is no sideways scroll at 390px (scrollWidth equals the viewport). Clicking icons and pressing Tab lands only on the Cancel button. The markup tests check alt, no link/button/tabindex and aria-hidden, and the info tests cover failure, non-JSON and OS cases. I replaced the real IP and provider in the screenshots with sample values. Nit: the dial doesn't shrink at 390px, but it fits the width, so AC-11 holds.
  - evidence: [T-04-elias-44-desk.png](evidence/T-04-elias-44-desk.png), [T-04-elias-45-phone.png](evidence/T-04-elias-45-phone.png)
- 2026-12-05 05:03 · **Grace** (QA Engineer) · ✅ approved
  > npm test 55/55 pass. TC-1 desktop 1280: avatar, Speed Test title, gear, ring top; info row and 5-icon dock bottom, matches design except VPN IP/Proxy replaced per Q-03 (pass). TC-2 info row: IP and Provider equal Cloudflare /meta (ipMatch true, provMatch true, values masked in screenshots), OS macOS correct (pass). TC-3 Cloudflare unreachable via host-resolver-rules: IP and Provider read –, OS macOS (pass). TC-4 clicked avatar, gear/ring, dock icon: no change, no console errors; first Tab lands on BUTTON.action, second leaves page; markup test checks alt empty, aria-hidden, no a/tabindex (pass). TC-5 390px: scrollWidth 390 = clientWidth 390, card 382 wide, dial shrinks, info row wraps to three centred lines without overlap, thin separators drop when wrapped (pass, acceptable). TC-6 markup.test.mjs asserts icons are alt="" images with no link/button/tabindex, hidden from screen readers (pass). Info and markup tests assert outcomes. Not checked: opening as file:// directly.
  - evidence: [T-04-grace-46-desktop.png](evidence/T-04-grace-46-desktop.png), [T-04-grace-47-phone.png](evidence/T-04-grace-47-phone.png), [T-04-grace-48-offline.png](evidence/T-04-grace-48-offline.png)
- 2026-12-05 05:05 · **Mike** (UI Designer) · ✅ approved with notes
  > Rendered at 808x693@2x against docs/design/speed-test.png (compare.mjs): header (avatar, Speed Test title, gear, ring) overlays the design with no visible offset; dock icons match in size, spacing and crop; info row sits at the designed height with the designed 14px label/value styling and thin dividers, three items per Q-03. Real values: IP and provider fill in after /meta (IP shape ###.###.##.##, provider present), OS reads macOS. With speed.cloudflare.com blocked the row reads IP: – Provider: – OS: macOS (SF-10, check 3). Icons are img alt='' inside aria-hidden containers, no tabindex; first Tab lands on the action button. 390 and 340 widths: scrollWidth equals viewport, card fills width, dial shrinks (365px at 390), info row stacks centred without overlap, dock fits (p390.png). F-25 verified only partly: the failed-state line is still 211px wide (299.7 to 510.8) and its bottom edge sits about 3-5px outside the inner dial edge (face centre 404,281.5 r150); at mid-line height it now sits inside by about 2px, so it reads as inside on screen but is still tight. Not worth blocking.
  - raised F-26
  - verified F-25
  - evidence: [T-04-mike-49-diff.png](evidence/T-04-mike-49-diff.png), [T-04-mike-50-side-header.png](evidence/T-04-mike-50-side-header.png), [T-04-mike-51-side-info.png](evidence/T-04-mike-51-side-info.png), [T-04-mike-52-side-dock.png](evidence/T-04-mike-52-side-dock.png), [T-04-mike-53-p390.png](evidence/T-04-mike-53-p390.png), [T-04-mike-54-fail.png](evidence/T-04-mike-54-fail.png)
- 2026-12-05 05:06 · **Nora** (Product Owner) · ✅ approved
  > Checked commit a56a981, the design image, Mike's design diff and 390px shots, and Ada's checks file. AC-1: avatar, Speed Test title (SF-1), gear, ring, info row and five dock icons are all in place and match the design positions. AC-9/SF-10/SF-11/SF-12: src/info.js reads clientIp and asOrganization from https://speed.cloudflare.com/meta and the OS from the browser (macOS, Windows, iOS, Android, ChromeOS, Linux). The row reads IP:, Provider:, OS: in that order with thin dividers, and any value that cannot be read stays an en dash. Ada confirmed the IP and provider match Cloudflare's answer (true/false only, values not recorded). Brief Q-03 replaces the design's VPN IP and Proxy, so that is correct. AC-10: the avatar and icons are img alt='' with no link, button or tabindex, and the gear/ring and dock are aria-hidden. test/markup.test.mjs enforces this (acceptance check 6). AC-11: at 390px the card is 382px with no sideways scroll, and the info row stacks without overlap; Ada also checked 360 and 320. Nothing extra was built. The only open item is Mike's F-26, a nit: the failed-screen line still touches the dial edge by 3-5px. That is cosmetic and is not one of this task's criteria. Release note: the speed test page now shows the full screen as designed, with your IP address, internet provider and operating system along the bottom.
  - evidence: [T-04-mike-49-diff.png](evidence/T-04-mike-49-diff.png), [T-04-mike-53-p390.png](evidence/T-04-mike-53-p390.png), [T-04-ada-42-T-04-checks.txt](evidence/T-04-ada-42-T-04-checks.txt)
- 2026-12-05 05:07 · **Mohamed Elbana** · 🔴 changes requested
  > In chat after testing: "Works, sign it off", and for Mike's F-26: "Fix it first". Sign-off waits for this fix.
  - raised F-27
- 2026-12-05 05:09 · **Ada** (Developer) asked Q-05
  > The avatar photo at the top left of the card: keep it as designed, or remove it?
- 2026-12-05 05:09 · **Mohamed Elbana** answered Q-05
  > remove this image as not part i want
- 2026-12-05 05:09 · **Mohamed Elbana** · 🔴 changes requested
  > In chat while testing, with a screenshot of the avatar: "remove this image as not part i want" (Q-05).
  - raised F-28
- 2026-12-05 05:09 · **Ada** (Developer) committed `9b37df7` fix(page): wrap the failed screen's second line inside the dial [T-04]
- 2026-12-05 05:13 · **Ada** (Developer) committed `da61697` fix(page): remove the avatar, as asked in Q-05 [T-04]
- 2026-12-05 08:11 · **Ada** (Developer) ran the checks: passed
  > ✓ npm test · 55/55 passed
  - evidence: [56-T-04-check.log](evidence/56-T-04-check.log)
- 2026-12-05 08:11 · **Elias** (Engineering Manager) · ✅ approved
  > Read all 3 commits; avatar gone, scope held, F-26 wrap in place, info/markup tests cover AC-9/10/6; live 900px and 390px render match design, no sideways scroll.
  - evidence: [T-04-elias-57-speed-test.png](evidence/T-04-elias-57-speed-test.png)
- 2026-12-05 08:11 · **Viktor** (Security Engineer) · ✅ approved
  > Values from /meta set via textContent (no HTML injection), no secrets, no new deps; failures fall back to the dash; icons inert and aria-hidden, no links or tabindex.
  - evidence: [T-04-viktor-58-index.html](evidence/T-04-viktor-58-index.html), [T-04-viktor-59-info.js](evidence/T-04-viktor-59-info.js)
- 2026-12-05 08:13 · **Grace** (QA Engineer) · ✅ approved
  > npm test 55/55; live: IP/provider/OS real (true), – on blocked network, 0 avatar imgs, clicks/Tab land only on button, 390px scrollWidth=390, no console errors
  - evidence: [T-04-grace-60-main.png](evidence/T-04-grace-60-main.png), [T-04-grace-61-fail.png](evidence/T-04-grace-61-fail.png), [T-04-grace-62-phone.png](evidence/T-04-grace-62-phone.png)
- 2026-12-05 08:13 · **Mike** (UI Designer) · ✅ approved
  > Compared header/info/dock with design: title centred, gear+ring right, no avatar; F-26 fixed (failed line wraps inside dial, bottom ~815 vs face 865); 390px info stacks, no overlap
  - verified F-26
  - evidence: [T-04-mike-63-side-header.png](evidence/T-04-mike-63-side-header.png), [T-04-mike-64-fail.png](evidence/T-04-mike-64-fail.png), [T-04-mike-65-phone.png](evidence/T-04-mike-65-phone.png)
- 2026-12-05 08:13 · **Nora** (Product Owner) · ✅ approved
  > AC-1/9/10/11 and SF-1/10/11/12 checked in diff and screenshots (desktop, failed, 390px): no avatar, info row real or –, icons inert, failed text inside dial. Release note: page shows your IP, provider and OS.
  - evidence: [T-04-grace-60-main.png](evidence/T-04-grace-60-main.png), [T-04-mike-64-fail.png](evidence/T-04-mike-64-fail.png), [T-04-mike-65-phone.png](evidence/T-04-mike-65-phone.png)

</details>

## How to test the whole feature

```text
How to test: Internet speed test page
Branch feature/internet-speed-test-page (on top of main)

T-01 · Measure download, then upload, against Cloudflare's speed servers
  1. Run: npm test
  2. Expect test/speedtest.test.mjs and test/cloudflare.test.mjs to pass: live readings, the download-then-upload order, the growing request sizes, cancel, failure, the 10 s / 250 MB limits and the endpoints
  Expect: Given a network that moves 10 MB a second, when a test runs, then download readings of about 80 Mbps arrive first, then upload readings, and the test ends with both results · Given a test in progress, when it is cancelled, then the open request is aborted, no new request starts and the test ends as cancelled · Given a request that fails or answers with an HTTP error, when a test runs, then it ends as failed and reports no speed · Given a very fast network, when one direction runs, then it stops at 10 seconds or 250 MB, whichever comes first · Given any network, when one direction runs, then it makes a series of requests that start at 100 kB and grow to last about a second each, at most 50 MB, never one request for the whole test · Given the real transport, then downloads go only to https://speed.cloudflare.com/__down and uploads only to https://speed.cloudflare.com/__up

T-02 · Run a live test on the designed dial as soon as the page opens
  1. Start it: npm start, then open http://localhost:5173 in Chrome
  2. Watch: ↓ with a live number while downloading, then ↑ while uploading; the needle follows the number
  3. Reload, open DevTools › Network and press Cancel during the download: no new speed.cloudflare.com request starts after the press, and the screen reads Test cancelled with Test again
  4. Press Test again: a new test starts with ↓
  5. Compare the dial, the readout and the button with docs/design/speed-test.png at the same size
  Expect: Given the page opens, when it loads, then a test starts by itself and the readout shows ↓ and the live download speed, then ↑ and the live upload speed · Given a live speed, then the needle points at it on the scale (evenly between labels, resting on 200 above it) and the dark ticks trail behind the needle · Given 85.4 Mbps the number reads 85; given 8.43 Mbps it reads 8.4 · Given a running test, when Cancel is pressed, then no test request starts afterwards, the needle returns to 0, the readout reads Test cancelled and the button reads Test again · Given the cancelled screen, when Test again is pressed, then a new test starts with ↓ · Given a fake engine, when the controller starts, is cancelled and is started again, then npm test shows the running, cancelled and restarted states, and that a cancelled test's late readings are ignored

T-03 · Keep both results on screen when a test ends, and say when it fails
  1. npm start, open http://localhost:5173 and let the test finish: both results side by side, with Test again
  2. Press Test again: a new test starts with ↓
  3. Reload and switch DevTools › Network to Offline during the download: the screen reads Test failed with Try again, and shows no speed
  4. Switch back to Online and press Try again: a new test starts
  Expect: Given a test that finishes, then the needle returns to 0, the readout shows ↓ <download> and ↑ <upload> side by side, each with Mbps under it, and the button reads Test again · Given the finished screen, when Test again is pressed, then a new test starts with ↓ · Given the test servers can't be reached or the connection drops mid-test, then the readout reads Test failed and Check your connection and try again., the needle returns to 0, no speed is shown and the button reads Try again · Given the failed screen, when Try again is pressed, then a new test starts with ↓ · Given a fake engine that finishes or fails, then npm test shows the controller's finished and failed states

T-04 · Frame the screen as designed: header, info row with real details, and dock
  1. npm start and open http://localhost:5173
  2. Compare the header, the info row and the dock with docs/design/speed-test.png
  3. Check the IP and the provider against https://speed.cloudflare.com, and the OS against this computer
  4. Click every icon and press Tab through the page: nothing happens, and focus lands only on the button
  5. Narrow the window to 390 px: everything fits and nothing overlaps
  Expect: Given the page opens, then the title Speed Test is centred at the top with the gear and ring at the right, there is no avatar (Q-05), and the info row and dock sit at the bottom as designed · Given the page is served over http, when it loads, then the info row reads IP: <the public IP>, Provider: <the provider's name> and OS: <this device's system> · Given the IP or the provider can't be read (the request fails, or the page is opened as a file), then that value reads – · Given the gear, the ring or a dock icon, when it is clicked or tabbed to, then nothing happens; it takes no focus and screen readers skip it · Given a 390 px wide screen, then the card fills the width, the dial shrinks to fit and the info row wraps without overlapping · Given index.html, then npm test checks that the gear, ring and dock icons are images hidden from screen readers, with no link, button or tabindex, and that there is no avatar

Then confirm the feature as a whole:
  [ ] AC-1: A person who opens the page sees the Speed Test screen laid out as the design, without the avatar: the title, the gear and ring icons, the dial with its scale, the readout, the button, the info row and the dock.
  [ ] AC-2: Opening the page starts a test straight away: first download, then upload.
  [ ] AC-3: While a test runs, the needle and the number follow the measured speed as it changes.
  [ ] AC-4: The arrow before the number shows what is being measured: ↓ while downloading, ↑ while uploading.
  [ ] AC-5: Pressing Cancel while a test runs stops it straight away: the needle and the number stop following the test and no more test data is sent or received.
  [ ] AC-6: When a test finishes, the download and the upload results stay on screen, and Test again, in place of Cancel, runs a new test.
  [ ] AC-7: After Cancel, the screen says the test was cancelled and offers Test again.
  [ ] AC-8: When the test can't reach the test servers or the connection drops, the person sees that the test failed and can try again, and no speed is shown for the failed test.
  [ ] AC-9: The info row shows the person's real public IP, their internet provider and their operating system.
  [ ] AC-10: The gear, the ring and the dock icons look as in the design, do nothing when clicked, take no keyboard focus, and screen readers skip them.
  [ ] AC-11: On a phone-width screen (390 px), the whole screen fits the width: nothing overlaps and nothing scrolls sideways.
  [ ] SF-1: The title reads "Speed Test".
  [ ] SF-2: The dial's scale reads 0, 5, 10, 20, 50, 100, 200, evenly spaced from bottom left (0) to bottom right (200), 45° apart.
  [ ] SF-3: The unit under the number reads "Mbps".
  [ ] SF-4: The button reads "Cancel" while a test runs.
  [ ] SF-5: The button reads "Test again" after a test finishes or is cancelled.
  [ ] SF-6: A finished test shows "↓ <download>" and "↑ <upload>" side by side in the readout's place, each with "Mbps" under it.
  [ ] SF-7: A failed test reads "Test failed" in place of the number and "Check your connection and try again." in place of the unit, and the button reads "Try again".
  [ ] SF-8: A cancelled test reads "Test cancelled" in place of the number.
  [ ] SF-9: Speeds of 10 Mbps and more show as whole numbers ("85"); below 10 they show one decimal ("8.4").
  [ ] SF-10: The info row reads "IP:", "Provider:" and "OS:", in that order, each label followed by its value, separated by thin vertical lines as designed. A value that can't be read shows "–".
  [ ] SF-11: The operating system reads macOS, Windows, iOS, Android, ChromeOS or Linux.
  [ ] SF-12: The test downloads from https://speed.cloudflare.com/__down and uploads to https://speed.cloudflare.com/__up; the IP and the provider come from https://speed.cloudflare.com/meta.
  [ ] SF-13: Each direction measures for 10 seconds, or until 250 MB have moved, whichever comes first.
```

## The squad

| | Role | Reviews | Sent back |
|---|---|---|---|
| **Ada** | Developer | 8 commits | — |
| **Elias** | Engineering Manager | 12 | 1 |
| **Viktor** | Security Engineer | 7 | 1 |
| **Grace** | QA Engineer | 6 | 0 |
| **Mike** | UI Designer | 5 | 1 |
| **Nora** | Product Owner | 10 | 1 |

<sub>Generated by [Quintgate](https://github.com/m7amdelbana/quintgate) 1.0.0.</sub>

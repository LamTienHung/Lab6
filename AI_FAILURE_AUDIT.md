# AI_FAILURE_AUDIT.md — Lab 6

A log of every mistake the AI assistant made during this lab, how it was detected, how it was fixed,
and which rule now prevents it. Detection is always by a human or by an automated gate, never by the AI's own summary.
This file is updated after each exercise (EX) or homework (HW) is completed.

## 1. Categories
| Code | Meaning |
|---|---|
| PROC | Ignored the agreed workflow or process |
| ENV | Wrong assumption about the environment, account or network |
| TYPE | TypeScript / typing error |
| DEP | Wrong or non-existent dependency version / API |
| LOGIC | Wrong code logic |
| HALL | Hallucinated a tool, value or result |
| CONC | Concurrency issue |
| A11Y | Accessibility (WCAG) defect |
| TEST | Wrong test data or test setup |
| CI | CI / toolchain mismatch |

## 2. Summary
| ID | EX | Category | Failure | Detected by | Prevention rule |
|---|---|---|---|---|---|
| F-01 | Setup | ENV | One-line push on an empty repo → `src refspec main does not match any` | Human (terminal error) | Empty repo needs a first commit (`--allow-empty`) |
| F-02 | EX0 | PROC | Sent many files at once instead of one file per confirmation | Human | One file per message, wait for "ok" |
| F-03 | EX0 | PROC | Files sent out of dependency order → red imports | Human | Order: config → types → libs → hooks → components → entry |
| F-04 | EX0 | ENV | Assumed Firebase Email/Password provider was enabled → `auth/invalid-credential` | Human (screenshot) | List console setup steps before testing auth |
| F-05 | EX0 | LOGIC | Missing favicon → 404 in console | Human (console) | `<link rel="icon" href="data:," />` in `index.html` |
| F-06 | EX0 | PROC | Git commands given relative to the wrong folder | Human | Always `cd` to the absolute repo root first |
| F-07 | EX1 | TYPE | Implicit `any` on Express handler params after middleware arrays | `tsc` | Type `req`/`res` explicitly after spread middleware |
| F-08 | EX1 | ENV | Chose Cloudflare R2 without asking about a payment card; user had none → EX1 rebuilt on Cloudinary | Human | Ask about account constraints before picking a provider |
| F-09 | EX1 | PROC | Type import pointing to a file not yet sent | `tsc` | A file may import only files already sent |
| F-10 | EX1 | DEP | Diagnosed a missing `cloudinary` install as a typing problem | Human (`npm ls`) | Check `npm ls <pkg>` before blaming types |
| F-11 | EX1 | ENV | Mongo `querySrv ECONNREFUSED` (network refuses SRV lookups) | Server log | `dns.setServers(['8.8.8.8','1.1.1.1'])` in `db.ts` |
| F-12 | EX2 | DEP | Installed with a `beta` tag that does not exist → `ETARGET` | npm | Install existing tags, then pin versions from `npm ls` |
| F-13 | EX2 | LOGIC | Regex matched `<button>` inside a comment → found 2 of 3 violations | Inspector output vs fixture | Blank out comments before scanning tags |
| F-14 | EX2 | DEP | Default model `gemini-2.5-flash` already retired | API error | Check model availability; model id lives in `.env` |
| F-15 | EX2 | HALL | Agent invented a `find` string without reading the file | `applyPatch` rejection | Added `read_source`; agent must read before patching |
| F-16 | EX2 | HALL | Agent claimed a patch was applied when it was rejected | `git diff` | Runner prints real `APPLIED / REJECTED`; instruction rule |
| F-17 | EX2 | CONC | Parallel `applyPatch` calls on one file → lost update | `git diff` | Serialized write queue in `applyPatch.ts` |
| F-18 | EX2 | A11Y | Agent proposed `aria-label="Verify"` on the Like button | Human approval step | Reject with reason ("Why?") sent back to the agent |
| F-19 | EX2 | PROC | `EX2/.env.example` never created → `git add` staged nothing | git (pathspec error) | Verify paths with `Test-Path` before committing |
| F-20 | EX3 | TEST | Test expected a username to be valid but used `'  tu  '` (2 chars after trim, below the 3-char minimum) | Vitest (EX0) | Test data must respect the schema's own limits; boundary cases are named explicitly |
| F-21 | EX3 | A11Y | EX0 PostCard: Share button named "Copy evidence link", toggle names changed with state → WCAG 2.5.3 label-in-name violation | axe in Playwright | Constant names that start with the visible label; state via `aria-pressed`; feedback via `role="status"` |
| F-22 | EX3 | CI | CI used Node 22 (npm 10) while lockfiles were made on Node 24 (npm 11) → EX1 `npm ci` failed (missing `gcp-metadata`, `gaxios`, `https-proxy-agent`, `agent-base`) | GitHub Actions run #1 | CI uses the same Node major as local (Node 24) |
| F-23 | HW1 | PROC | Commands assumed the repo root while the terminal was in `HW1\api` (and later `HW1\`) → `Copy-Item` path not found, stray `HW1\src\lib` folder created | PowerShell error | Every command block starts with `Set-Location (git rev-parse --show-toplevel)` |
| F-24 | HW1 | PROC | `middleware/auth.ts` sent before `types/express.d.ts` → TS2339 `req.user` does not exist (repeat of F-03 / F-09) | `tsc` | Type declaration files are sent before any file that uses them |
| F-25 | HW1 | ENV | Read `EX0/.env` with a regex that counted the CRLF `\r` as a value → claimed Pusher was configured; told the user to reuse "the EX0 app" and a script copied empty keys into `HW1/api/.env` | Zod env guard (`PUSHER_KEY: Too small`) + user screenshot | Check secrets by trimmed length, never assume a provider is set up; ask which account/app to use |
| F-26 | HW1 | PROC | A manual step ("create package.json…") was written as a `#` comment inside a runnable block → `npm install` ran first → `ENOENT package.json` | npm error | Manual steps never go inside a command block; files are created by command (`Copy-Item` / here-string) |
| F-27 | HW1 | PROC | `HW1/web/playwright.config.ts` was never created; Playwright fell back to defaults and loaded Vitest unit files → "Vitest failed to access its internal state" | Playwright run | Config files are created by a here-string command and checked with `Test-Path` |
| F-28 | HW1 | A11Y | Story bubble name rendered as "Moderator , story with 2 posts": Chrome inserts a space between flex-child spans before the screen-reader-only text | Playwright `getByRole` exact-name assertion (before delivery) | E2E asserts exact accessible names; screen-reader text must read correctly with an inserted space |
| F-29 | HW1 | LOGIC | Pusher socket opened in the first StrictMode mount and closed while CONNECTING → console warning "WebSocket is closed before the connection is established" (hidden in EX0 because its Pusher keys were empty) | Human (DevTools console) | Effects that open sockets defer creation (`setTimeout(0)` + `clearTimeout`); verify "console clean" with real keys |

Totals: 29 failures · PROC 9 · ENV 5 · DEP 3 · A11Y 3 · LOGIC 3 · HALL 2 · TYPE 1 · CONC 1 · TEST 1 · CI 1.

---

## 3. Setup

### F-01 — Push to an empty repository
- **What happened:** `git push -u origin main` on a repo with no commits → `src refspec main does not match any`.
- **Fix:** `git commit --allow-empty -m "chore: init"` then push.
- **Rule:** A branch exists only after the first commit.

---

## 4. EX0 — React 19 social feed

### F-02 — Ignored the one-file workflow
- **What happened:** Several files were sent in one message although the user asked for one file per confirmation.
- **Fix:** Restarted EX0 from the first file.
- **Rule:** PROJECT_RULES §0 workflow — structure first, then one complete file per "ok".

### F-03 — Wrong file order
- **What happened:** `main.tsx` imported components not yet created → red errors in the editor.
- **Fix:** Re-ordered by dependency.
- **Rule:** TASK_DECOMPOSITION §0 step 2.

### F-04 — Firebase provider assumed enabled
- **What happened:** Sign-up failed with `auth/invalid-credential`; Email/Password was disabled in the console.
- **Fix:** Enabled the provider in Firebase Console → Authentication → Sign-in method.
- **Rule:** List external console setup before any auth test.

### F-05 — Favicon 404
- **What happened:** Browser requested `/favicon.ico` → 404 in the console, breaking the "console clean" check.
- **Fix:** Empty data-URI icon in `index.html`.

### F-06 — Git run from the wrong folder
- **What happened:** Commands were run inside `EX0/`, so paths like `EX0/src/...` did not resolve.
- **Fix:** Every git block starts with `cd "D:\For study\3-HK1\Web\Practical\Lab6"`.
- **Rule:** PROJECT_RULES §2.4.

---

## 5. EX1 — Express 5 API

### F-07 — Implicit any in handlers
- **What happened:** After spreading a middleware array, TypeScript could not infer handler params.
- **Fix:** Explicit `Request` / `Response` types; `uploadAvatar: RequestHandler[]`.
- **Rule:** PROJECT_RULES §2.1.

### F-08 — Provider chosen without asking
- **What happened:** Cloudflare R2 requires a payment card; the user had none. EX1 was deleted and rebuilt.
- **Fix:** Switched to Cloudinary signed direct upload (free, no card); same security model.
- **Rule:** Ask about account/payment constraints before choosing a cloud provider.

### F-09 — Import of a future file
- **What happened:** A route imported a type from a file that had not been sent yet.
- **Fix:** Moved the shared type to an earlier file.

### F-10 — Misdiagnosed missing package
- **What happened:** "Cannot find module 'cloudinary'" was treated as a typing issue; the package was simply not installed.
- **Fix:** `npm install cloudinary`.
- **Rule:** Run `npm ls <pkg>` first.

### F-11 — Mongo SRV lookup refused
- **What happened:** `querySrv ECONNREFUSED` on the local Windows network.
- **Fix:** Public DNS resolvers set in `src/lib/db.ts` before `mongoose.connect`.

---

## 6. EX2 — MCP server + agent

### F-12 — Non-existent `beta` tag
- **What happened:** `npm install @modelcontextprotocol/server@beta` → `ETARGET`.
- **Fix:** Installed latest, pinned exact versions in `package.json`.
- **Rule:** PROJECT_RULES §2.6.

### F-13 — Regex matched comments
- **What happened:** A commented `<button>` example shifted matching; only 2 of 3 real violations were reported.
- **Fix:** `blankComments()` before scanning (keeps line numbers).
- **Test:** `tests/scanners.test.ts` covers a button inside a comment.

### F-14 — Retired model
- **What happened:** `gemini-2.5-flash` returned a model-not-found error.
- **Fix:** `GEMINI_MODEL=gemini-3.5-flash-lite` in `.env`.

### F-15 — Hallucinated `find` text
- **What happened:** The agent guessed the code to replace; every patch was rejected ("find not found").
- **Fix:** New read-only tool `read_source`; instructions require reading before patching.

### F-16 — False "applied" claim
- **What happened:** The agent's final summary said a patch was applied, but `git diff` showed no change.
- **Fix:** `report()` prints the real outcome; the agent may claim success only when the tool says so.
- **Rule:** Review `git diff`, never only the agent's summary.

### F-17 — Lost update from parallel writes
- **What happened:** Two `applyPatch` calls in the same step read the same file; the second write erased the first.
- **Fix:** `serialized()` queue around read-modify-write.
- **Test:** `tests/applyPatch.test.ts` runs two patches concurrently and expects both.

### F-18 — Wrong accessible name
- **What happened:** The agent proposed `aria-label="Verify"` for the Like button.
- **Fix:** Human rejected it; the runner now asks "Why?" and sends the reason back to the agent.

### F-19 — Missing file broke the commit
- **What happened:** `git add` listed `EX2/.env.example`, which did not exist, so nothing was staged.
- **Fix:** Created the file with a PowerShell here-string, then committed.
- **Rule:** PROJECT_RULES §2.4 (`Test-Path`).

---

## 7. EX3 — Quality gates and CI

### F-20 — Test data violated the schema
- **What happened:** The "trims whitespace" test used `'  tu  '`, which becomes `tu` (2 chars) and is rejected by the 3-char minimum, so the test failed although the schema was correct.
- **Detected by:** Vitest in EX0.
- **Fix:** Trim test uses `'  tuan  '`; a separate "too short after trim" test uses `'  tu  '` and expects failure.
- **Rule:** Test data must respect the schema's limits; boundary cases get their own named test.

### F-21 — WCAG 2.5.3 label-in-name violation
- **What happened:** In `EX0/src/components/PostCard.tsx` the Share button showed "Share" but was named "Copy evidence link", and toggle names changed with state ("Unlike" etc.).
- **Detected by:** `@axe-core/playwright` in the E2E suite (`label-content-name-mismatch`).
- **Fix:** Constant names `Like post by X` / `Verify evidence by X` / `Share evidence by X`; icons `aria-hidden`;
  state only via `aria-pressed`; "Link copied" announced by a `role="status"` span (`.sr-status:empty { display: none }`).
- **Test:** E2E keeps `getByRole('button', { name: /^Like post by/ })` and the axe scan.
- **Rule:** PROJECT_RULES §2.3 and EX0 conventions.

### F-22 — CI Node version mismatch
- **What happened:** The workflow used Node 22 (npm 10). Lockfiles were generated locally with Node 24 (npm 11),
  and `npm ci` in EX1 reported packages missing from the lockfile (`gcp-metadata`, `gaxios`, `https-proxy-agent`, `agent-base`).
- **Detected by:** GitHub Actions run #1 (EX1 job red, e2e skipped).
- **Fix:** `node-version: 24` in `.github/workflows/ci.yml`; run #2 green on all 4 jobs.
- **Rule:** PROJECT_RULES §2.6 — CI uses the same Node major as local.

---

## 8. HW1 — Media social platform (api + web)

### F-23 — Commands relative to the wrong folder
- **What happened:** `Copy-Item EX1\tsconfig.json HW1\api\` was run from inside `HW1\api`; later `..\..\EX1\...` was run from `HW1\`. Paths did not resolve and `New-Item` created a stray `HW1\src\lib`.
- **Detected by:** PowerShell `ItemNotFoundException` / npm `ENOENT`.
- **Fix:** Removed the stray folder; every block now starts with `Set-Location (git rev-parse --show-toplevel)` then `Set-Location HW1\<project>`.
- **Rule:** Extends F-06 — never rely on the terminal's current folder.

### F-24 — Declaration file sent too late
- **What happened:** `HW1/api/src/middleware/auth.ts` (writes `req.user`) arrived before `HW1/api/src/types/express.d.ts`.
- **Detected by:** `tsc` — TS2339 `Property 'user' does not exist on type 'Request'`.
- **Fix:** Sent `express.d.ts`; typecheck clean.
- **Rule:** Same as F-03 / F-09 — type augmentations come first in the file order.

### F-25 — Assumed Pusher was already configured
- **What happened:** While reading the uploaded `EX0/.env`, the check `=(.+)$` matched the Windows `\r` line ending, so empty `VITE_PUSHER_KEY=` looked set. The AI told the user to reuse "the same app as EX0" and gave a script that copied the (empty) values into `HW1/api/.env`.
- **Detected by:** The Zod env guard in `HW1/api/src/config/env.ts` (`PUSHER_KEY: Too small`), then the user's screenshot of `EX0/.env`.
- **Fix:** Used the existing `lab5-chat` Pusher app; `app_id`, `key`, `secret`, `cluster` copied manually from App Keys; verified with a length-only check.
- **Rule:** Like F-04 / F-08 — confirm external accounts and keys with the user; check values by trimmed length, never print them.

### F-26 — Manual step hidden in a command block
- **What happened:** `# create package.json with the content above, then:` sat between commands, so `npm install` ran in an empty `HW1/web`.
- **Detected by:** `npm error enoent Could not read package.json`.
- **Fix:** `package.json` generated from EX0 with `Copy-Item` + `-replace`.
- **Rule:** A command block contains only commands; anything manual is a separate numbered step.

### F-27 — Playwright config missing
- **What happened:** `HW1/web/playwright.config.ts` was not created. Without a config, Playwright searched the whole folder and executed `tests/unit/*.test.ts`, which import Vitest.
- **Detected by:** `npm run test:e2e` → "Vitest failed to access its internal state".
- **Fix:** File created with a PowerShell here-string; `Test-Path` → `True`; 5 E2E passed.
- **Rule:** Same family as F-19 — create config files by command and verify with `Test-Path` before running tools.

### F-28 — Accessible name with a stray space
- **What happened:** First `StoriesStrip` version used `<span class="sr-only">, story with 2 posts</span>` after the username span. Chrome joins flex-child spans with a space → "Moderator , story with 2 posts".
- **Detected by:** Playwright `getByRole('button', { name: /^Moderator, story with 2 posts/ })` timed out (local run, before delivery).
- **Fix:** Screen-reader text changed to `story, 2 posts` → name "Moderator story, 2 posts"; test asserts the exact name.
- **Rule:** Assert exact accessible names in E2E; never start hidden text with punctuation.

### F-29 — StrictMode socket warning
- **What happened:** `HW1/web/src/hooks/useSocialFeed.ts` created the Pusher client inside the effect. StrictMode (dev) mounts → cleans up → mounts, so the first socket was closed while still CONNECTING and Chrome logged a warning. EX0 never showed it because its Pusher keys were empty.
- **Detected by:** Human, DevTools console with real Pusher keys.
- **Fix:** Client created in `setTimeout(0)`; cleanup calls `clearTimeout` first, so the first mount never opens a socket. Console clean, "Live updates on" kept.
- **Rule:** PROJECT_RULES HW1 conventions — defer socket creation in effects; the "console clean" check must run with real keys.

---

## 9. Patterns
- **Most failures were process or environment assumptions (14 of 29)**, not code: ask before assuming accounts, providers and folders. In HW1 alone, 4 of 7 were about folders, file order or missing files.
- **Agent output is untrusted (F-15, F-16, F-18):** read-before-write tools, real outcome reporting and human approval caught all three.
- **Automated gates found bugs humans missed (F-13, F-20, F-21, F-22):** every gate added in EX3 caught at least one real problem.
- **Configuration that was "never exercised" hides bugs (F-25, F-29):** EX0 looked clean only because Pusher was off; HW1 turned it on and exposed both an empty key and a StrictMode socket warning.
- **Write commands that do not depend on state (F-23, F-26, F-27):** absolute repo-root navigation and files created by command removed a whole class of errors.
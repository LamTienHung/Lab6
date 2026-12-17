# Lab 6 — Evidence Screenshots

Screenshots captured while building and verifying Lab 6. `F-xx` refers to entries in `../AI_FAILURE_AUDIT.md`.
Screenshots containing secrets (`.env` files, service-account keys, API keys) were intentionally excluded.

## setup/ — Repository bootstrap
| File | Shows |
|---|---|
| `01-empty-repo-created.png` | New public GitHub repo `LamTienHung/Lab6` |
| `02-push-empty-repo-error-F01.png` | One-line push on an empty folder → `src refspec main does not match any` |
| `03-commit-wrong-folder-pathspec-F06.png` | Commit block run from inside `EX0/` → pathspec errors |

## EX0/ — React 19 frontend (Ex 0.1 + 0.2)
| File | Shows |
|---|---|
| `01-console-clean-no-issues.png` | Feed rendered, DevTools Console empty ("No issues") |
| `02-firebase-email-user.png` | Firebase Auth user created via Email/Password |
| `03-github-repo-commits.png` | Atomic EX0 commits pushed (15 commits) |

## EX1/ — Express 5 media API (Ex 1.1 + 1.2)
| File | Shows |
|---|---|
| `01-mongo-srv-dns-error-F11.png` | `querySrv ECONNREFUSED` on Windows DNS before the fix |
| `02-server-running-mongo-connected.png` | API listening on :8080, MongoDB connected |
| `03-test-prep-firebase-token.png` | Firebase ID token obtained for the test account |
| `04-health-200-auth-401-validation-400.png` | Health 200, missing token 401, GIF / 6 MB → 400 |
| `05-signed-upload-fields.png` | `/media/sign` returns folder, one-time `public_id`, `signature` |
| `06-post-saved-foreign-url-400.png` | Post stored with Cloudinary URL; foreign URL rejected (400) |
| `07-avatar-multer-magic-bytes.png` | Avatar 201; fake `.jpg` 400 (magic bytes); wrong MIME 400 |
| `08-cloudinary-upload-and-tamper-invalid-signature.png` | Direct upload → `secure_url`; tampered folder → `Invalid Signature` |

## EX2/ — MCP server v2 + bounded QA agent (Ex 2.1 + 2.2)
| File | Shows |
|---|---|
| `01-npm-beta-tag-not-found-F12.png` | Guessed `beta` dist-tag → `ETARGET` |
| `02-installed-sdk-versions.png` | `@modelcontextprotocol/server@2.5.0`, `ai@7.1.4`, … |
| `03-inspector-connection-info.png` | MCP Inspector connected over STDIO, Tools (2) |
| `04-inspector-tool-read-only.png` | Tool title, READ-ONLY badge, described input schema |
| `05-check-env-leaks-6-findings-masked.png` | `isError: true` + structuredContent, secrets masked |
| `06-audit-wcag-2-violations-bug-F13.png` | Bug: `<button>` inside a comment hid a violation |
| `07-audit-wcag-3-violations-fixed.png` | After the fix: all 3 planted violations found |
| `08-inspector-3-tools-read-source.png` | `read_source` tool added (Tools (3)) |
| `09-path-traversal-blocked.png` | `dir=../EX1` → "outside the project root", server stays up |
| `10-agent-retired-gemini-model-F14.png` | Agent connected to both MCP servers; retired model error |
| `11-agent-hallucinated-find-secret-F15.png` | Agent invented file contents for a patch |
| `12-agent-hallucinated-find-span-F15.png` | Second invented snippet (`<span>Like</span>`) |
| `13-agent-first-report.png` | Agent report claiming a patch that was not applied |
| `14-git-diff-missing-aria-label-F16.png` | Real diff: claimed `aria-label` patch absent |
| `15-git-diff-lost-update-F17.png` | Concurrent patches: approved `<div>` change lost |
| `16-agent-read-source-browser-snapshot.png` | Fixed flow: `read_source`, `browser_snapshot`, verbatim `find` |
| `17-agent-wrong-aria-label-rejected-F18.png` | Semantically wrong label ("Verify" on a Like button) rejected |
| `18-two-patches-applied-write-lock.png` | Write lock: both approved patches `APPLIED` |
| `19-agent-final-report.png` | Final report matches reality (2 applied, 1 rejected) |
| `20-git-diff-final-correct.png` | Final diff: exactly the approved changes |

## EX3/ — AGENTS.md + CI quality gates (Ex 3.1)
| File | Shows |
|---|---|
| `01-eslint-ex0-clean.png` | ESLint (react-hooks rules) passes on EX0 |
| `02-vitest-ex0-caught-test-data-bug.png` | Vitest caught a wrong test fixture (2-char username) |
| `03-axe-caught-label-in-name-violation.png` | axe-core caught WCAG 2.5.3 `label-content-name-mismatch` |
| `04-vitest-ex1-env-contract-port.png` | Zod env contract rejected `PORT=0` in test config |
| `05-actions-run1-ex1-failed.png` | CI run #1: EX1 red, E2E skipped |
| `06-actions-npm-ci-lockfile-mismatch.png` | Root cause: lockfile vs npm version mismatch |
| `07-actions-runs-list.png` | Run #1 red → run #2 green after the fix |
| `08-actions-run2-all-green.png` | All 4 jobs green (3 quality gates + Playwright/axe) |
| `09-ex0-vitest-14-e2e-4-passed.png` | EX0: 14 unit + 4 E2E passed |
| `10-ex1-vitest-25-passed.png` | EX1: 25 tests passed |
| `11-ex2-vitest-21-passed.png` | EX2: 21 tests passed (F-13/F-15/F-17 regressions) |


## HW1/ — Full-stack media social platform (`HW1/api` + `HW1/web`)
| File | Shows |
|---|---|
| `01-api-running.png` | `HW1/api` listening on :8080, MongoDB connected, CORS origin allowlist |
| `02-health-feed-sign-401.png` | Health 200, feed in the new wire format, `/media/sign` without token → 401 |
| `03-api-vitest-14-passed.png` | `HW1/api`: 14 tests passed (auth, idempotent retry, E11000 race, broadcast once) |
| `04-web-console-clean-live-on.png` | `HW1/web` feed with "Live updates on" and an empty DevTools Console (after F-29) |
| `05-upload-progress-pending.png` | Optimistic card shown instantly with a live `<progress>` bar |
| `06-pusher-debug-inserted.png` | Pusher Debug Console: one `inserted` event on channel `posts` |
| `07-story-dialog.png` | Stories strip bubble opened as a native `<dialog>` ("Story by …") |
| `08-client-validation.png` | GIF / file over 5 MB rejected before any request is sent |
| `09-web-vitest-18-passed.png` | `HW1/web`: 18 unit tests passed (reducer, stories, schemas) |
| `10-web-e2e-axe-5-passed.png` | `HW1/web`: 5 Playwright tests passed, axe WCAG 2.2 on feed and dialog |
| `11-actions-hw1-green.png` | GitHub Actions: 5 quality-gate jobs + 2 E2E jobs green |
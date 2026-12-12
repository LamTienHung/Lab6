# TASK_DECOMPOSITION.md — Lab 6

How each exercise was broken into small, verifiable tasks, each with its own check.
Rule: one task produces one commit, and every task has a check that proves it is done.
This file is updated after each exercise (EX) or homework (HW) is completed.

## 0. Method
1. Read the exercise spec and list the required behaviours and the forbidden patterns.
2. Order the files by dependency (config → types/schemas → libs → hooks/middleware → components/routes → entry).
3. Write one file at a time; run `npm run typecheck` before moving on, so no file is ever red.
4. Verify manually first, then lock the behaviour in with automated tests (Vitest / Playwright).
5. Commit atomically from the repo root, using `type(EXn): summary`.
6. Record every AI mistake in `AI_FAILURE_AUDIT.md` and every new rule in `PROJECT_RULES.md`.

## 1. Overview
| Folder | Spec | Tasks | Tests | Status |
|---|---|---|---|---|
| `EX0/` | Ex 0.1 + 0.2 — React 19 / Firebase v10 / FormData / Pusher | 10 | 14 unit + 4 E2E (axe) | Done |
| `EX1/` | Ex 1.1 + 1.2 — Express 5 / Mongoose 8 / Cloudinary signed upload / Multer 2 | 11 | 25 | Done |
| `EX2/` | Ex 2.1 + 2.2 — MCP server (SDK v2) / ToolLoopAgent + Playwright MCP | 11 | 21 | Done |
| `EX3/` | Ex 3.1 + 3.2 — AGENTS.md / CI gates / 2026 career skills | 9 | runs all 64 | Done |

---

## 2. EX0 — Exercises 0.1 + 0.2 (React 19 social feed)

### 2.1 Requirements extracted
- Replace legacy code: `createRoot` (no `ReactDOM.render`), Firebase v10 modular (no v8 namespaced API), browser `FormData` (no `form-data` package).
- Accessible auth dialog (native `<dialog>`, labelled inputs) and post form (uncontrolled, Zod-validated).
- Feed with real-time delta sync over Pusher: merge by `_id`, no full refetch, clean unsubscribe.
- WCAG 2.2 for Like / Verify / Share: real `<button>`, `aria-pressed`, constant accessible names.

### 2.2 Tasks
| # | Task | Files | Check |
|---|---|---|---|
| T0.1 | Vite + React 19 + TS strict scaffold | `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.env.example` | `npm run typecheck` clean |
| T0.2 | Env typing + Firebase v10 init | `src/vite-env.d.ts`, `src/lib/firebase.ts` | Typecheck; app boots without console errors |
| T0.3 | Zod schemas + post types | `src/schemas/auth.ts`, `src/types/post.ts` | Unit tests (14) |
| T0.4 | API wrapper + mock data | `src/lib/api.ts`, `src/data/mockPosts.ts` | `res.ok` checked; feed renders mock posts |
| T0.5 | Auth hook (`onAuthStateChanged`, `[]` deps) | `src/hooks/useAuth.ts` | Sign up / log out / sign in works |
| T0.6 | Feed hook with `mergePost` + Pusher cleanup | `src/hooks/useSocialFeed.ts` | No duplicates; StrictMode double-mount clean |
| T0.7 | Auth dialog (`<dialog>`, `useId` labels) | `src/components/AuthDialog.tsx` | Keyboard-only flow; Esc closes |
| T0.8 | Post form (FormData, uncontrolled) | `src/components/PostForm.tsx` | New post appears at top |
| T0.9 | Post card + feed + app shell + styles | `PostCard.tsx`, `Feed.tsx`, `App.tsx`, `main.tsx`, `index.css` | Like / Verify / Share toggle; `aria-pressed` updates |
| T0.10 | Quality gates (ESLint, Vitest, Playwright + axe) | `eslint.config.js`, `vitest.config.ts`, `tests/**`, `playwright.config.ts` | lint 0 · 14 unit · 4 E2E pass |

### 2.3 Verification results
- Typecheck clean, lint clean, Vitest 14/14, Playwright 4/4 (axe: 0 violations after F-21 fix).
- Manual: sign up `test1@gmail.com` → post → Like / Verify / Share → console clean.

---

## 3. EX1 — Exercises 1.1 + 1.2 (Express 5 API, secure media)

### 3.1 Requirements extracted
- Express 5 async handlers (no try/catch), Mongoose 8 promises, firebase-admin modular token check.
- Media never stored in MongoDB; evidence images go straight to object storage via a signed request
  (Cloudinary chosen instead of R2: no payment card required — see F-08).
- Avatar proxy upload hardened: Multer ≥ 2.3.0 limits, MIME filter, magic-byte sniff.
- Identity from the verified token only; Zod validation at every boundary; CORS allowlist.

### 3.2 Tasks
| # | Task | Files | Check |
|---|---|---|---|
| T1.1 | Scaffold + env schema (fail fast, names only) | `package.json`, `tsconfig.json`, `.env.example`, `src/config/env.ts` | Missing var → clear exit |
| T1.2 | Mongo connection (+ public DNS for SRV) | `src/lib/db.ts` | Server logs "connected" (F-11) |
| T1.3 | Firebase Admin + auth middleware | `src/lib/firebaseAdmin.ts`, `src/middleware/auth.ts`, `src/types/express.d.ts` | No token → 401 |
| T1.4 | Upload policy + magic bytes | `src/schemas/media.ts`, `src/lib/magicBytes.ts` | 8 magic-byte tests |
| T1.5 | Cloudinary signing + buffer upload | `src/lib/storage.ts` | Signed fields returned; tampered field → "Invalid Signature" |
| T1.6 | Post schema (CDN prefix) + model (index, timestamps) | `src/schemas/post.ts`, `src/models/Post.ts` | Foreign URL → 400 |
| T1.7 | Hardened Multer + error mapper | `src/middleware/upload.ts`, `src/middleware/error.ts` | 6 MB / gif / wrong MIME → 400 |
| T1.8 | Routes `/media/sign`, `/media/avatar`, `/posts` | `src/routes/media.ts`, `src/routes/posts.ts` | Avatar 201 / fake `.jpg` 400; post 201 |
| T1.9 | App factory + server entry | `src/app.ts`, `src/server.ts` | `GET /health` 200 |
| T1.10 | Architecture doc | `ARCHITECTURE.md` | 3-step flow + guardrails documented |
| T1.11 | Quality gates (ESLint, Vitest + supertest, mocked Firebase) | `eslint.config.js`, `vitest.config.ts`, `tests/**` | lint 0 · 25 tests pass |

### 3.3 Verification results
- Manual request checklist all as expected (health, 401, 400s, signed upload, tamper, post, avatar).
- Lint clean, Vitest 25/25 (8 magic bytes + 17 app routes), no DB connection needed in tests.

---

## 4. EX2 — Exercises 2.1 + 2.2 (MCP server + bounded QA agent)

### 4.1 Requirements extracted
- Custom MCP server on SDK v2 (`registerTool`, stdio, stdout = JSON-RPC only), read-only audit tools.
- Agent built with AI SDK `ToolLoopAgent`, bounded steps, human approval for any write.
- Playwright MCP limited to read-only browser tools; agent must snapshot the running EX0 app.

### 4.2 Tasks
| # | Task | Files | Check |
|---|---|---|---|
| T2.1 | Scaffold with pinned versions | `package.json`, `tsconfig.json`, `.env.example` | `npm ls` matches pins (F-12) |
| T2.2 | Broken fixtures (fake secrets, bad buttons) | `fixtures/.env`, `fixtures/src/BadCard.tsx`, `fixtures/tsconfig.json` | Fixtures gitignored where needed |
| T2.3 | Shared stderr logger + safe file walker | `src/shared/log.ts`, `src/shared/walk.ts` | `../EX1` → "outside the project root" |
| T2.4 | Tool `check_env_leaks` (masked output) | `src/server/tools/checkEnvLeaks.ts` | 6 findings, all masked |
| T2.5 | Tool `audit_wcag_buttons` (comments blanked) | `src/server/tools/auditWcagButtons.ts` | 3 violations (F-13) |
| T2.6 | Tool `read_source` (no `.env`) | `src/server/tools/readSource.ts` | Returns source; refuses `.env` (F-15) |
| T2.7 | Server entry (`serveStdio`, 3 tools) | `src/server/index.ts` | Inspector lists 3 tools |
| T2.8 | MCP clients (own server + Playwright, 2 tools only) | `src/agent/mcpClients.ts` | `browser_snapshot` works with EX0 running |
| T2.9 | `applyPatch` with guards + serialized queue | `src/agent/applyPatch.ts` | APPLIED / REJECTED printed (F-16, F-17) |
| T2.10 | Agent + runner (step cap, approval, "Why?") | `src/agent/qaAgent.ts`, `src/agent/run.ts` | 2 APPLIED, bad aria-label rejected (F-18); `git diff` matches |
| T2.11 | Quality gates (ESLint no-console, Vitest sandbox) | `eslint.config.js`, `vitest.config.ts`, `tests/**` | lint 0 · 21 tests pass |

### 4.3 Verification results
- Inspector: 3 tools, correct findings, traversal blocked.
- Agent run: `read_source` → `browser_snapshot` → 2 patches applied → 1 rejected with reason; fixture restored via `git checkout -- EX2/fixtures`.
- Lint clean, Vitest 21/21 (12 scanners + 9 applyPatch).

---

## 5. EX3 — Exercises 3.1 + 3.2 (governance, CI, career readiness)

### 5.1 Requirements extracted
- 3.1: an `AGENTS.md` contract that AI agents can follow, plus automated quality gates that block bad code.
- 3.2: map the skills used in this lab to 2026 web-dev career expectations.
- No new app code; every gate must run on all three earlier folders.

### 5.2 Tasks
| # | Task | Files | Check |
|---|---|---|---|
| T3.1 | Agent contract (stack, commands, forbidden patterns, PR rules) | `AGENTS.md` | Matches `PROJECT_RULES.md` §2 |
| T3.2 | EX0 gates: ESLint + Vitest + Playwright/axe | `EX0/eslint.config.js`, `EX0/vitest.config.ts`, `EX0/tests/**`, `EX0/playwright.config.ts` | 14 + 4 pass locally |
| T3.3 | Fix bugs caught by EX0 gates (test data, WCAG 2.5.3 names) | `EX0/tests/unit/schemas.test.ts`, `EX0/src/components/PostCard.tsx`, `EX0/src/index.css` | axe 0 violations (F-20, F-21) |
| T3.4 | EX1 gates: ESLint + Vitest + supertest | `EX1/eslint.config.js`, `EX1/vitest.config.ts`, `EX1/tests/**` | 25 pass |
| T3.5 | EX2 gates: ESLint + Vitest sandbox | `EX2/eslint.config.js`, `EX2/vitest.config.ts`, `EX2/tests/**` | 21 pass |
| T3.6 | GitHub Actions CI (matrix + e2e `needs`) | `.github/workflows/ci.yml`, `.gitignore` | Run green on GitHub |
| T3.7 | Align CI Node version with local (Node 24) | `.github/workflows/ci.yml` | Run #2: all 4 jobs green (F-22) |
| T3.8 | EX3 docs: gate map, test inventory, branch protection, career skills | `EX3/README.md`, `EX3/CAREER_SKILLS_2026.md` | Links and numbers match CI |
| T3.9 | Evidence folder + shared docs update | `evidence/**`, `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md` | No secrets / faces in images |

### 5.3 CI design
| Job | Runs on | Steps | Depends on |
|---|---|---|---|
| `quality-gate (EX0)` | ubuntu, Node 24 | `npm ci` → typecheck → lint → test | — |
| `quality-gate (EX1)` | ubuntu, Node 24 | `npm ci` → typecheck → lint → test | — |
| `quality-gate (EX2)` | ubuntu, Node 24 | `npm ci` → typecheck → lint → test | — |
| `e2e (EX0)` | ubuntu, Node 24 | `npm ci` → install Chromium → Playwright + axe; upload report on failure | all three above |

### 5.4 Verification results
- CI run #1: failed at `npm ci` in EX1 (lockfile from npm 11 read by npm 10 on Node 22), documented as F-22.
- CI run #2: all 4 jobs green.
- Local totals: EX0 14 unit + 4 E2E, EX1 25, EX2 21 → 64 tests.
- Bugs caught by gates before CI: wrong test data (F-20), WCAG 2.5.3 name mismatch caught by axe (F-21).

---

## 6. Lessons applied to the next homework
- Write gates (lint / tests / axe) together with the code, not after it: two real bugs were only found by gates.
- Keep CI and local toolchain on the same Node major.
- Never trust an agent's summary: review `git diff` and the tool's real output.
# PROJECT_RULES.md — Lab 6

Rules for anyone (human or AI agent) changing code in this repository.
The short agent-facing contract is `AGENTS.md`; this file holds the detailed human-readable rules.
This file is updated after each exercise (EX) or homework (HW) is completed.

## 1. Repository Layout
| Folder | Covers | Status |
|---|---|---|
| `EX0/` | Exercise 0.1 + 0.2 — React 19 frontend, Firebase v10 auth, FormData feed, Pusher delta sync | Done |
| `EX1/` | Exercise 1.1 + 1.2 — Express 5 + Mongoose 8 API, Cloudinary signed direct upload, hardened Multer | Done |
| `EX2/` | Exercise 2.1 + 2.2 — Custom MCP server (SDK v2) + bounded ToolLoopAgent with Playwright MCP | Done |
| `EX3/` | Exercise 3.1 + 3.2 — AGENTS.md, CI quality gates (docs), 2026 career skills | Done |
| `evidence/` | Screenshots per exercise, indexed in `evidence/README.md` | Done |
| `.github/workflows/` | GitHub Actions CI (`ci.yml`) | Done |

Each `EXn/` folder is a standalone project with its own `package.json`, `node_modules` and `.env`.
Shared docs live at the repo root: `AGENTS.md`, `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md`.

## 2. Global Rules (apply to every folder)

### 2.1 Language & Types
- TypeScript with `"strict": true` and `noUncheckedIndexedAccess`; no `any`, no non-null `!` assertions (enforced by ESLint).
- Zod v4 validates every boundary: env vars, form input, request bodies/queries, API responses, real-time payloads, MCP tool input/output.
- Callback parameters of overloaded third-party APIs are typed explicitly (e.g. Express handlers after middleware arrays, Cloudinary `upload_stream`).
- Code comments are written in English.

### 2.2 Secrets & Environment
- Real values live in `<folder>/.env`, which is gitignored; only `.env.example` (empty values) is committed.
- Client code reads only `VITE_*` variables via `import.meta.env`.
- Server/agent secrets (Cloudinary API secret, Firebase private key, Mongo password, Gemini API key) exist only in that folder's `.env`.
- Never commit service-account JSON files, API keys, or `*.herokuapp.com` URLs.
- Planted test secrets must be obviously fake and must not use real provider key formats (avoids GitHub push protection hits).
- Tests and CI use fake env values and mocks; no real secret is ever stored in GitHub.

### 2.3 Strictly Forbidden Patterns
- `ReactDOM.render` (removed in React 19)
- Firebase v8 namespaced API (`firebase.auth()`, `firebase.initializeApp`)
- Node-only `form-data` package in browser code, or manually setting a multipart `Content-Type`
- `gridfs-stream` / `multer-gridfs-storage` / storing binaries in MongoDB
- Mongoose callbacks and legacy connect flags (`useNewUrlParser`, `useUnifiedTopology`)
- MCP SDK v1 `server.tool()` / `@modelcontextprotocol/sdk` for new servers; `console.*` in stdio MCP server code
- Unbounded agent loops or mutating agent tools without `toolApproval`
- `console.log` inside UI code, `<center>` tags, unlabelled inputs, clickable `<div>` / `<span>`
- Toggle buttons whose accessible name changes with state, or names that do not contain the visible label (WCAG 2.5.3)

### 2.4 Git & Commits
- Run git commands from the repo root `Lab6/`, never from inside an exercise folder.
- Atomic commits, roughly 10 per exercise, one concern per commit.
- Message format: `type(EXn): short imperative summary` — types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `ci`.
- Stage explicit paths (no blind `git add .`); check `git status` for `.env` before committing.
- `git add` with one missing path stages nothing: verify every path exists (`Test-Path`) when a commit fails.
- Every bug fix ships with a test that fails before the fix.

### 2.5 Verification Before Every Commit (same steps CI runs)
1. `npm run typecheck` — 0 errors.
2. `npm run lint` — 0 errors.
3. `npm test` — Vitest suite passes.
4. `EX0`: `npm run test:e2e` — Playwright + axe pass.
5. Agent changes: review the real `git diff`, never only the agent's own summary.

### 2.6 Dependency Versions
- Pin to tags that exist (caret ranges on installed versions); never guess pre-release tags such as `beta`.
- After `npm install`, record exact versions with `npm ls <pkg>` before writing code against new APIs.
- Check provider model availability (e.g. Gemini model ids) before hardcoding defaults; keep the id in `.env`.
- CI uses the same Node major as the development machine (Node 24) so `npm ci` reads lockfiles identically.

### 2.7 Evidence
- Screenshots go to `evidence/<folder>/NN-short-kebab-name.png` and are listed in `evidence/README.md`.
- Never commit screenshots that show secrets, `.env` files, personal email addresses or faces.
- Runtime output folders (`test-results/`, `playwright-report/`, `.tmp-tests/`, `.playwright-mcp/`) are gitignored.

## 3. Per-Exercise Rules

### EX0 — Exercises 0.1 + 0.2
**Stack:** React 19, Vite 7, TypeScript strict, Zod v4, Firebase v10 (Email/Password), pusher-js v8.
**Tooling:** ESLint 9 (+ react-hooks rules), Vitest 3, Playwright + @axe-core/playwright.

**Commands** (inside `EX0/`):
```bash
npm install
copy .env.example .env     # Firebase values required, Pusher optional
npm run dev                # http://localhost:5173
npm run typecheck; npm run lint; npm test; npm run test:e2e
```

**Conventions:**
- Mount with `createRoot` from `react-dom/client` inside `<StrictMode>`.
- Auth listener (`onAuthStateChanged`) subscribes once with `[]` deps and returns its unsubscribe.
- Inputs are uncontrolled and read via `FormData` on submit; every input has `<label htmlFor={useId()}>`.
- Modals use native `<dialog>` + `showModal()`.
- Feed lists use `key={post._id}`; new posts are merged with `_id` deduplication, never a full refetch.
- Pusher effect cleanup: `channel.unbind_all()`, `pusher.unsubscribe()`, `pusher.disconnect()`.
- Toggle buttons expose state only via `aria-pressed`; accessible names are constant and start with the visible label.
- Transient feedback ("Link copied") is announced through `role="status"`, not by renaming the button.
- `fetch` always checks `res.ok` before reading the body.

**Manual flow to verify:** Sign up → Log out → Sign in → Post evidence → Like / Verify / Share → Console clean.

### EX1 — Exercises 1.1 + 1.2
**Stack:** Node ≥ 20, Express 5, Mongoose 8, Zod v4, firebase-admin 13 (modular), Cloudinary v2 SDK,
Multer 2.x (installed 2.5.0, spec requires ≥ 2.3.0), tsx. **Tooling:** ESLint 9, Vitest 3, supertest.

**Commands** (inside `EX1/`):
```bash
npm install
copy .env.example .env     # Mongo, Firebase Admin, Cloudinary values required
npm run typecheck; npm run lint; npm test
npm run dev                # http://localhost:8080
```

**Architecture:** see `EX1/ARCHITECTURE.md` (signed direct upload, 3-step flow, guardrails).

**Conventions:**
- Env is parsed by Zod at startup; the process exits listing only variable names on bad config.
- Route handlers are plain `async` functions with no try/catch; Express 5 forwards rejections to `errorHandler`.
- Error mapping: `ZodError` → 400, `MulterError` → 400, errors with `status < 500` → that status, anything else → 500 (generic message).
- Every mutating route uses `verifyFirebaseToken`; missing/invalid token → 401.
- Identity (`authorUid`, `username`) comes from the verified token, never from the request body (`z.strictObject`).
- Upload policy (`ALLOWED_MIME`, `MAX_UPLOAD_BYTES`) is defined once in `schemas/media.ts` and reused by Zod, Multer and magic-byte checks.
- Evidence images never pass through the server: `/media/sign` returns Cloudinary-signed fields (`folder`, random `public_id`, `allowed_formats`).
- Avatar proxy path: Multer memory storage, `fileSize` 5 MB, `files: 1`, `parts`/`fields` limits, MIME `fileFilter`, then magic-byte sniff.
- `mediaUrl` must start with `https://res.cloudinary.com/<cloud_name>/image/upload/`.
- Mongo: `timestamps: true`, index `{ createdAt: -1 }`, feed queries use `.lean()` and a Zod-bounded `limit` (≤ 50).
- CORS uses an explicit origin allowlist from `CORS_ORIGINS`; JSON body limit 100 kB.
- On Windows networks that refuse SRV lookups, `db.ts` sets public DNS resolvers before connecting.
- Tests call `createApp()` only (no `connectDB()`); Firebase Admin is mocked in `tests/setup.ts`; fake env in `vitest.config.ts`.

**Request checklist to verify:** health 200 · sign without token 401 · sign gif / 6 MB 400 · signed upload → `secure_url`
· tampered signed field → Cloudinary "Invalid Signature" · post with own URL 201 / foreign URL 400 · avatar real 201 / fake `.jpg` 400 / wrong MIME 400.

### EX2 — Exercises 2.1 + 2.2
**Stack:** Node ≥ 20, `@modelcontextprotocol/server` 2.5.0 (SDK v2) + `zod/v4`, `ai` 7.1.4 (`ToolLoopAgent`),
`@ai-sdk/mcp` 2.0.x, `@ai-sdk/google` 4.0.x (Gemini `gemini-3.5-flash-lite`), `@playwright/mcp` 0.0.87, tsx.
**Tooling:** ESLint 9 (with `no-console` on server/shared code), Vitest 3.

**Commands** (inside `EX2/`):
```bash
npm install
copy .env.example .env     # GOOGLE_GENERATIVE_AI_API_KEY required (free key, no card)
npm run typecheck; npm run lint; npm test
npm run inspect            # MCP Inspector against the stdio server (Ex 2.1)
npm run agent              # bounded QA agent (Ex 2.2); start EX0 first for browser_snapshot
```

**MCP server conventions (Ex 2.1):**
- Register tools only with `server.registerTool(name, { title, description, inputSchema, outputSchema, annotations }, handler)`.
- Serve with `serveStdio(factory)`; stdout carries JSON-RPC only — log through `shared/log.ts` (stderr).
- Findings are returned as `isError: true` + `structuredContent`; expected failures (bad path) return `isError: true`, never crash.
- Every file access goes through `shared/walk.ts`: path-traversal guard, skip-list, 500-file / 512 KB caps, no symlinks.
- Secrets are masked in tool output; `read_source` never returns `.env` files.
- Source scanners blank out comments before matching tags (avoid matching `<button>` inside comments).
- Tools: `check_env_leaks`, `audit_wcag_buttons`, `read_source` — all `readOnlyHint: true`.

**Agent conventions (Ex 2.2):**
- `ToolLoopAgent` with `stopWhen: isStepCount(15)` per round and at most 5 approval rounds.
- `toolApproval: { applyPatch: 'user-approval' }`; read-only tools run without approval.
- Only `browser_navigate` and `browser_snapshot` are exposed from Playwright MCP (no click / type).
- MCP servers are spawned with `process.execPath` + a JS entry file (no `npx` / `.cmd` shims on Windows).
- `applyPatch` guards: inside project root, inside `AUDIT_DIR`, source files only, `find` must match exactly once,
  CRLF-aware, and a serialized write queue (no lost updates from concurrent tool calls).
- The agent must `read_source` before patching and copy `find` verbatim; it may only claim "applied" when the tool says so.
- The runner prints the real patch outcome (`[applyPatch] APPLIED / REJECTED`); rejections can carry a reason sent back to the agent.
- Fixtures under `fixtures/` are intentionally broken and excluded from lint; restore them with `git checkout -- EX2/fixtures` after each demo.
- Tests run in a `.tmp-tests/` sandbox (`AUDIT_DIR`), never touching `fixtures/`.

**Checklist to verify:** Inspector lists 3 tools · `check_env_leaks` → 6 findings, masked · `audit_wcag_buttons` → 3 violations
· `dir=../EX1` → "outside the project root" · agent calls `browser_snapshot` with EX0 running · approved patches appear in `git diff`
· rejected patches do not.

### EX3 — Exercises 3.1 + 3.2
**Scope:** no app code; governance and verification over EX0–EX2. Details in `EX3/README.md`, career mapping in `EX3/CAREER_SKILLS_2026.md`.

**Conventions:**
- `AGENTS.md` at the repo root is the agent contract (stack, commands, forbidden patterns, PR rules); folder-level `AGENTS.md` overrides it.
- CI (`.github/workflows/ci.yml`): matrix job per folder runs `npm ci` → typecheck → lint → Vitest (`fail-fast: false`);
  the Playwright + axe job for EX0 runs only after all three pass (`needs`).
- CI token is read-only (`permissions: contents: read`); concurrent runs on the same ref are cancelled.
- A bug found by a gate is fixed in a separate `fix(...)` commit after the failing test exists.
- Branch protection on `main` should require all four checks (see `EX3/README.md` §6).

**Checklist to verify:** all four Actions jobs green · local totals EX0 14 + 4 E2E, EX1 25, EX2 21 · axe gate passes.
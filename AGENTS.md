# AGENTS.md — Lab 6 (UIT S3T)

Instructions for AI coding agents (Copilot, Codex, Gemini CLI, Cursor, Claude Code…) working in this repository.
Format: Linux Foundation AAIF AGENTS.md. Full human-readable rules live in `PROJECT_RULES.md`.

## Repository Map
| Folder | What it is | Run from |
|---|---|---|
| `EX0/` | React 19 + Vite frontend (Firebase v10 auth, evidence feed) | `cd EX0` |
| `EX1/` | Express 5 + Mongoose 8 media API (Cloudinary signed upload) | `cd EX1` |
| `EX2/` | MCP server v2 (`@modelcontextprotocol/server`) + bounded QA agent | `cd EX2` |
| `EX3/` | CI documentation and career-readiness notes | — |
| `HW1/api/` | HW1 Express 5 api: Cloudinary signing, idempotent posts, Pusher broadcast | `cd HW1/api` |
| `HW1/web/` | HW1 React 19 media feed: stories, upload with progress, optimistic UI | `cd HW1/web` |

Each folder (`EX0`–`EX2`, `HW1/api`, `HW1/web`) is an independent npm project. Never run npm commands at the repo root or in `HW1/` itself.
A folder-level `AGENTS.md`, if present, overrides this file for that folder.

## Approved Technology Stack
- Frontend: React 19 (`createRoot`), TypeScript strict, Zod v4, Firebase v10 modular SDK, Vite
- Backend: Express 5 (native async errors), Mongoose 8, firebase-admin 13, Cloudinary signed uploads, Multer ≥ 2.3.0, Pusher server SDK (HW1)
- Agents: MCP SDK v2 (`registerTool`, `serveStdio`), AI SDK `ToolLoopAgent`, Playwright MCP
- Testing: Vitest, Playwright, ESLint (typescript-eslint)

## Setup
```bash
cd <EX0|EX1|EX2|HW1/api|HW1/web>
npm ci
copy .env.example .env   # fill locally; never commit .env
```

## Mandatory Verification Pipeline (run in the folder you changed)
1. `npm run typecheck` — `tsc --noEmit`, 0 errors
2. `npm run lint` — 0 errors
3. `npm test` — Vitest suite passes
4. `EX0` and `HW1/web`: `npx playwright test` — E2E + accessibility checks pass

CI (`.github/workflows/ci.yml`) runs the same steps on every push and pull request; a red pipeline blocks merging.

## Strictly Forbidden Patterns
- DO NOT import `gridfs-stream` or `multer-gridfs-storage`, or store binaries in MongoDB
- DO NOT invoke legacy `ReactDOM.render`
- DO NOT use the Firebase v8 namespaced client SDK
- DO NOT import the Node `form-data` package in browser code or set a multipart `Content-Type` manually
- DO NOT use Mongoose callbacks or `useNewUrlParser` / `useUnifiedTopology`
- DO NOT use MCP v1 `server.tool()` or write to stdout in a stdio MCP server
- DO NOT add agent tools that write files without `toolApproval: 'user-approval'`, or agent loops without `stopWhen`
- DO NOT commit plaintext secrets, private keys, service-account JSON, `.env` files, or `*.herokuapp.com` URLs
- DO NOT put server secrets (e.g. `PUSHER_SECRET`, `CLOUDINARY_API_SECRET`) in any `VITE_*` variable; the web gets only public keys
- DO NOT render clickable `<div>` / `<span>`; use `<button type="button">` with an accessible name

## Code Style
- TypeScript strict, no `any`, no non-null `!`; validate external data with Zod
- Lists use stable keys (`key={item._id}`), never array indexes
- Comments in English; one concern per file
- Effects that subscribe must return a cleanup function; effects that open sockets defer creation so StrictMode never closes a CONNECTING socket
- Feed changes go through a pure reducer; server posts reconcile optimistic cards by `clientRequestId` (HW1)

## Pull Request / Commit Rules
- Atomic commits: `type(EXn)` / `type(HWn): imperative summary` (`feat`, `fix`, `test`, `docs`, `chore`, `refactor`)
- Every bug fix ships with a test that fails before the fix
- Run git commands from the repo root
- Log every AI mistake you hit in `AI_FAILURE_AUDIT.md` (prompt, faulty output, root cause, verified fix)
- Agents may propose changes but a human reviews the real `git diff` before merge
# PROJECT_RULES.md — Lab 6

Rules for anyone (human or AI agent) changing code in this repository.
Format follows the AGENTS.md idea from Lab 6 slide 27.
This file is updated after each exercise (EX) or homework (HW) is completed.

## 1. Repository Layout
| Folder | Covers | Status |
|---|---|---|
| `EX0/` | Exercise 0.1 + 0.2 — React 19 frontend, Firebase v10 auth, FormData feed, Pusher delta sync | Done |

Each folder is a standalone project with its own `package.json`, `node_modules` and `.env`.
Shared docs live at the repo root: `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md`.

## 2. Global Rules (apply to every folder)

### 2.1 Language & Types
- TypeScript with `"strict": true`; no `any`.
- Zod v4 validates every boundary: env vars, form input, API responses, real-time payloads.
- Code comments are written in English.

### 2.2 Secrets & Environment
- Real values live in `<folder>/.env`, which is gitignored; only `.env.example` (empty values) is committed.
- Client code reads only `VITE_*` variables via `import.meta.env`.
- Never hardcode API keys, storage secrets, or `*.herokuapp.com` URLs.

### 2.3 Strictly Forbidden Patterns
- `ReactDOM.render` (removed in React 19)
- Firebase v8 namespaced API (`firebase.auth()`, `firebase.initializeApp`)
- Node-only `form-data` package in browser code, or manually setting a multipart `Content-Type`
- `gridfs-stream` / `multer-gridfs-storage`
- `console.log` inside JSX, `<center>` tags, unlabelled inputs, clickable `<div>`

### 2.4 Git & Commits
- Run git commands from the repo root `Lab6/`, never from inside an exercise folder.
- Atomic commits, roughly 10 per exercise, one concern per commit.
- Message format: `type(EXn): short imperative summary` — types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`.
- Stage explicit paths (no blind `git add .`); check `git status` for `.env` before committing.

### 2.5 Verification Before Every Commit
1. `npm run typecheck` reports 0 errors.
2. Browser DevTools Console shows 0 errors / 0 warnings after a hard reload.
3. The manual flow of that exercise works end to end.

## 3. Per-Exercise Rules

### EX0 — Exercises 0.1 + 0.2
**Stack:** React 19, Vite 7, TypeScript strict, Zod v4, Firebase v10 (Email/Password), pusher-js v8.

**Commands** (inside `EX0/`):
```bash
npm install
copy .env.example .env     # Firebase values required, Pusher optional
npm run dev                # http://localhost:5173
npm run typecheck
```

**Conventions:**
- Mount with `createRoot` from `react-dom/client` inside `<StrictMode>`.
- Auth listener (`onAuthStateChanged`) subscribes once with `[]` deps and returns its unsubscribe.
- Inputs are uncontrolled and read via `FormData` on submit; every input has `<label htmlFor={useId()}>`.
- Modals use native `<dialog>` + `showModal()`.
- Feed lists use `key={post._id}`; new posts are merged with `_id` deduplication, never a full refetch.
- Pusher effect cleanup: `channel.unbind_all()`, `pusher.unsubscribe()`, `pusher.disconnect()`.
- Toggle buttons use `aria-pressed`; action buttons have `aria-label`.
- `fetch` always checks `res.ok` before reading the body.

**Manual flow to verify:** Sign up → Log out → Sign in → Post evidence → Like / Verify / Share → Console clean.
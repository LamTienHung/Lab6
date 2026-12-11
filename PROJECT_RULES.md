# PROJECT_RULES.md — Lab 6

Rules for anyone (human or AI agent) changing code in this repository.
Format follows the AGENTS.md idea from Lab 6 slide 27.
This file is updated after each exercise (EX) or homework (HW) is completed.

## 1. Repository Layout
| Folder | Covers | Status |
|---|---|---|
| `EX0/` | Exercise 0.1 + 0.2 — React 19 frontend, Firebase v10 auth, FormData feed, Pusher delta sync | Done |
| `EX1/` | Exercise 1.1 + 1.2 — Express 5 + Mongoose 8 API, Cloudinary signed direct upload, hardened Multer | Done |

Each folder is a standalone project with its own `package.json`, `node_modules` and `.env`.
Shared docs live at the repo root: `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_FAILURE_AUDIT.md`.

## 2. Global Rules (apply to every folder)

### 2.1 Language & Types
- TypeScript with `"strict": true` and `noUncheckedIndexedAccess`; no `any`, no non-null `!` assertions.
- Zod v4 validates every boundary: env vars, form input, request bodies/queries, API responses, real-time payloads.
- Callback parameters of overloaded third-party APIs are typed explicitly (e.g. Express handlers after middleware arrays, Cloudinary `upload_stream`).
- Code comments are written in English.

### 2.2 Secrets & Environment
- Real values live in `<folder>/.env`, which is gitignored; only `.env.example` (empty values) is committed.
- Client code reads only `VITE_*` variables via `import.meta.env`.
- Server secrets (Cloudinary API secret, Firebase private key, Mongo password) exist only in the server `.env`.
- Never commit service-account JSON files, API keys, or `*.herokuapp.com` URLs.

### 2.3 Strictly Forbidden Patterns
- `ReactDOM.render` (removed in React 19)
- Firebase v8 namespaced API (`firebase.auth()`, `firebase.initializeApp`)
- Node-only `form-data` package in browser code, or manually setting a multipart `Content-Type`
- `gridfs-stream` / `multer-gridfs-storage` / storing binaries in MongoDB
- Mongoose callbacks and legacy connect flags (`useNewUrlParser`, `useUnifiedTopology`)
- `console.log` inside JSX, `<center>` tags, unlabelled inputs, clickable `<div>`

### 2.4 Git & Commits
- Run git commands from the repo root `Lab6/`, never from inside an exercise folder.
- Atomic commits, roughly 10 per exercise, one concern per commit.
- Message format: `type(EXn): short imperative summary` — types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`.
- Stage explicit paths (no blind `git add .`); check `git status` for `.env` before committing.

### 2.5 Verification Before Every Commit
1. `npm run typecheck` reports 0 errors.
2. Frontend: DevTools Console shows 0 errors / 0 warnings after a hard reload.
3. Backend: the request checklist of that exercise returns the expected HTTP codes.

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

### EX1 — Exercises 1.1 + 1.2
**Stack:** Node ≥ 20, Express 5, Mongoose 8, Zod v4, firebase-admin 13 (modular), Cloudinary v2 SDK,
Multer 2.x (installed 2.5.0, spec requires ≥ 2.3.0), tsx.

**Commands** (inside `EX1/`):
```bash
npm install
copy .env.example .env     # Mongo, Firebase Admin, Cloudinary values required
npm run typecheck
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

**Request checklist to verify:** health 200 · sign without token 401 · sign gif / 6 MB 400 · signed upload → `secure_url`
· tampered signed field → Cloudinary "Invalid Signature" · post with own URL 201 / foreign URL 400 · avatar real 201 / fake `.jpg` 400 / wrong MIME 400.
# TASK_DECOMPOSITION.md — Lab 6

How each exercise is broken into tasks, files, commits and checks.
Updated after each exercise (EX) or homework (HW) is completed.

## Overview
| Folder | Source slides | Tasks | Commits | Status |
|---|---|---|---|---|
| `EX0/` | 7, 8, 23 | 11 | 12 (+1 repo cleanup) | Done |
| `EX1/` | 10, 11, 12, 24, 25, 30 | 12 | 12 | Done |
| `EX2/` | 13, 14, 17, 26, 27, 31 | 12 | 12 | Done |

---

## EX0 — Exercises 0.1 + 0.2

### Goal
Upgrade the legacy Lab 6 frontend to React 19 + TypeScript strict, fix the auth keystroke storm,
make forms accessible, and replace the broken feed code with native FormData and Pusher delta sync.

### Requirement → Task Mapping
| # | Requirement (slide) | Task | Files | Commit |
|---|---|---|---|---|
| T0 | Secret isolation (7) | Gitignore all `.env` files and `node_modules` | `.gitignore` | `chore: add root gitignore for env files and node_modules` |
| T1 | TS strict (7) | Scaffold Vite + React 19 + strict tsconfig | `EX0/package.json`, `tsconfig.json`, `vite.config.ts` | `chore(EX0): scaffold Vite + React 19 + TypeScript strict` |
| T2 | Purge `ReactDOM.render` (7) | Mount with `createRoot`, type `import.meta.env` | `index.html`, `src/main.tsx`, `src/vite-env.d.ts` | `feat(EX0): mount app with React 19 createRoot, typed env vars` |
| T3 | Firebase v10 modular + `VITE_*` env (7) | Init Firebase from env, validate env with Zod | `.env.example`, `src/lib/firebase.ts` | `feat(EX0): init Firebase v10 modular SDK with Zod env validation` |
| T4 | Zod credential schemas (7) | Sign-in / sign-up schemas | `src/schemas/auth.ts` | `feat(EX0): add Zod schemas for sign-in and sign-up payloads` |
| T5 | Kill keystroke auth storm (7) | `onAuthStateChanged` once with `[]` deps + cleanup | `src/hooks/useAuth.ts` | `fix(EX0): subscribe auth state once to stop keystroke auth storm` |
| T6 | Accessible `<dialog>`, `useId` labels, form `onSubmit` (7) | Native dialog auth form, uncontrolled inputs | `src/components/AuthDialog.tsx` | `feat(EX0): accessible native dialog auth form with useId labels` |
| T7 | Typed post contract (23) | `PostSchema`, `PostInputSchema`, seed posts | `src/types/post.ts`, `src/data/mockPosts.ts` | `feat(EX0): add Post Zod contract and seed posts` |
| T8 | Remove Node `form-data`, fix `postDat` (8) | Submit with native `FormData`, check `res.ok`, demo mode | `src/lib/api.ts` | `fix(EX0): submit posts with native FormData, drop form-data package` |
| T9 | Delta sync + teardown (8, 23) | `useSocialFeed` with `_id` dedup and Pusher cleanup | `src/hooks/useSocialFeed.ts` | `feat(EX0): Pusher delta feed sync with _id dedup and teardown` |
| T10 | Stable keys, semantic buttons, no JSX `console.log` (8) | Post card, feed, post form | `src/components/PostCard.tsx`, `Feed.tsx`, `PostForm.tsx` | `fix(EX0): semantic buttons, aria-pressed, stable post keys` |
| T11 | Compose UI (7, 8) | Wire auth, form and feed; styles with 44px targets + focus rings | `src/App.tsx`, `src/index.css` | `feat(EX0): compose auth, post form and feed in App` |

Repo cleanup commit (not part of EX0 scope): `chore: remove placeholder README`.

### Dependency Order
`index.css` → `firebase.ts` → `auth.ts` → `post.ts` → `mockPosts.ts` → `api.ts` → `useAuth.ts`
→ `useSocialFeed.ts` → `AuthDialog.tsx` → `PostCard.tsx` → `Feed.tsx` → `PostForm.tsx` → `App.tsx`.

### Verification Checklist
| Check | How | Result |
|---|---|---|
| Type safety | `npm run typecheck` | [ ] |
| Sign up (Email/Password) | Create account in dialog, user appears in Firebase Users tab | [x] |
| Sign in / Log out | Log out, sign in again with same credentials | [ ] |
| Zod form errors | Invalid email / short password shows red `role="alert"` message | [ ] |
| Keyboard dialog | Tab stays inside dialog, Esc closes it | [ ] |
| Post evidence | Caption + image appears at top of feed | [x] |
| Upload guard | File > 5MB or `.gif` is rejected before sending | [ ] |
| Accessible actions | Like / Verify toggle `aria-pressed`, Share shows "Copied!" | [ ] |
| Stable keys | No React `key` warning in Console | [ ] |
| Console clean | Hard reload → 0 errors / 0 warnings | [ ] |
| Real-time dedup (optional) | Send same Pusher `inserted` event twice → only one card | [ ] |

### Known Limitations
- No backend yet: posts use local `blob:` URLs and disappear on reload (replaced in EX1 / Sprint 2).
- Header may show email instead of username right after sign-up until the page is reloaded.

---

## EX1 — Exercises 1.1 + 1.2

### Goal
Replace legacy GridFS with a signed direct-upload architecture (Cloudinary), and build a hardened
Express 5 + Mongoose 8 media API: Firebase token guard, Zod contracts, Multer limits and magic-byte sniffing.

### Requirement → Task Mapping
| # | Requirement (slide) | Task | Files | Commit |
|---|---|---|---|---|
| T1 | Express 5 + TS strict backend (11) | Scaffold API project, env template | `EX1/package.json`, `package-lock.json`, `tsconfig.json`, `.env.example` | `chore(EX1): scaffold Express 5 + TypeScript strict API` |
| T2 | Why GridFS fails + 3-step flow (10) | Architecture doc with Mermaid sequence diagram | `ARCHITECTURE.md` | `docs(EX1): document signed direct-upload architecture replacing GridFS` |
| T3 | Secret isolation (12) | Zod env contract, typed `req.user` | `src/config/env.ts`, `src/types/express.d.ts` | `feat(EX1): Zod-validated server env and typed req.user` |
| T4 | Purge Mongoose 5 callbacks / flags (11) | Promise-based connect, graceful close | `src/lib/db.ts` | `feat(EX1): Mongoose 8 promise connection without legacy flags` |
| T5 | Firebase Bearer guard → 401 (12) | Admin SDK + middleware | `src/lib/firebaseAdmin.ts`, `src/middleware/auth.ts` | `feat(EX1): Firebase Admin bearer token guard returning 401` |
| T6 | MIME ∈ jpeg/png/webp, ≤ 5 MB; magic bytes (11, 12) | Upload policy schema + signature sniffer | `src/schemas/media.ts`, `src/lib/magicBytes.ts` | `feat(EX1): upload policy schema and magic-byte image sniffing` |
| T7 | Signed direct upload (10, 30) | Cloudinary signing + buffer upload | `src/lib/storage.ts` | `feat(EX1): Cloudinary signed upload and buffer upload helpers` |
| T8 | Post schema, timestamps, createdAt index (11) | Model + create-post contract | `src/models/Post.ts`, `src/schemas/post.ts` | `feat(EX1): Post model with createdAt index and create-post schema` |
| T9 | Multer ≥ 2.3.0, `fileSize` 5 MB (11) | Hardened avatar pipeline | `src/middleware/upload.ts` | `feat(EX1): harden Multer avatar upload with limits and fileFilter` |
| T10 | Express 5 native async errors (11) | Central error handler | `src/middleware/error.ts` | `feat(EX1): central Express 5 error handler for Zod and Multer` |
| T11 | `POST /api/v2/media/sign`, `/api/v2/posts` (12, 25) | Routes | `src/routes/media.ts`, `src/routes/posts.ts` | `feat(EX1): media sign/avatar and posts routes` |
| T12 | Compose server | CORS allowlist, JSON limit, graceful shutdown | `src/app.ts`, `src/server.ts` | `feat(EX1): compose app with CORS allowlist and graceful shutdown` |

### Dependency Order
`express.d.ts` → `env.ts` → `db.ts` → `firebaseAdmin.ts` → `schemas/media.ts` → `magicBytes.ts` → `storage.ts`
→ `schemas/post.ts` → `Post.ts` → `auth.ts` → `upload.ts` → `error.ts` → `routes/media.ts` → `routes/posts.ts` → `app.ts` → `server.ts`.

### Verification Checklist (PowerShell + curl against `http://localhost:8080/api/v2`)
| Check | Expected | Result |
|---|---|---|
| Type safety | `npm run typecheck` → 0 errors | [x] |
| Startup | `[db] MongoDB connected`, `[api] Listening on :8080` | [x] |
| Health | `GET /health` → 200 | [x] |
| Auth guard | `POST /media/sign` without token → 401 | [x] |
| Invalid MIME | `mimeType: image/gif` → 400 | [x] |
| Oversized | `size: 6291456` → 400 | [x] |
| Signed fields | `POST /media/sign` → 200 with `folder`, `public_id`, `allowed_formats`, `signature` | [x] |
| Direct upload | POST file + signed fields to Cloudinary → `secure_url` | [x] |
| Signature scoping | Change signed `folder` → Cloudinary "Invalid Signature" | [ ] |
| Create post | `POST /posts` with own `secure_url` → 201, stored with token `authorUid` | [x] |
| Foreign URL | `POST /posts` with external URL → 400 | [x] |
| Feed | `GET /posts` → 200, newest first | [x] |
| Avatar real image | `POST /media/avatar` → 201 + `avatarUrl` | [x] |
| Avatar fake `.jpg` | Text file declared `image/jpeg` → 400 (magic bytes) | [x] |
| Avatar wrong MIME | `text/plain` → 400 (fileFilter) | [x] |
| Multer version | `npm ls multer` → 2.5.0 (≥ 2.3.0) | [x] |

### Known Limitations
- Cloudinary signatures stay valid for a fixed 1 hour (slide 30 uses `ttl: 3600`); the ≤ 300 s rule of R2/S3 presigned URLs
  cannot be configured. Mitigated by a server-chosen folder and a one-time random `public_id` per signature.
- Pusher broadcast on new posts and the frontend `MediaUpload` component belong to Sprint 2 (EX0 ↔ EX1 integration).

---

## EX2 — Exercises 2.1 + 2.2

### Goal
Build a custom MCP server (SDK v2, spec 2026-07-28) exposing typed, read-only web-dev audit tools over stdio,
and a bounded `ToolLoopAgent` that combines it with Playwright MCP, proposes fixes, and writes files only after human approval.

### Requirement → Task Mapping
| # | Requirement (slide) | Task | Files | Commit |
|---|---|---|---|---|
| T1 | Planted defects for detection (17) | Broken fixture component (+ local fake `.env`, gitignored) | `fixtures/src/BadCard.tsx`, `fixtures/tsconfig.json` | `test(EX2): add intentionally broken fixture component for audits` |
| T2 | stdio discipline (13, 26) | stderr-only logger | `src/shared/log.ts` | `feat(EX2): stderr-only logger to keep stdio JSON-RPC clean` |
| T3 | Safe file access for agent tools | Path-traversal guard, skip-list, size/file caps | `src/shared/walk.ts` | `feat(EX2): sandboxed file walker with traversal guard and limits` |
| T4 | `check_env_leaks` tool, `isError`, `structuredContent` (13, 17) | Secret / `.env` / Heroku scanner with masking | `src/server/tools/checkEnvLeaks.ts` | `feat(EX2): check_env_leaks tool with masked findings` |
| T5 | `audit_wcag_buttons` tool (17) | Clickable non-button + unnamed button scanner (comment-aware) | `src/server/tools/auditWcagButtons.ts` | `feat(EX2): audit_wcag_buttons tool, ignoring tags inside comments` |
| T6 | v2 `registerTool` + `serveStdio` (13, 26) | Server factory registering tools | `src/server/index.ts` | `feat(EX2): MCP v2 server registering tools over stdio` |
| T7 | Project scaffold | Dependencies, scripts (`server`, `agent`, `inspect`), env template | `package.json`, `package-lock.json`, `tsconfig.json`, `.env.example` | `chore(EX2): scaffold MCP server v2 + agent project` |
| T8 | Agents must quote real code (fix for hallucinated patches) | `read_source` read-only tool | `src/server/tools/readSource.ts`, `src/server/index.ts` | `feat(EX2): read_source tool so agents quote real code instead of guessing` |
| T9 | Playwright MCP `browser_snapshot` (14) | Stdio clients for audit server + read-only Playwright tools | `src/agent/mcpClients.ts` | `feat(EX2): connect audit server and read-only Playwright MCP over stdio` |
| T10 | Mutating tool behind HITL gate (27, 31) | `applyPatch` with sandbox guards and serialized writes | `src/agent/applyPatch.ts` | `feat(EX2): approval-gated applyPatch with sandbox guards and write lock` |
| T11 | `ToolLoopAgent`, `stopWhen`, `toolApproval` (14, 27) | Bounded Gemini agent with explicit procedure | `src/agent/qaAgent.ts`, `.env.example` | `feat(EX2): bounded ToolLoopAgent with stopWhen and toolApproval` |
| T12 | Human approval flow (27) | CLI runner: y/N prompt, rejection reasons, real patch outcome | `src/agent/run.ts` | `feat(EX2): CLI runner with y/N approvals and rejection reasons` |

### Dependency Order
`log.ts` → `walk.ts` → `checkEnvLeaks.ts` → `auditWcagButtons.ts` → `readSource.ts` → `server/index.ts`
→ `mcpClients.ts` → `applyPatch.ts` → `qaAgent.ts` → `run.ts`.

### Verification Checklist
| Check | Expected | Result |
|---|---|---|
| Type safety | `npm run typecheck` → 0 errors | [x] |
| Inspector connect | `mcp-audit-server` over STDIO, Tools listed | [x] |
| Tool metadata | Title, READ-ONLY badge, described `dir` input | [x] |
| `check_env_leaks` | `isError: true`, 6 findings, secret values masked | [x] |
| `audit_wcag_buttons` | `isError: true`, 3 violations (div, span, unnamed button) | [x] |
| Path traversal | `dir=../EX1` → "outside the project root", server keeps running | [ ] |
| Agent tool set | 6 tools: 3 audit + `browser_navigate`, `browser_snapshot` + `applyPatch` | [x] |
| Step / round caps | `isStepCount(15)` per round, ≤ 5 rounds; agent stopped by round 3 | [x] |
| Live accessibility tree | `browser_snapshot` called with EX0 running | [x] |
| `read_source` before patch | Patches quote file text verbatim | [x] |
| HITL approve | Approved `<div>` / `<span>` patches → `[applyPatch] APPLIED`, visible in `git diff` | [x] |
| HITL reject | Mislabelled `aria-label="Verify…"` patch rejected → file unchanged | [x] |
| No lost updates | Two approved patches on one file both present in `git diff` | [x] |
| Secrets not auto-patched | `.env` / secret findings left for a human | [x] |

### Known Limitations
- `@playwright/mcp` uses the locally installed Chrome; machines without Chrome need `npx playwright install chromium`.
- Gemini free tier has rate limits; long agent runs may hit quota.
- The agent's semantic judgement is not reliable (it kept labelling the Like button "Verify"); the human approval gate is mandatory.
- Inspector 2.13 negotiated the older 2025-11-25 protocol era; the server supports both revisions.
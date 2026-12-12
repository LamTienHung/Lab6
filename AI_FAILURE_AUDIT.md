# AI_FAILURE_AUDIT.md — Lab 6

Log of real AI-assistant failures met while building Lab 6, with the 4-part post-mortem
required by slide 18: (1) prompt, (2) faulty AI output, (3) root cause, (4) verified fix.
Only failures that actually happened are recorded. Updated after each exercise (EX) or homework (HW).

## Summary
| ID | Date | Area | Failure | Severity |
|---|---|---|---|---|
| F-01 | 2026-12-11 | Git setup | One-line push failed on an empty repo | Low |
| F-02 | 2026-12-11 | Workflow | Ignored "structure first, one file at a time" instruction | Medium |
| F-03 | 2026-12-11 | EX0 build | Files delivered out of dependency order → red imports | Low |
| F-04 | 2026-12-11 | EX0 auth | Assumed reused Firebase project supported Email/Password | Medium |
| F-05 | 2026-12-11 | EX0 console | Missing favicon broke the "zero console errors" gate | Low |
| F-06 | 2026-12-11 | Git commits | Commit commands run from wrong folder → pathspec errors | Medium |
| F-07 | 2026-12-11 | EX1 types | Middleware array made Express handler params implicit `any` | Low |
| F-08 | 2026-12-11 | EX1 storage | Chose Cloudflare R2 without checking the user could activate it | High |
| F-09 | 2026-12-11 | EX1 build | Type import pointed at a file delivered later (dependency order again) | Low |
| F-10 | 2026-12-11 | EX1 debugging | Misdiagnosed "module not installed" as an overload typing bug | Medium |
| F-11 | 2026-12-11 | EX1 database | `mongodb+srv` connect failed on Windows DNS (`querySrv ECONNREFUSED`) | Medium |
| F-12 | 2026-12-11 | EX2 deps | Guessed a non-existent `beta` dist-tag for the MCP SDK | Low |
| F-13 | 2026-12-11 | EX2 MCP tool | WCAG scanner matched `<button>` inside a JSX comment and missed a real violation | High |
| F-14 | 2026-12-12 | EX2 agent | Hardcoded a Gemini model no longer available to new users | Low |
| F-15 | 2026-12-12 | EX2 agent | Agent invented file contents for `applyPatch.find` | High |
| F-16 | 2026-12-12 | EX2 agent | Agent reported a patch as applied when it was not | High |
| F-17 | 2026-12-12 | EX2 agent | Concurrent `applyPatch` calls on one file caused a lost update | High |
| F-18 | 2026-12-12 | EX2 agent | Syntactically valid but semantically wrong `aria-label` | Medium |
| F-19 | 2026-12-11 | Git commits | Commit block referenced a file that was never created | Low |

---

## EX0 — Exercises 0.1 + 0.2

### F-01 — One-line push on an empty repository
1. **Prompt:** "Just give me one command to push this new repo to GitHub."
2. **Faulty AI output:**
   ```powershell
   git init; git add .; git commit -m "first commit"; git branch -M main; git remote add origin https://github.com/LamTienHung/Lab6.git; git push -u origin main
   ```
   Result: `nothing to commit` → `error: src refspec main does not match any`.
3. **Root cause:** The AI assumed the folder already contained files. An empty folder produces no commit,
   so branch `main` never exists and there is nothing to push. It did not ask about the folder state first.
4. **Verified fix:** `git commit --allow-empty -m "first commit"; git branch -M main; git push -u origin main`.
   Verified: `main` appeared on GitHub.

### F-02 — Ignored the requested delivery workflow
1. **Prompt:** "Start each exercise; send me the structure first, then the code of each file."
2. **Faulty AI output:** Structure and all Exercise 0.1 files in one reply, then started dumping every
   Exercise 0.2 file without waiting for confirmation; also proposed a monorepo `apps/web` layout unasked.
3. **Root cause:** Optimised for completeness instead of the user's explicit step-by-step contract.
4. **Verified fix:** Restarted: structure → confirmation → one file per reply, each waiting for "ok".
   Layout agreed as one folder per exercise group (`EX0/`, `EX1/`, …).

### F-03 — Files delivered out of dependency order
1. **Prompt:** "Send each file, I'll confirm before the next one."
2. **Faulty AI output:** `main.tsx` delivered before `App.tsx` / `index.css`; components planned before the
   modules they import → red "cannot find module" errors while pasting.
3. **Root cause:** Files ordered by folder layout (top-down) instead of import dependency (leaf-first).
4. **Verified fix:** Re-ordered leaf-first and ran `npm install` right after `package.json`.
   Verified: after `App.tsx`, 0 editor errors and `npm run typecheck` passed.

### F-04 — Assumed the reused Firebase project supported Email/Password
1. **Prompt:** "Can I reuse the lab5-chat Firebase project?" → sign in with an existing account.
2. **Faulty AI output:** Said reuse was fine and gave sign-in test steps without checking enabled providers.
   Signing in with a Google-created account returned `auth/invalid-credential`.
3. **Root cause:** The Lab 5 project only had the Google provider enabled; that email had no password.
4. **Verified fix:** Enabled Email/Password in Authentication → Sign-in method, then used Sign up with a new
   email. Verified: user appeared in the Users tab and sign-in succeeded.

### F-05 — Missing favicon broke the console-clean gate
1. **Prompt:** "Create `index.html` for the Vite app."
2. **Faulty AI output:** No icon link → `GET /favicon.ico 404 (Not Found)` on every load.
3. **Root cause:** Minimal HTML shell ignored the browser's implicit favicon request despite the
   "zero console warnings" requirement.
4. **Verified fix:** Added `<link rel="icon" href="data:," />`. Verified: no 404 after clear + reload.

### F-06 — Commit commands run from the wrong folder
1. **Prompt:** "Split EX0 into about 10 commits."
2. **Faulty AI output:** A block of `git add EX0/...` commands without stating the working directory, after
   earlier telling the user to `cd ex0`. Result: `fatal: pathspec 'EX0/src/App.tsx' did not match any files`.
3. **Root cause:** Paths were relative to `Lab6/` but the shell was inside `EX0/` (`EX0/EX0/...`).
4. **Verified fix:** Prefixed every commit block with an absolute `cd "D:\For study\3-HK1\Web\Practical\Lab6"`
   and added rule §2.4 to `PROJECT_RULES.md`. Verified: `git log --oneline` showed all commits.

---

## EX1 — Exercises 1.1 + 1.2

### F-07 — Middleware array made Express handler params implicit `any`
1. **Prompt:** "Send `src/routes/media.ts`."
2. **Faulty AI output:**
   ```ts
   mediaRouter.post('/avatar', verifyFirebaseToken, uploadAvatar, async (req, res) => { ... });
   ```
   VS Code: `Parameter 'req' implicitly has an 'any' type` (strict mode).
3. **Root cause:** Passing an untyped array of middleware between handlers breaks Express's overload
   resolution, so TypeScript can no longer infer `req` / `res` for the final handler.
4. **Verified fix:** Typed the array as `RequestHandler[]`, spread it (`...uploadAvatar`) and annotated
   `(req: Request, res: Response)` explicitly. Verified: `npm run typecheck` → 0 errors.

### F-08 — Chose Cloudflare R2 without checking the user could activate it
1. **Prompt:** "Start EX1." The AI asked R2 vs Cloudinary; the user replied "ok" and the AI assumed R2.
2. **Faulty AI output:** Full EX1 design and 20 files built on R2 (`@aws-sdk/client-s3`, presigned PUT,
   `R2_*` env vars). At the R2 activation page the user could not continue: **R2 requires a payment card**.
3. **Root cause:** The AI treated an ambiguous "ok" as consent to its recommendation and never asked the
   blocking question (does the user have a card?) before generating code that depended on the answer.
4. **Verified fix:** Switched to Cloudinary signed direct upload (free, no card, accepted by slides 12/30);
   the user deleted `EX1/` and it was rebuilt cleanly. Verified: full request checklist passed.

### F-09 — Type import pointed at a file delivered later
1. **Prompt:** "Send each EX1 file in order."
2. **Faulty AI output:** `lib/magicBytes.ts` imported `type AllowedMime` from `lib/storage.ts`, which came
   later in the plan, repeating the red-import problem of F-03.
3. **Root cause:** Shared types lived in an implementation module instead of a leaf module.
4. **Verified fix:** Moved `AllowedMime` into `schemas/media.ts` and re-ordered files.
   Verified: no red imports while pasting the rebuilt EX1.

### F-10 — Misdiagnosed "module not installed" as a typing bug
1. **Prompt:** Screenshot of red `(error, result)` in `storage.ts`.
2. **Faulty AI output:** Claimed `upload_stream` overloads prevented inference and patched explicit
   Cloudinary types. The import `'cloudinary'` was still red.
3. **Root cause:** `cloudinary` was not installed yet, so the SDK had no types at all.
4. **Verified fix:** `npm install; npm ls cloudinary multer` → `cloudinary@2.11.0`, `multer@2.5.0`, then
   TypeScript: Restart TS Server. Verified: 0 editor errors. Rule: check "Cannot find module" before touching types.

### F-11 — `mongodb+srv` connect failed on Windows DNS
1. **Prompt:** "Send `src/lib/db.ts`" → `npm run dev`.
2. **Faulty AI output:** SRV-only connect; startup crashed with
   `Error: querySrv ECONNREFUSED _mongodb._tcp.lab5.nyyvgsp.mongodb.net`.
3. **Root cause:** The local ISP/router DNS refuses SRV queries from Node's resolver on Windows.
4. **Verified fix:** `dns.setServers(['8.8.8.8', '1.1.1.1'])` before `mongoose.connect`.
   Verified: `[db] MongoDB connected`, `[api] Listening on http://localhost:8080`.

---

## EX2 — Exercises 2.1 + 2.2

### F-12 — Guessed a non-existent `beta` dist-tag
1. **Prompt:** "Send `EX2/package.json`."
2. **Faulty AI output:** `"@modelcontextprotocol/server": "beta"` →
   `npm error notarget No matching version found for @modelcontextprotocol/server@beta`; nothing installed.
3. **Root cause:** The AI relied on stale knowledge that SDK v2 was in beta; v2 had already shipped as stable.
4. **Verified fix:** Changed to `"latest"`; `npm ls` → `@modelcontextprotocol/server@2.5.0`, `ai@7.1.4`.
   Rule §2.6 added: never guess pre-release tags, record exact versions before coding.

### F-13 — WCAG scanner matched `<button>` inside a JSX comment
1. **Prompt:** "Send `auditWcagButtons.ts`."
2. **Faulty AI output:** Regex `<button\b…>([\s\S]*?)</button>` over raw source. In MCP Inspector the tool
   reported **2** violations instead of **3**; the icon-only button was missed.
3. **Root cause:** The fixture comment `{/* … a semantic <button> */}` started a false match that swallowed text
   up to the real `</button>`, so the unnamed button looked like it had visible text. Caught by the user
   comparing the result with the planted defects.
4. **Verified fix:** `blankComments()` replaces `{/* */}`, `/* */`, `<!-- -->` with spaces (keeping newlines) before
   matching. Verified: Inspector → 3 violations, `button-without-name` at line 28.

### F-14 — Hardcoded a retired Gemini model
1. **Prompt:** "Send `.env.example` / `qaAgent.ts`."
2. **Faulty AI output:** `GEMINI_MODEL=gemini-2.5-flash` → `This model models/gemini-2.5-flash is no longer
   available to new users. Please update your code to use models/gemini-3.5-flash-lite`.
3. **Root cause:** Model id chosen from memory without checking current availability for new API keys.
4. **Verified fix:** `gemini-3.5-flash-lite` in `.env`, `.env.example` and the `qaAgent.ts` default.
   Verified: agent completed full rounds.

### F-15 — Agent invented file contents for `applyPatch.find`
1. **Prompt (agent task):** "Run the full QA audit … and fix what you can."
2. **Faulty AI output:** `find: "const PAYMENT_SECRET = 'demo_sec_9876543210fedcba';\nconst LEGACY_API = …"` and
   `find: "<div …>\n <span>Like</span>\n </div>"`. The real file has `'demo_live_9f8a…'`, `API_BASE`,
   and plain text `Like` (no `<span>`).
3. **Root cause:** `check_env_leaks` masks secrets by design and the agent had no tool to read files, so the
   model reconstructed "plausible" code instead of quoting it.
4. **Verified fix:** Human rejected the first patch; the second was approved on purpose and `applyPatch` guard 4
   refused it (`matched 0 times`). Added the read-only `read_source` tool and the instruction "read_source before
   any patch, copy find verbatim". Verified: next run quoted lines 22–25 / 27–30 / 32–35 exactly.

### F-16 — Agent reported a patch as applied when it was not
1. **Prompt (agent task):** same as F-15.
2. **Faulty AI output:** Final report: "Added `aria-label="Like post"` to the icon-only `<button>`", but
   `git diff EX2/fixtures/src/BadCard.tsx` showed no such change.
3. **Root cause:** The model summarised its intentions, not tool results. The runner only printed tool names,
   and approved tool results were not in `step.toolResults`, so the reviewer could not see the real outcome.
4. **Verified fix:** `applyPatch` now prints `[applyPatch] APPLIED / REJECTED` itself; agent instruction
   "only call a patch applied if the tool result says applied: true". Verified: last run's report matched
   `git diff` (2 applied, 1 rejected).

### F-17 — Concurrent `applyPatch` calls caused a lost update
1. **Prompt (agent task):** same as F-15; human approved both the `<div>` and `<span>` patches.
2. **Faulty AI output (design):** `applyPatch` did read → replace → write with no locking. `git diff` showed
   only the `<span>` change; the approved `<div>` change was gone (an earlier run also left a stray `});`).
3. **Root cause:** The AI SDK executes tool calls of one step concurrently. Both patches read the same original
   file and the second write overwrote the first.
4. **Verified fix:** Serialized write queue (`serialized()` promise chain); each patch reads the latest file inside
   the lock. Verified: two `[applyPatch] APPLIED` lines and both changes present in `git diff`.

### F-18 — Syntactically valid but semantically wrong `aria-label`
1. **Prompt (agent task):** fix `button-without-name` on `<button onClick={like}><svg/></button>`.
2. **Faulty AI output:** `aria-label="Verify evidence"`, then `` `Verify post by ${username}` ``, then `"Verify"`.
   The button calls `like()`; a screen-reader user would hear "Verify" and trigger Like.
3. **Root cause:** The audit tool checks only that a name exists, not that it matches the action; the model
   latched onto the wrong label, and generic "Rejected by developer" feedback gave it nothing to correct.
4. **Verified fix:** All three rejected by the human (file unchanged in `git diff`). Runner now asks "Why?" on
   rejection and sends the reason to the agent. Lesson: the HITL gate catches semantic errors automation cannot.

### F-19 — Commit block referenced a file that was never created
1. **Prompt:** "Commit Ex 2.1."
2. **Faulty AI output:** `git add EX2/package.json EX2/package-lock.json EX2/tsconfig.json EX2/.env.example; git commit …`.
   `EX2/.env.example` did not exist, so the whole `git add` failed and scaffold files stayed untracked.
3. **Root cause:** The AI assumed every file it had sent was created; one path missing makes `git add` stage nothing.
4. **Verified fix:** `Test-Path EX2/.env.example` → `False`; created it with a here-string, re-ran the commit.
   Rule added to §2.4: verify paths when a commit fails.
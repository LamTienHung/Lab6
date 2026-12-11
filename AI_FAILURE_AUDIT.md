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
| F-11 | 2026-12-11 | EX1 database | Mongo `mongodb+srv` connect failed on Windows DNS (`querySrv ECONNREFUSED`) | Medium |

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
4. **Verified fix:** Switched to Cloudinary signed direct upload (free, no card, accepted by slides 12/30),
   rewrote `.env.example`, `package.json`, `ARCHITECTURE.md`, `env.ts`, `storage.ts`, `post.ts`, `media.ts`.
   After a mixed state the user deleted `EX1/` and it was rebuilt cleanly. Verified: full request checklist
   passed (signed upload returned `secure_url`, posts saved with Cloudinary URLs).

### F-09 — Type import pointed at a file delivered later
1. **Prompt:** "Send each EX1 file in order."
2. **Faulty AI output:** `lib/magicBytes.ts` (file 10) imported `type AllowedMime` from `lib/storage.ts`
   (file 9 in the first plan, later moved after it), repeating the red-import problem of F-03.
3. **Root cause:** Shared types lived in an implementation module instead of a leaf module.
4. **Verified fix:** Moved `AllowedMime` into `schemas/media.ts` (derived from `ALLOWED_MIME`) and re-ordered
   files so every import already exists. Verified: no red imports while pasting the rebuilt EX1.

### F-10 — Misdiagnosed "module not installed" as a typing bug
1. **Prompt:** Screenshot of red `(error, result)` in `storage.ts`.
2. **Faulty AI output:** Claimed `upload_stream` overloads prevented inference and patched explicit
   `UploadApiErrorResponse` / `UploadApiResponse` types. The import `'cloudinary'` was still red.
3. **Root cause:** The real cause was that `cloudinary` was not installed (`npm install` had not run after
   the new `package.json`), so the SDK had no types at all. The AI fixed a symptom before checking the module.
4. **Verified fix:** `npm install; npm ls cloudinary multer` → `cloudinary@2.11.0`, `multer@2.5.0`, then
   TypeScript: Restart TS Server. Verified: 0 editor errors, `npm run typecheck` passed.
   Rule learned: check "Cannot find module" before touching types.

### F-11 — `mongodb+srv` connect failed on Windows DNS
1. **Prompt:** "Send `src/lib/db.ts`" → `npm run dev`.
2. **Faulty AI output:** `db.ts` connected with the SRV string only. Startup crashed with
   `Error: querySrv ECONNREFUSED _mongodb._tcp.lab5.nyyvgsp.mongodb.net`.
3. **Root cause:** The local ISP/router DNS refuses SRV queries from Node's resolver on Windows; the AI did not
   account for this common environment issue when reusing the Lab 5 Atlas URI.
4. **Verified fix:** Added `dns.setServers(['8.8.8.8', '1.1.1.1'])` before `mongoose.connect`.
   Verified: `[db] MongoDB connected`, `[api] Listening on http://localhost:8080`.
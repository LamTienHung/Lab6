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
| F-05 | 2026-12-11 | EX0 a11y/console | Missing favicon broke the "zero console errors" gate | Low |
| F-06 | 2026-12-11 | Git commits | Commit commands run from wrong folder → pathspec errors | Medium |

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
4. **Verified fix:** Create an empty initial commit, then push:
   ```powershell
   git commit --allow-empty -m "first commit"; git branch -M main; git push -u origin main
   ```
   Verified: `main` appeared on GitHub.

### F-02 — Ignored the requested delivery workflow
1. **Prompt:** "Start each exercise; send me the structure first, then the code of each file."
2. **Faulty AI output:** The AI sent the structure and all files of Exercise 0.1 in one reply, then started
   dumping every Exercise 0.2 file without waiting for confirmation.
3. **Root cause:** The AI optimised for completeness instead of following the user's explicit step-by-step
   contract, and also restructured folders (monorepo `apps/web`) before agreeing on layout with the user.
4. **Verified fix:** Restarted from scratch: structure → user confirmation → one file per reply, each waiting
   for "ok". Folder layout agreed as one folder per exercise group (`EX0/`, `EX1/`, …).

### F-03 — Files delivered out of dependency order
1. **Prompt:** "Send each file, I'll confirm before the next one."
2. **Faulty AI output:** `main.tsx` was delivered before `App.tsx` and `index.css`, and component files were
   planned before the modules they import, so VS Code showed red "cannot find module" errors while pasting.
3. **Root cause:** Files were ordered by folder layout (top-down) instead of by import dependency (leaf-first).
4. **Verified fix:** Re-ordered the remaining files leaf-first (`index.css` → `firebase.ts` → schemas/types →
   hooks → components → `App.tsx`) and told the user to run `npm install` right after `package.json`.
   Verified: after `App.tsx` the project had 0 editor errors and `npm run typecheck` passed.

### F-04 — Assumed the reused Firebase project supported Email/Password
1. **Prompt:** "Can I reuse the lab5-chat Firebase project?" → "Sign in" with an existing account.
2. **Faulty AI output:** The AI said reuse was fine and told the user to sign in, without checking which
   providers were enabled. Signing in with `lamtienhung2k6lk@gmail.com` returned `auth/invalid-credential`.
3. **Root cause:** The Lab 5 project only had the **Google** provider enabled, and that email was a Google
   account with no password. The AI did not verify the provider list before giving test steps.
4. **Verified fix:** Enabled **Email/Password** in Authentication → Sign-in method, then used **Sign up**
   with a new email. Verified: new user appeared in the Firebase Users tab and sign-in succeeded.

### F-05 — Missing favicon broke the console-clean gate
1. **Prompt:** "Create `index.html` for the Vite app."
2. **Faulty AI output:** `index.html` had no icon link, so the browser requested `/favicon.ico` and logged
   `Failed to load resource: 404 (Not Found)` on every load.
3. **Root cause:** The AI wrote a minimal HTML shell and did not consider the browser's implicit favicon
   request, even though the lab requires "zero console warnings".
4. **Verified fix:** Added `<link rel="icon" href="data:," />` to `<head>`.
   Verified: after Clear console + reload, no 404 entry appeared.

### F-06 — Commit commands run from the wrong folder
1. **Prompt:** "Split EX0 into about 10 commits."
2. **Faulty AI output:** A block of `git add EX0/...` commands. Earlier the AI had told the user to
   `cd ex0` to run the app and never told them to return to the repo root. Result:
   `fatal: pathspec 'EX0/src/App.tsx' did not match any files`, and `README.md` showed as deleted.
3. **Root cause:** Paths were written relative to `Lab6/`, but the terminal was still inside `EX0/`,
   so git resolved them as `EX0/EX0/...`. The AI did not state the required working directory.
4. **Verified fix:** Prefixed the block with an absolute
   `cd "D:\For study\3-HK1\Web\Practical\Lab6"`, removed the placeholder README with
   `git rm README.md`, re-ran all commits. Added a rule to `PROJECT_RULES.md` §2.4:
   "Run git commands from the repo root". Verified: `git log --oneline` shows all 13 commits.
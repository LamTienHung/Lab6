# EX3 — Exercise 3.1: AGENTS.md Governance & CI Verification Gates

Exercise 3.1 is not a separate app: it is the verification layer over the whole repository.
Exercise 3.2 (career skills) lives in [`CAREER_SKILLS_2026.md`](./CAREER_SKILLS_2026.md).
Screenshots for every gate are in [`../evidence/EX3`](../evidence/EX3).

## 1. Deliverables
| Deliverable | Location |
|---|---|
| Repository agent contract (AAIF AGENTS.md) | [`/AGENTS.md`](../AGENTS.md) |
| Detailed human rules | [`/PROJECT_RULES.md`](../PROJECT_RULES.md) |
| CI pipeline | [`/.github/workflows/ci.yml`](../.github/workflows/ci.yml) |
| Lint configs | `EX0/eslint.config.js`, `EX1/eslint.config.js`, `EX2/eslint.config.js` |
| Unit / integration tests | `EX0/tests/unit`, `EX1/tests`, `EX2/tests` |
| E2E + accessibility tests | `EX0/tests/e2e/feed.spec.ts` |
| Branch protection on `main` | GitHub Settings → Branches (see §6) |

## 2. Quality Gates (slide 15 / slide 32)
| # | Gate | Command | Runs in | What it blocks |
|---|---|---|---|---|
| 1 | Static types | `npm run typecheck` (`tsc --noEmit`, strict) | EX0, EX1, EX2 | Type errors, typos such as the legacy `postDat` |
| 2 | Lint | `npm run lint` (ESLint 9 + typescript-eslint) | EX0, EX1, EX2 | `any`, `!`, bad hook deps, `console.log` in UI / MCP server |
| 3 | Unit & integration | `npm test` (Vitest) | EX0, EX1, EX2 | Broken Zod contracts, auth / upload guards, MCP tool logic, patch safety |
| 4 | E2E + WCAG | `npx playwright test` (+ axe-core) | EX0 | Broken user flows, keyboard traps, WCAG 2.2 A/AA violations |

Pipeline shape: gates 1–3 run in parallel per folder (`fail-fast: false`); gate 4 runs only when all three are green.
CI uses Node 24 to match the development machine, so `npm ci` reads the lockfiles identically.
No secrets are required in CI: env values are fakes, Firebase Admin is mocked, no Gemini / Cloudinary calls.

## 3. Test Inventory
| Folder | Suite | Tests | Highlights |
|---|---|---|---|
| EX0 | `tests/unit/schemas.test.ts` | 14 | Sign-in/up schemas, post payload contract, 5 MB / MIME upload guard |
| EX0 | `tests/e2e/feed.spec.ts` | 4 | Feed render, native `<dialog>` + Esc, `aria-pressed` toggle, axe WCAG 2.2 gate |
| EX1 | `tests/magicBytes.test.ts` | 8 | JPEG/PNG/WebP signatures vs text, EXE (`MZ`), WAV, truncated buffers |
| EX1 | `tests/app.test.ts` | 17 | 401 / 400 / 404 paths, CORS allowlist, identity from token, secret never in response |
| EX2 | `tests/scanners.test.ts` | 12 | Leak masking, path traversal, `read_source` never returns `.env`, **F-13 regression** |
| EX2 | `tests/applyPatch.test.ts` | 9 | **F-15 hallucinated find**, **F-17 lost update**, CRLF, `$&`, sandbox guards |
| | **Total** | **64** | |

## 4. Bugs Caught by the Gates (not by reading code)
| Gate | Bug | Fix |
|---|---|---|
| axe-core E2E | WCAG 2.5.3 Label in Name: "Share" button named "Copy evidence link"; toggles renamed on press | `fix(EX0): constant accessible names for toggle and share buttons (WCAG 2.5.3)` |
| Vitest (EX0) | Test data used a 2-char username after trim (test bug, schema correct) | test fixture corrected |
| Vitest (EX1) | `PORT: '0'` violated the env contract `positive()` | test config corrected |
| CI run #1 | `npm ci` lockfile mismatch: Node 22 (npm 10) vs dev machine Node 24 | `fix(ci): use Node 24 to match the lockfile's npm version` |
| Inspector (manual) | A comment containing `<button>` hid an unnamed button (F-13) | now locked by a regression test |

## 5. Run Everything Locally
```powershell
cd EX0; npm ci; npm run typecheck; npm run lint; npm test; npx playwright install chromium; npm run test:e2e; cd ..
cd EX1; npm ci; npm run typecheck; npm run lint; npm test; cd ..
cd EX2; npm ci; npm run typecheck; npm run lint; npm test; cd ..
```

## 6. Making the Gates Blocking (branch protection)
A green/red check only blocks changes when GitHub requires it. Configured on this repo as a classic rule:

1. GitHub repo → **Settings → Branches → Add classic branch protection rule**, pattern `main`.
2. **Require status checks to pass before merging** — enabled.
   - **Require branches to be up to date before merging** — enabled.
   - Required checks (job `name:` values from `ci.yml`):
     `EX0 · typecheck → lint → test`, `EX1 · typecheck → lint → test`,
     `EX2 · typecheck → lint → test`, `EX0 · Playwright E2E + axe WCAG`.
3. Force pushes and branch deletion stay blocked (defaults).
4. **Require a pull request** and **Do not allow bypassing** are left off: this is a single-developer repo,
   so the owner (admin) can still push to `main`; GitHub reports it as a bypassed rule and CI still runs on that push.

For a team repo, also enable **Require a pull request before merging** (1 approval) and **Do not allow bypassing**,
so a red pipeline makes every PR unmergeable, admins included.

## 7. Evidence
| Evidence | File |
|---|---|
| CI run #1 red (lockfile mismatch) | `evidence/EX3/05-actions-run1-ex1-failed.png`, `06-actions-npm-ci-lockfile-mismatch.png` |
| CI run #2 all 4 jobs green | `evidence/EX3/08-actions-run2-all-green.png` |
| Local test results | `evidence/EX3/09-…`, `10-…`, `11-…` |
| Bugs caught by gates | `evidence/EX3/02-…`, `03-…`, `04-…` |
| Branch protection with 4 required checks | `evidence/EX3/12-branch-protection.png` |
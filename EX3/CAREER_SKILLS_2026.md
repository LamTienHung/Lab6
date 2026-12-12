# EX3 — Exercise 3.2: Job-Winning Web Developer Skills in 2026

How the work in this repository maps to the hiring signals in Lab 6 slide 16, and how to defend it in the
AI-assisted interview simulation (slides 18 and 28). Market figures are quoted from the lab slides.

## 1. What AI Has Commoditized (slide 16)
| No longer differentiating | Signal from the slides | What this repo does instead |
|---|---|---|
| Untyped CRUD boilerplate | Generated in seconds by AI tools | Typed contracts: Zod at every boundary, TS strict, `z.strictObject` against identity spoofing |
| "Vibe coding" — accepting plausible AI output | 69.3% of developers meet plausible-but-wrong AI code (Stack Overflow 2026) | 22 real AI failures logged with root cause and verified fix (`AI_FAILURE_AUDIT.md`) |
| Raw output volume at entry level | 19% contraction in entry-level hiring for AI-exposed roles (Stanford, Aug 2026) | Verification evidence: 64 automated tests, 4 CI gates, 45 evidence screenshots |

## 2. The Six Differentiators → Evidence in This Repo
| # | Differentiator (slide 16) | Concrete evidence | Where |
|---|---|---|---|
| 1 | **Strict typing & runtime schemas** | TS `strict` + `noUncheckedIndexedAccess`; Zod v4 for env, forms, request bodies, Pusher payloads and MCP tool I/O; the API refuses to start on a bad env | `EX0/src/types/post.ts`, `EX1/src/config/env.ts`, `EX2/src/server/tools/` |
| 2 | **Modern component architecture** | React 19 `createRoot`, native `<dialog>`, `useId` labels, uncontrolled forms, delta-sync feed with `_id` dedup and Pusher teardown | `EX0/src` |
| 3 | **Robust backend & security** | Express 5 async errors, Firebase ID-token guard (401), signed direct uploads (no binaries in server RAM), Multer limits + magic bytes, CORS allowlist, secrets server-side only | `EX1/src`, `EX1/ARCHITECTURE.md` |
| 4 | **Automated CI/CD** | GitHub Actions: `tsc --noEmit` → ESLint → Vitest (3 projects) → Playwright + axe; run #1 caught a real lockfile mismatch | `.github/workflows/ci.yml`, `EX3/README.md` |
| 5 | **AI verification discipline** | Every agent write is human-approved; the real `git diff` is reviewed, not the agent's summary; AI bugs became regression tests (F-13, F-15, F-17) | `AI_FAILURE_AUDIT.md`, `EX2/tests/` |
| 6 | **MCP tooling & accessibility** | Custom MCP server (SDK v2) with typed, read-only tools; bounded `ToolLoopAgent`; WCAG 2.2 gate with axe-core that caught a real 2.5.3 violation | `EX2/`, `EX0/tests/e2e/feed.spec.ts` |

### Honest gaps (planned in the homeworks)
| Gap | Why it matters | Plan |
|---|---|---|
| No Sentry / OpenTelemetry yet | Production error tracing and Core Web Vitals (slide 16 #4) | Homework 3 (`@sentry/react`, `browserTracingIntegration`) |
| No PostgreSQL / OAuth 2.1 | 57.9% PostgreSQL adoption (slide 16 #3) | Bonus A2 (Prisma RBAC + audit log) |
| No Next.js server components | Server/client boundaries (slide 16 #2) | Out of scope for this Vite-based lab |
| Lighthouse ≥ 95 not measured | Rubric accessibility score | Run Lighthouse on EX0 before submission |

## 3. AI Verification Discipline — What the Log Shows
- **22 logged failures** across setup, frontend, backend, MCP and agent work.
- **By type:** stale package / model knowledge (F-12, F-14), environment assumptions (F-04, F-08, F-11, F-22),
  code that looked right but was wrong (F-07, F-13, F-20, F-21), agent behaviour (F-15 to F-18), workflow / git (F-01, F-02, F-06, F-19).
- **Caught by automation, not by reading:** axe-core (F-21), Vitest (F-20), CI (F-22), Inspector comparison (F-13).
- **Caught only by a human:** semantically wrong `aria-label` (F-18), agent claiming an unapplied patch (F-16).
- **Lesson:** automation catches *what* is broken; a human still has to judge whether a fix *means* the right thing.

## 4. Live Defense Preparation (slide 18)

### Phase 1 — 60 s closed-book architectural scoping
> "Media never touches our server. The browser asks `POST /api/v2/media/sign` with only MIME type and size.
> The API checks the Firebase ID token (401 otherwise) and validates with Zod (400 for GIF or > 5 MB).
> It signs Cloudinary parameters it chooses itself: folder `lab6/evidence/<uid>`, a random one-time `public_id`
> and `allowed_formats`. The browser uploads directly to Cloudinary; changing any signed field gives
> `Invalid Signature`. Then it posts only the CDN URL and caption; the server takes `authorUid` from the token
> and only accepts URLs from our Cloudinary account. GridFS was removed because `gridfs-stream` is dead on driver v6,
> stores binaries as 255 KB chunks in MongoDB, floods the connection pool and cannot be edge-cached.
> Short-lived signatures prevent arbitrary server writes because the server never accepts or stores raw bytes
> on that path, and each signature is bound to one destination."

Caveat to state up front: Cloudinary signatures live 1 hour (fixed by the provider); R2/S3 presigned PUTs could be ≤ 300 s.

### Phase 2 — 60 s bounded AI debugging (method)
1. Reproduce first: run the failing test or request and read the exact error.
2. Prompt the AI with the error, the file and the constraint ("do not change the public API").
3. Critique the answer: does it treat the symptom or the cause? (F-10: "module not installed" was misread as a typing bug.)
4. Verify manually: `npm test`, `git diff`, and the specific request that failed.

### Phase 3 — 60 s ownership of commits
- Commit history is atomic: `feat` / `fix` / `test` / `docs` per concern, about 10 per exercise.
- Every bug fix in EX3 has a test that failed first (axe → `fix(EX0): constant accessible names…`).
- Be ready to justify: `z.strictObject` (no identity spoofing), `serialized()` write queue (lost updates),
  `blankComments()` (false negatives), `dns.setServers` (Windows SRV lookups), Node 24 in CI (lockfile parity).

## 5. Challenge Bank (slide 28) — Where the Answers Live
| Challenge | Expected remediation | Implemented in |
|---|---|---|
| A — Upload vulnerability (GHSA-qvfw-j98x-7q72) | Multer ≥ 2.3.0, synchronous `fileFilter`, magic-byte check, size limit before buffering | `EX1/src/middleware/upload.ts` (Multer 2.5.0), `EX1/tests/magicBytes.test.ts` |
| B — Optimistic vs Pusher race | Atomic dedup: `prev.some(p => p._id === doc._id) ? prev : [doc, ...prev]` | `EX0/src/hooks/useSocialFeed.ts` (`mergePost`) |
| C — MCP JSON-RPC contract | `outputSchema` + `structuredContent`, nothing on stdout | `EX2/src/server/tools/*`, ESLint `no-console` on server code |
| D — 90 s AI PR audit | Missing `res.ok`, stale closure in `useEffect`, unvalidated `req.body` | `EX0/src/lib/api.ts` (`res.ok`), functional `setPosts`, Zod `parse(req.body)` in every EX1 route |

## 6. One-Line Positioning
> "I use AI to draft and to automate QA, but I own the architecture and the verification: typed contracts,
> least-privilege agents behind human approval, and CI gates that caught real bugs my AI tools introduced."
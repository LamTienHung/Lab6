# TASK_DECOMPOSITION.md — Lab 6

How each exercise is broken into tasks, files, commits and checks.
Updated after each exercise (EX) or homework (HW) is completed.

## Overview
| Folder | Source slides | Tasks | Commits | Status |
|---|---|---|---|---|
| `EX0/` | 7, 8, 23 | 11 | 12 (+1 repo cleanup) | Done |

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
Files were created leaf-first so every import already existed:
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
# Testing Report

## Automated verification (actual runs)

| Command | Result | Notes |
|---|---|---|
| `npm.cmd test -- --run` | PASS | `Test Files  17 passed (17)`, `Tests  59 passed (59)`. |
| `npm.cmd run coverage` | PASS | Statements 65.77% (567/862), Branches 59.34% (451/760), Functions 59.68% (191/320), Lines 70.62% (500/708). Not 100%; gaps remain in auth/renter/landlord/inspector pages and some reducer branches. |
| `npm.cmd run build` | PASS | Vite build completed (2026-11-29). Output: `dist/index.html`, `dist/assets/index-T8OX7Iqz.css`, `dist/assets/index-DH0wBoKB.js` (507.03 kB gzip 157.45 kB). Warning: chunk > 500 kB. |

## Automated vs human verification

| Area | Status | Evidence / scope | Human action still required |
|---|---|---|---|
| Unit/component/reducer tests | Automated PASS | `npm.cmd test -- --run` — 17 files, 59 tests passed (2026-11-29). | Exploratory/manual workflow checks, edge cases, usability. |
| Coverage | Automated PASS (incomplete coverage) | 65.77% stmts, 59.34% branches, 59.68% funcs, 70.62% lines. Gaps in auth/renter/landlord/inspector pages and some reducer branches. | Manual checks for uncovered flows; consider adding tests. |
| Production build | Automated PASS | Vite build completed; chunk-size warning documented. | Hosted/staging smoke test after team-approved deployment. |
| Responsive/browser smoke (DevTools) | Automated smoke PASS | Chrome DevTools MCP on 2026-11-29 at 320/768/1024/1440 for key flows; no console errors/warnings; no horizontal overflow detected. | **Full manual QA required** on real Chrome/Edge/Firefox, mobile/tablet/desktop, keyboard/screen reader, zoom/reduced motion. |
| Manual cross-browser/device QA | **PENDING HUMAN** | Checklist prepared: `docs/qa/manual-testing-checklist.md`. | Execute checklist and log results in bug log/report. |
| Final human/reviewer signoff | **PENDING HUMAN** | No claim of manual QA completion or final approval. | Authorised team member/reviewer must sign off. |

## Browser smoke verification (automated DevTools, not full QA)

Preview target: `http://127.0.0.1:4173` (production build via `npm.cmd run preview`). Checks performed with Chrome DevTools MCP on 2026-11-29.

| Flow | 320 | 768 | 1024 | 1440 | Notes |
|---|---|---|---|---|---|
| Home (hero/search/copy/walkthrough) | Pass | Pass | Pass | Pass | Hero, "See How RentSafe Works"/demo copy present; no console errors/warnings; no horizontal overflow detected. |
| Browse filters/empty state | Pass | Pass | Pass | Pass | Browse/Showing/Filters content rendered; no console errors/warnings; no horizontal overflow. |
| Property detail + viewing modal | Pass | Pass | Pass | Pass | Detail, "Request viewing", video tour, sample map rendered; modal opened at 390px (dialog present). No console errors/warnings; no horizontal overflow. |
| Login + demo role switch | Pass | Pass | Pass | Pass | Login form and DEMO ROLES/renter visible; no console errors/warnings; no horizontal overflow. |
| Landlord submission validation | Pass | Pass | Pass | Pass | `/landlord/submit` showed required validation alerts including "At least 4 photos required..." and "Complete required details before submitting"; no console errors/warnings; no horizontal overflow. |
| Inspector checklist | Pass | Pass | Pass | Pass | `/inspector/RS-442` blocked approval with "All five checks and inspection notes are required"; no console errors/warnings; no horizontal overflow. |
| Admin queue actions | Pass | Pass | Pass | Pass | `/admin` rendered Portfolio overview/Flagged duplicates/High-risk listings; no console errors/warnings; no horizontal overflow. |

## Known limitations
- Coverage is below 100% and uneven across pages.
- Build has a large-chunk warning.
- No real payments/auth/verification/backend; demo data only.
- Manual cross-browser/device/accessibility QA not executed by human tester.
- Fresh human reviewer signoff not completed.

## Full-stack phase execution evidence (in progress)

The earlier results in this report are historical evidence for the frontend-only prototype at commit `5f4a4a1`. Full-stack execution began after PM approval.

### Task 1 — tooling, env contract, API client, health endpoint

- Commits: `5b63a98`, then fix commit `a84eb28`.
- Reviewer verdict: **APPROVE** after one REQUEST CHANGES cycle.
- `npm.cmd run test:api` → 3 files, 7 tests passed.
- `npm.cmd test -- --run` → 18 files, 64 tests passed.
- `npm.cmd run build` → exit 0; existing >500 kB chunk warning remains (507.03 kB, gzip 157.45 kB).
- `git diff --check` → exit 0.
- Runtime smoke with no `.env` → HTTP 200 `{"status":"ok","database":"unavailable"}`.
- Runtime smoke with temporary `.env` `PORT=3103` → server started on that port; file removed and never committed.
- `npm.cmd audit --json` → 7 moderate, 0 high, 0 critical, exit 1; unresolved by design, logged in `docs/qa/bug-log.md`.

### Task 2 — shared policy, models, migrations, seeders

- Commits: `781560a`, `dbc32df` (`fix: harden Task 2 schema guard, model scopes, and seed rollback`), and `7dfe2e5` (`fix: add immutable demo seed discriminator`).
- First reviewer verdict: **REQUEST CHANGES** for a disposable-DB guard that was too permissive, missing default scopes to hide `passwordHash`/`tokenHash`, and a seed rollback that recomputed IDs from mutable seed source.
- Second reviewer verdict: **REQUEST CHANGES** because `createdAt: SEEDED_AT` alone could delete unrelated rows stamped with the same timestamp, and the ID-independence test called `Set.has(undefined)` and always passed.
- Third/final reviewer verdict: **APPROVE**. All prior code-level findings are fixed; no new correctness, security, data, test, or clarity defects were found in the reviewed files. A clean locked-install rerun remains an open item for final signoff.
- Final fix adds exported `DEMO_ID_PREFIX = '00000000'`, prefixed deterministic demo UUIDs, and `Op.like` prefix predicates alongside `createdAt` in every `down()` `bulkDelete`; savedProperties uses `userId`, all other tables use `id`.
- `npm.cmd test -- --run shared` → 2 files, 11 tests passed.
- `npm.cmd test -- --run src/utils/propertyUtils.test.js` → 1 file, 8 tests passed.
- `npm.cmd test -- --run` → 20 files, 75 tests passed.
- `npm.cmd run test:api` after final fix → 6 files passed; 15 tests passed, 1 skipped out of 16. The skipped test is the DB-backed schema suite; `TEST_DATABASE_URL set: False`.
- `npm.cmd run test:api` had one intermediate failure caused by an expected rollback-order mismatch; the expectation was corrected to the actual reverse `INSERT_ORDER` and the rerun passed.
- `npm.cmd run build` after final fix → Vite 7.1.12, 2690 modules transformed; `dist/assets/index-DiZAfCHJ.js` 512.51 kB, gzip 161.52 kB; existing >500 kB chunk warning remains.
- `git diff --check` → no whitespace errors; only LF-to-CRLF warnings; staged check produced no output.
- **Database-backed schema suite SKIPPED** because `TEST_DATABASE_URL` is unavailable. Migrations and seeders are written but not runtime-verified against PostgreSQL.
- Environment note: PM explicitly approved the local Vite 7 / Vitest 3 / Rollup WASM workaround after Windows Application Control blocked a native binding. `package.json` and `package-lock.json` remain unchanged; committed manifests declare Vite 8 / Vitest 5. A locked-install rerun is still required before final signoff.

### Task 3 — authentication, sessions, CSRF, validation, and RBAC

- Commits: `ef3e057` (`feat: add secure sessions, RBAC, CSRF, and password reset`) and `20a83bd` (`fix: clear logout session cookie with matching attributes`).
- First reviewer verdict: **REQUEST CHANGES** because logout cleared the session cookie without matching `httpOnly`/`sameSite`/`secure` attributes. All other reviewed Task 3 categories were clean; missing PG `sessions` table migration remains tracked as BL-011 for deployment prep.
- Fix centralizes cookie options via `baseSessionCookieOptions()`/`sessionCookieOptions()` and clears with matching attributes.
- Fresh re-review verdict: **APPROVE**. No blocking correctness, security, data, test, or clarity findings. Non-blocking notes remain: no session-ID regeneration assertion, no rate-limit assertions, and the BL-011 PG `sessions` migration for deployment prep.
- TDD red step: targeted auth/middleware tests failed with missing-module errors; after implementation, 2 files / 18 tests passed.
- `npm.cmd run test:api` → 8 files passed; 33 tests passed, 1 skipped out of 34. The single skip is the DB-backed schema suite (`TEST_DATABASE_URL` absent).
- `npm.cmd test -- --run` → 20 files, 75 tests passed.
- `npm.cmd run build` → exit 0; 512.51 kB chunk warning remains under the approved local toolchain.
- `git diff --check` → no whitespace errors; only LF-to-CRLF conversion warnings.
- `npm.cmd ls vite vitest rollup --depth=0` exited 1 with `ELSPROBLEMS` because the approved local workaround versions intentionally do not satisfy committed manifest ranges; manifests remain unchanged.
- Known deployment limitation: the PostgreSQL session store uses `createTableIfMissing: false`; a `sessions` table must be provisioned before real deployment. No migration was added in Task 3.

### Task 4 — property discovery and explainable trust API

- Commits: `78af7b7` (`feat: add property discovery and explainable trust API`) and `d09f31a` (`fix: sort properties chronologically and remove duplicate trust wiring`).
- First reviewer verdict: **REQUEST CHANGES** because `sort=newest` compared stringified `Date` objects lexicographically, and an unused default trust-service factory duplicated wiring. All other reviewed Task 4 categories were clean.
- Fix compares numeric timestamps, sorts invalid/missing dates last, adds `Date` and ISO regression tests, and removes the unused trust factory.
- Fresh re-review verdict: **APPROVE**. No correctness, security, or data findings. Non-blocking test note: the sort tests do not yet cover missing dates, invalid dates, or equal timestamps; add those in Task 12 if time permits.
- TDD red phase failed with a missing `../services/propertyService.js` module; one intermediate expectation was corrected from 100/Low to 55/High because a newly submitted listing correctly deducts for no inspection, unchecked landlord ID, and unconfirmed utilities.
- `npm.cmd run test:api -- server/tests/properties.test.js` → 1 file, 10 tests passed.
- `npm.cmd run test:api` → 9 files passed; 44 tests passed, 1 skipped out of 45 (DB-backed schema suite skipped).
- `npm.cmd test -- --run` → 20 files, 75 tests passed.
- `npm.cmd run build` → exit 0; 512.51 kB chunk warning remains under the approved local toolchain.
- `git diff --check` → no whitespace errors; only pre-existing LF-to-CRLF warnings.

### Task 5 — viewing, inspection, moderation, and report workflows

- Commits: `003bded` (`feat: add viewing, inspection, moderation, and report workflows`), `07bda37` (`fix: bind workflow writes to transactions and paginate admin lists`), `768188d` (`fix: handle missing inspections and correct high-risk report counts`), and `127abb4` (`fix: repair stale report counts with locked transaction reads`). First reviewer verdict: **REQUEST CHANGES** for raw transactions passed as Sequelize options, viewing date projection on `Date` objects, ineffective transaction test assertions, and missing pagination on admin lists. The first fix attempt dropped with a network error before making changes; the retry started from clean `d09f31a`. Fixes normalize transaction options to `{ transaction: tx }`, ISO-convert `Date` viewing timestamps, make fakes record/assert option propagation, and pass `req.query` into paginated admin lists. The four original findings were verified fixed, but the fresh re-review returned **REQUEST CHANGES** for two new defects: `inspectionForTrust()` dereferenced a `null` inspection on properties with no inspection, and `resolveHighRisk` resolved reports without decrementing `property.reportCount`, leaving a stale 10-point trust deduction. A third commit, `768188d` (`fix: handle missing inspections and correct high-risk report counts`), made `inspectionForTrust()` null-safe and decremented `property.reportCount` for reports resolved by `resolveHighRisk`; two new regressions failed before the fix and pass after it. The third fresh review returned **REQUEST CHANGES**: `resolveHighRisk` still could not clear an already-stale seeded `reportCount` when no report rows existed, and `reportCount` writes used pre-transaction snapshots vulnerable to lost updates. A third fix round added `getPropertyForUpdate()` with `{ transaction: tx, lock: tx.LOCK.UPDATE }`, made `resolveHighRisk` always write `reportCount: 0` after resolving its transaction-scoped report list, and added three regressions. The fourth review was performed directly in the main session because the reviewer subagent hit the OpenCode free usage limit: verdict **APPROVE**. No blocking correctness, RBAC, concurrency, audit, state-machine, projection, or test defects remained. Non-blocking: DB-backed verification still awaits `TEST_DATABASE_URL`; the large-chunk warning persists under the approved local toolchain.
- `npm.cmd run test:api -- server/tests/workflows.test.js` → 13 tests passed on the initial implementation; 18 after round-1 fixes; 20 after round-2 fixes; 23 after round-3 fixes (stale-count reset, locked increment, locked decrement — all three proven failing before the source fix).
- `npm.cmd run test:api` → 10 files passed; 59 tests passed, 1 skipped out of 60 on the initial implementation; 64 passed/1 skipped after round 1; 66 passed/1 skipped after round 2; 69 passed/1 skipped after round 3 (DB-backed schema suite skipped because `TEST_DATABASE_URL` is absent).
- `npm.cmd test -- --run` → 20 files, 75 tests passed on both the initial implementation and the fix commit.
- `npm.cmd run build` → exit 0; 2690 modules transformed; pre-existing >500 kB chunk warning remains under the approved local toolchain.
- `git diff --check` → no whitespace errors; only pre-existing LF-to-CRLF normalization warnings.

### Task 6 — uploads, notifications, saved homes, and escrow simulation APIs

- Commit: `3b6a79f` (`feat: add uploads, notifications, saved homes, and escrow simulation`). Fresh review returned **REQUEST CHANGES**: the idempotency replay path queried the same PostgreSQL transaction after a unique-constraint violation (`25P02 current transaction is aborted`), so same-key replay/different-payload 422 would surface as 500 in production. Fix commit `0782b51` (`fix: keep escrow idempotency replay usable after unique-key conflict`) uses Sequelize's savepoint/null-PK handling (`exception: true`, `returning: true`) and adds a PostgreSQL-abort regression that failed with 500 before the fix. The fourth review attempt hit the OpenCode free usage limit, so the re-review was performed directly in the main session: verdict **APPROVE**. The savepoint/null-primary-key handling matches Sequelize v6 `findOrCreate` semantics, the abort regression genuinely failed before the fix, and all suites passed cleanly when run serially. Non-blocking: one earlier parallel run hit a pre-existing 5 s timeout flake in a frontend test; the serial rerun passed.
- TDD red step: `npm.cmd run test:api -- server/tests/support.test.js` failed with `Cannot find module '../services/mediaService.js'` before implementation.
- `npm.cmd run test:api -- server/tests/support.test.js` → 1 file, 10 tests passed initially; 11 tests passed after the fix.
- `npm.cmd run test:api` → 11 files passed; 79 tests passed, 1 skipped out of 80 initially; 80 passed, 1 skipped out of 81 after the fix (DB-backed schema suite skipped because `TEST_DATABASE_URL` is absent).
- `npm.cmd test -- --run` → 20 files, 75 tests passed (frontend/shared config).
- `npm.cmd run build` → exit 0; 2690 modules transformed; pre-existing >500 kB chunk warning remains under the approved local toolchain.
- `git diff --check` → no whitespace errors; only LF-to-CRLF normalization warnings.
- Only `server/` files plus `docs/api-contract.md` were committed; all main-session docs remain unstaged.

### Task 7 — expanded design system and accessible primitives

- Commit: `3f63530` (`feat: expand accessible design system primitives`). Fresh reviewer verdict: **APPROVE**. All 16 files were in scope, confirmed Figma token values preserved, accessibility wiring (aria-busy/label/describedby/focus return/Escape/reduced motion) verified, no TS/Tailwind leakage, and no new dependency.
- TDD red step: `npm.cmd test -- --run src/components/ui` failed to resolve `./Tabs.jsx` before implementation.
- `npm.cmd test -- --run src/components/ui` → 1 file, 13 tests passed.
- `npm.cmd test -- --run` → 20 files, 85 tests passed.
- `npm.cmd run build` → exit 0; 2744 modules transformed; `dist/assets/index-p2chTenK.css` 24.25 kB, `dist/assets/index-DGExIsu3.js` 552.60 kB; existing >500 kB chunk warning remains.
- `git diff --check` → no whitespace errors; only LF-to-CRLF normalization warnings.
- Only 16 `src/` files were committed; all docs remain untouched and unstaged.
- Note: the plan named `react-select`/`react-tooltip`, which are not installed; the implementation used already-installed `@radix-ui/react-select` and `@radix-ui/react-tooltip` without adding dependencies.

### Task 8 — API-backed auth session, route guards, About/Team page

- Commit: `b81a69d` (`feat: connect auth UI to sessions and add About page`). Fresh reviewer verdict: **REQUEST CHANGES**.
- Blocking findings: `RoleRoute` loops authenticated wrong-role users back to `/login`; `SignupPage` added `noValidate` without checking the Terms checkbox; `logout` clears the cached user even when the API logout fails; the initial `/api/auth/me` can race and overwrite the cache after login/logout; the legacy `signIn` helper can forge authenticated role state without an API call; tests omit `X-XSRF-TOKEN` and the "demo switcher never logs in" invariant.
- Process note: the earlier statement that docs were untouched was inaccurate. Main-session docs are uncommitted/unstaged and updated only here; no docs were staged or committed by the Task 8 agent.
- TDD red step: targeted auth/About tests failed with 6 files / 14 tests failing before implementation.
- Targeted tests after implementation → 6 files, 21 tests passed.
- `npm.cmd test -- --run` → 23 files, 102 tests passed.
- `npm.cmd run build` → exit 0; 2792 modules transformed; 596.33 kB main chunk warning remains.
- `git diff --check` → no whitespace errors; only LF-to-CRLF normalization warnings.
- Only `src/` files were committed; all docs remain uncommitted and unstaged.
- Fix commit: `90a0989` (`fix: address Task 8 review findings`), 9 `src/` files only. It adds an authenticated wrong-role access-denied panel, enforces Terms acceptance before registration, retains the server session when logout fails, removes the legacy `signIn`/`setRole` seams, cancels in-flight session queries around login/logout, and adds CSRF/demo-prefill/race regressions.
- Fresh re-review of `b81a69d..90a0989` returned **REQUEST CHANGES**: the retained-session half of the logout fix was correct, but no production component rendered `logoutError`, both race tests still passed with `cancelQueries` removed, and the unused `localStorage` session helpers remained.
- Second fix commit: `f034442` (`fix: surface logout failures and harden auth race tests`), 6 `src/` files only. `SiteHeader` and `AccountPage` now render `logoutError` in a `role="alert"` notice; the dead `SESSION_KEY`/`loadSession`/`saveSession`/`resetSession` exports are deleted; a `SiteHeader` regression proves a failed sign-out keeps the session and shows the error; the two `/me` race tests now flush the stale response with `act` and assert the query cache directly.
- Red-step proof: with both `cancelQueries` calls commented out, the delay tests failed (`anonymous` received `authenticated` for logout; the login test asserted `null` against the cached user) and passed again once the guards were restored.
- `npm.cmd test -- --run src/components/layout/SiteHeader.test.jsx` → 1 test passed.
- `npm.cmd test -- --run src/state/AuthProvider.test.jsx` → 1 file, 9 tests passed.
- `npm.cmd test -- --run` after the second fix → 24 files, 108 tests passed, exit 0.
- `npm.cmd run build` after the second fix → exit 0; 2792 modules transformed; `dist/assets/index-BBCXokr8.js` 596.89 kB, gzip 188.91 kB; existing >500 kB chunk warning remains.
- `git diff --check` → no whitespace errors; only LF-to-CRLF normalization warnings.
- The independent re-review of `90a0989..f034442` did not complete (OpenCode free usage limit, 2026-12-02). Claude Code then reviewed the diff inline in the main session; this is **not** a fresh-reviewer verdict. Finding: the logout race test detected a removed `cancelQueries` guard only intermittently (one pass, one failure), so the red-step proof above was timing-dependent for logout.
- Third fix commit: `57926d8` (`test: make the logout /me race regression deterministic`). It asserts the query cache directly; with only the logout guard removed the test fails, and with it restored `AuthProvider.test.jsx` passes 9 of 9. No other blocking finding.

### Task 9 — homepage and nine-scene walkthrough

- Commit: `ce3e3bb` (`feat: upgrade homepage with cinematic nine-scene walkthrough`), `src/` only. The fresh reviewer subagent could not run (OpenCode free usage limit, 2026-12-02), so the review was performed directly in the main session; verdict **APPROVE**. No blocking correctness, security, accessibility, or test findings. The nine scenes, transcript, controls, reduced-motion fallback, API-backed featured cards with skeleton/error/empty states, and lazy GSAP/Lenis chunks were all verified.
- Re-verified at `ce3e3bb`: `npm.cmd test -- --run` → 24 files, 118 tests passed, exit 0; `npm.cmd run build` → exit 0, 2809 modules, lazy GSAP/ScrollTrigger/Lenis chunks present, main chunk 606.62 kB with the existing warning.
- TDD red step: 11 of 16 targeted tests failed before implementation.
- `npm.cmd test -- --run` → 24 files, 118 tests passed, exit 0.
- `npm.cmd run test:api` → 11 files, 80 passed, 1 SKIPPED (no `TEST_DATABASE_URL`), exit 0.
- `npm.cmd run build` → exit 0; 2809 modules; main chunk 606.62 kB (gzip 192.50 kB), up from 596.89 kB; >500 kB warning remains. GSAP 71.28 kB, ScrollTrigger 44.09 kB, and Lenis 21.73 kB are separate lazy chunks.
- Automated browser smoke (headless Chrome, built app, stubbed API responses, homepage only) at 320/768/1024/1440 → no horizontal overflow, no console errors apart from the expected 401 from `/api/auth/me`; the walkthrough advanced to scene 2. Reduced motion: no Lenis, no Play button, all content visible. API 503: error state with retry. Lenis removed after leaving the page.
- Not verified: featured listings against a real database; any human QA.
- Deviation: `PropertyCard.jsx` (outside the Task 9 file list) now prefers the API trust report; `useCinematicMotion.js` was added to hold the lazy GSAP/Lenis code.

### Tasks 10 and 11 — discovery, detail and role dashboards

- Commits: `3f13401`, `f1142f2`, `d52b728` (Task 10) and `1a3f480` (Task 11). Reviewed inline in the main session; **not** a fresh-reviewer verdict.

### Server corrections found while reviewing Tasks 10 and 11

- Commit: `8c659a9`. Each defect was reproduced by a failing test first (see BL-013 to BL-018).
- `npm.cmd run test:api` → 11 files, 101 passed, 1 SKIPPED. `npm.cmd test -- --run` → 23 files, 134 passed.

### Figma match and removal of prototype screens

- Commit: `249d2f1`. Public, auth, renter, landlord, inspector and admin screens restyled to the Figma frames; new account, notifications, verification, help, terms and not-found pages; landlord questions; multi-select filters. The demo role switcher was removed because seeded accounts have disabled passwords.
- `npm.cmd test -- --run` → 24 files, 135 passed. `npm.cmd run test:api` → 103 passed, 1 SKIPPED.
- Automated browser smoke (headless Chrome, built app, **stubbed API**, 24 pages at 320/768/1024/1440): no horizontal overflow and no console errors except the expected 401 from `/api/auth/me` when signed out. It found a 107 px overflow on the listing page at 320 px, which was fixed and rechecked. Eight screens were compared with the Figma frames by eye.
- Not copied from Figma: the "Ghana Rent Trust Index" card (no data source) and "remember me" (no server support).

### Task 12 — motion, code splitting, hardening

- Red step: `src/App.test.jsx` failed to load before `AppMotionProvider` existed; 4 of 5 new `server/tests/hardening.test.js` tests failed before the fixes.
- `npm.cmd test -- --run` → 24 files, 141 passed. `npm.cmd run test:api` → 12 files, 109 passed, 1 SKIPPED (no `TEST_DATABASE_URL`).
- 2026-12-03 follow-up (BL-026, BL-027): `npm.cmd run test:api` → 12 files, 112 passed, 1 SKIPPED (no `TEST_DATABASE_URL`).
- `npm.cmd run coverage` → statements 37.63%, branches 76.83%, functions 74.29%, lines 37.63%. This run counts server and tooling files that the frontend suite does not execute; it is not comparable with the earlier 65.77%.
- `npm.cmd run build` → exit 0, 3452 modules. Main chunk 640.69 kB → 451.43 kB (gzip 149.43 kB); the >500 kB warning is gone. CountChart (Recharts) 420.64 kB, GSAP 71.28 kB, ScrollTrigger 44.09 kB and Lenis 21.73 kB load only when needed.
- All runs used the local toolchain in BL-010 (Vite 7 / Vitest 3), not the versions in `package.json`.
- The browser smoke was repeated on this build with the same result.

### Security and dependency review (Task 12, inline, not independent)

| Area | Result |
|---|---|
| Auth, sessions | bcrypt; HttpOnly, SameSite=Lax cookies, Secure in production. Fixed: proxy trust (BL-019). Open: a password reset does not end other sessions. |
| RBAC, ownership, CSRF | Enforced on the server and covered by tests. |
| Rate limits | Present on auth. Added on landlord questions and reports (BL-021). Open: none on uploads or viewing requests; counters are per process. |
| Uploads | Type and 10 MB limits; photos must be images; only verified listings' photos are public. File type is judged from extension and MIME, not file contents. |
| Errors | Fixed: driver error codes appeared in 500 responses (BL-020). |
| Secrets | `.env` ignored; only `.env.example` is tracked. |
| Licences | 34 MIT, 1 BSD-2, 1 BSD-3, 1 ISC; `gsap` and `@gsap/react` use GSAP's standard no-charge licence. |
| Dependencies | `npm audit`: 7 moderate, 0 high, 0 critical (glob, minimatch, uuid through sequelize). The offered fix downgrades Sequelize to 3.x, so it was not applied. **Not a clean audit.** |

### Still required before completion

- Migration up/down verification against an approved local or staging database.
- A browser check against the real API and database (the smoke runs used stubbed responses).
- Manual cross-browser/device/accessibility QA and final human signoff.

Database-backed suites must be reported as `SKIPPED` when `TEST_DATABASE_URL` is unavailable, never as passed. No manual QA or final approval is claimed.

## 2026-12-03: browser storage mode

- `npm.cmd test -- --run`: 25 files, 151 passed, including `src/local/backend.test.js` (10 tests: sample listings, sign-up and sign-in, data kept after reload, validation and roles, staff sign-up, landlord listing to inspector queue, on-screen reset link, no account enumeration, upload type checks).
- `npm.cmd run test:api`: 12 files, 112 passed, 1 SKIPPED (no `TEST_DATABASE_URL`).
- `npm.cmd run build`: exits 0. The browser backend is a separate chunk (365 kB) loaded on first data request. Vite prints "externalized for browser compatibility" warnings for Sequelize while resolving the server-only code paths; that code is not in the output.
- Headless Chrome against `vite preview`, no server running: storage notice shown, sample listings on browse, staff roles on sign-up, landlord sign-up and sign-in, still signed in after reload, account saved in `localStorage` without the plain password, reset link shown, zero `/api` network requests, zero console errors.
- Not checked in a real browser: showing an uploaded photo from IndexedDB (only covered by the unit test of the upload itself). Manual QA is still pending.

## 2026-12-03: remaining brief items, real photos and the walkthrough video

Toolchain: Vite 8.4.0, Vitest 5.1.2 and Rolldown 1.3.4 as declared in `package.json` (BL-010 closed).

- `npm.cmd test -- --run`: 155 passed. New or changed tests cover the five-item inspection checklist and ID confirmation, the admin cases tabs with required outcome notes, policy alerts and the verify confirmation, landlord disputes and support cases, the gallery's full-screen view and photo credits, the credits page, the walkthrough video player (controls, captions, no autoplay, scene jumps, fallback), the location line, and in the browser backend a listing taken through inspection with evidence to verification plus video-tour upload checks.
- `npm.cmd run test:api`: 114 passed, 1 SKIPPED (no `TEST_DATABASE_URL`). New: completion is refused without the ID confirmation or with evidence the inspector did not upload; closing a case needs a note; overview returns case counts per category and policy alerts.
- The form tests type character by character, and the full run hit the default 5 s test timeout on this machine. The timeout is now 15 s (`vite.config.js`); the same tests pass alone.
- `npm.cmd run build`: exits 0 with no warnings. Sequelize is no longer pulled into the browser build (BL-030).
- Headless Chrome against `vite preview`, browser storage: the existing smoke run passes (sign-up, sign-in, reload, reset link, no `/api` requests, no console errors).
- Walkthrough video: recorded from the built app in headless Chrome (screencast frames), then encoded in the browser to VP9 WebM, 1280×720, 1:54, 8.6 MB, silent, with 17 English caption cues. Played back on the home page in headless Chrome: duration 114.1 s, playback advances, jumping to "Request a viewing" seeks to 58.9 s, the matching caption is active, autoplay is off, no console errors. Frames were checked by eye at nine points.
- The recording found BL-031 and BL-032, now fixed. The policy block also showed up while recording: approving a listing that asks for 24 months of advance was refused, as intended.
- Not checked: playback in Safari or Firefox, or with a screen reader. Manual QA is still pending (BL-003).

### Follow-up: walkthrough video not playing for the PM

- Added `walkthrough.mp4` (H.264, 11.5 MB) as the first source. Chrome's MediaRecorder had written an MP4 with a 3.7 s duration, so this one was encoded frame by frame with WebCodecs and packaged with `mp4-muxer` (index at the start). Checked in headless Chrome: duration 114.1 s, seeking works.
- The video now sits beside the section text and scene list from 960 px up; on narrow screens the heading comes first, then the video, then the scenes.
- Headless Chrome on the dev server at 1366×820 and 390×844: the browser picked the MP4, and a mouse click on the video started playback at both sizes.
- Still not checked in Safari or Firefox (BL-003).

### Follow-up: photo tours and a simpler walkthrough section

- The walkthrough section is now the text beside the video; the scene list and transcript were removed at the PM's request. Captions are still on by default.
- 12 photo tours (`public/assets/tours/`, 14 MB in total) are seeded as each sample listing's video. In headless Chrome on the dev server and on `vite preview`, the Video tour tab loads the MP4 (duration 16.4 s for RS-1004) and a mouse click plays it.
- The walkthrough was re-recorded (2:05) so it shows the fixed location line and a listing's video tour playing. The recorder now fails if the tour does not play: the first attempt showed Chrome pausing a muted video that started off screen.
- Browser storage key moved to `rentsafe.data.v4` so browsers reseed with the tours.

## 2026-12-03: star ratings for listing feedback

- Renters can rate a listing 1 to 5 stars with a short comment after sending a viewing request for it; one rating per renter per listing, and rating again replaces it. The feedback section shows the average, each review's stars, and labels the seeded quotes as sample quotes. They have no star rating, and none was invented for them.
- Automated: `server/tests/reviewService.test.js` (4 tests: author label, viewing-request rule, non-public listings and input checks, one review per renter); 2 route tests in `server/tests/properties.test.js` (rating summary on the public detail; renter-only, validation before the service); 1 browser-storage test in `src/local/backend.test.js` (sign-in, viewing request, create, replace, average); 3 page tests in `src/pages/PropertyDetailPage.test.jsx` (display and sign-in prompt, renter without a viewing request, star picker and submit with CSRF).
- Results on this date: frontend 150 passed; API 120 passed and 1 skipped (no database); production build passed.
- Checked in headless Chrome on the dev server: a new renter requested a viewing of RS-2894, chose 4 stars and submitted; the summary showed "4.0 from 1 renter rating" and the review showed "Efua O.". This was an automated browser check, not manual QA.
- The walkthrough was re-recorded (2:04) with the browser-storage notice hidden, and the footer chip was removed, at the PM's request.

## 2026-12-03: scrolling and page animations

- Added across public pages: sections and cards fade up as they scroll into view (staggered), a reading-progress bar, a header shadow once the page scrolls, a back-to-top button, a staggered hero entrance with a slow photo zoom and scroll parallax, card lift and photo zoom on hover, and a small pop on the rating stars.
- Content is never hidden unless the browser's IntersectionObserver reports it below the fold, so without JavaScript, observer support or motion, everything stays visible. A reduced-motion setting turns all of it off, and print shows everything.
- Checked in headless Chrome on the dev server at 1366 px and 390 px: on the homepage, How verification works and About, every hidden element was revealed by the time the page was scrolled to the bottom (homepage: 7 of 7 at 1366 px, 8 of 8 at 390 px). With reduced motion emulated, no element was hidden and the progress bar was not rendered. Automated browser check, not manual QA.
- Frontend tests: 150 passed; production build passed.

## 2026-12-23: homepage signature effects

- Added to the homepage, after Featured Rentals: "Walk into a verified home" (scrolling crossfades a sample listing from the street to the living room to the bedroom, with what the inspector checked at each stop, labelled "Sample listing · illustrative photos"), and "Explore by area" (an image accordion of up to five areas built from verified listings, each linking to Browse filtered by that area). Property cards tilt toward a mouse pointer.
- Reduced motion: the walk shows the three stops as stills with the sample tag and Browse link, the accordion stops animating, and cards do not tilt. Touch and pen input never tilt.
- Fixed during the check: Chrome refused the walk's first and last photo keyframes (offsets outside 0 to 1); area names were cut off in narrow panels and overlapped their details on phones; the reduced-motion walk drew its headings navy on navy and left out the sample tag; Motion threw "Target ref is defined but not hydrated" when the walk rendered its static version.
- Automated: 2 new tests in `src/pages/HomePage.test.jsx` (walk stops and sample label; area panels from verified listings only, linking to Browse by area), `src/components/marketing/HomeWalk.test.jsx` (reduced-motion version), `src/components/motion/useTilt.test.jsx` (2 tests: mouse tilt and reset; no tilt for touch or when the media query fails).
- Checked in headless Chrome on the dev server at 1366×800 and 390×844, and at 1366×800 with reduced motion emulated: no horizontal overflow and no console errors; the tilt set about 3 degrees under a hovered card; with reduced motion the walk was static and cards did not tilt. Automated browser check, not manual QA.
- Results on this date: frontend 166 passed (28 files); production build passed. API tests were not re-run (no server change).

## 2026-12-23: narrated walkthrough and About page

- The walkthrough was re-recorded (2:53, 12 scenes) to show the homepage walk, the area accordion and the card tilt, and now has a spoken narration of each scene in the Windows "Zira" voice, made on this machine (no outside service). Captions with the same words are still in the player, now off by default. Scene times are in `src/data/walkthrough.js`.
- Checked in headless Chrome on the dev server: the MP4 plays with sound, reports 172.9 s and seeks to 100 s; the WebM and the MP4 each decode 172 s of audio. The MP4 first reported a 3.9 s duration (Chrome writes it as fragments); its header durations were corrected. Automated browser check, not manual QA; Safari and Firefox not checked (BL-003).
- File sizes rose to 32.6 MB (MP4) and 22.1 MB (WebM); the player loads metadata only until played.
- Known flaw: the site's back-to-top button appears in the recording's bottom-right corner, under the "Screen recording · sample data" tag.
- The About page no longer shows the "Pending ownership" section, at the PM's request; `docs/team-roles.md` still records that backend, database and security ownership is unassigned.
- Results on this date: frontend 166 passed (28 files); production build passed.

## 2026-12-23: new logo and opening intro

- New logo: a shield with a house and a green tick (`src/components/layout/LogoMark.jsx`), with a "Rent**Safe** / GHANA" wordmark in the header, footer and dashboards, and as the tab icon (`public/favicon.svg`). The full name stays available to screen readers.
- Opening intro (`src/components/motion/SiteIntro.jsx`): the mark draws itself, "RentSafe" forms letter by letter, then "Inspected. Then listed." rises beneath it, and the card lifts away after about 3 seconds. It plays on every full page load, including a refresh (not on moves between pages inside the app), stores nothing, ends early on a click anywhere or the Escape key (no visible skip button, at the PM's request; at about 3 seconds none is required), and never plays with reduced motion. On phones the mark, name and slogan are drawn smaller, as is the header logo.
- Automated: `src/components/motion/SiteIntro.test.jsx` (3 tests: plays on each load and cleans up; no skip button, ends on a click or Escape; nothing with reduced motion).
- Checked in headless Chrome on the dev server at 1366×800 and 390×844, with the animations paused at set times to inspect each stage: the full lockup and slogan were centred with no overflow;  with reduced motion emulated it never appeared. Headless Chrome rendered too few frames to judge smoothness, so the live timing still needs a look in a normal browser.
- Results on this date: frontend 169 passed (29 files); production build passed.

## 2026-12-23: walkthrough re-recorded with the new logo

- The walkthrough (2:52, 12 narrated scenes) was re-recorded so it opens with the site's own intro and shows the new logo throughout. The back-to-top button is hidden in the recording, which fixes the overlap with the "Screen recording · sample data" tag noted earlier. Scene times are updated in `src/data/walkthrough.js`.
- Checked in headless Chrome on the dev server: the MP4 plays with sound, reports 171.8 s and seeks to 100 s; both files decode 169 s of narration (the last 3 s are the silent end card). The MP4 header duration was corrected again, as before. Automated browser check, not manual QA.
- File sizes: MP4 36.0 MB, WebM 23.7 MB.

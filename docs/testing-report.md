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

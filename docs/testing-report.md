# Testing Report

## Automated verification (actual runs)

| Command | Result | Notes |
|---|---|---|
| `npm.cmd test -- --run` | PASS | `Test Files  17 passed (17)`, `Tests  55 passed (55)`, Duration 37.30s |
| `npm.cmd run coverage` | PASS | Statements 66.34% (552/832), Branches 62.6% (427/682), Functions 60.12% (187/311), Lines 70.88% (487/687). Not 100%; gaps include some auth/signup/forgot-password, landlord/renter subpages, and some UI branches. |
| `npm.cmd run build` | PASS | Vite build completed in 2.24s. Output: `dist/index.html`, `dist/assets/index-T8OX7Iqz.css`, `dist/assets/index-BhMVeLP4.js` (503.51 kB gzip 156.71 kB). Warning: chunk > 500 kB. |

## Browser verification

Preview target: `http://127.0.0.1:4173` (production build via `npm.cmd run preview`). Checks performed with Chrome DevTools MCP on 2026-11-29. Smoke/responsive pass at 320/768/1024/1440 for key flows; this is not a substitute for full manual cross-browser/device QA.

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
- Fresh whole-branch reviewer pass not completed.

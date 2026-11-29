# Testing Report

## Automated verification (actual runs)

| Command | Result | Notes |
|---|---|---|
| `npm.cmd test -- --run` | PASS | `Test Files  17 passed (17)`, `Tests  55 passed (55)`, Duration 37.30s |
| `npm.cmd run coverage` | PASS | Statements 66.34% (552/832), Branches 62.6% (427/682), Functions 60.12% (187/311), Lines 70.88% (487/687). Not 100%; gaps include some auth/signup/forgot-password, landlord/renter subpages, and some UI branches. |
| `npm.cmd run build` | PASS | Vite build completed in 2.24s. Output: `dist/index.html`, `dist/assets/index-T8OX7Iqz.css`, `dist/assets/index-BhMVeLP4.js` (503.51 kB gzip 156.71 kB). Warning: chunk > 500 kB. |

## Browser verification

Preview target: `http://127.0.0.1:4173` (production build via `npm.cmd run preview`). Checks performed with Chrome DevTools MCP on 2026-11-29. This is a smoke pass, not full manual cross-browser/device QA.

| Flow | 320 | 768 | 1024 | 1440 | Notes |
|---|---|---|---|---|---|
| Home (hero/search/copy/walkthrough) | Smoke pass | Pending | Pending | Smoke pass | Hero, walkthrough demo, and demo copy present; no console errors/warnings observed. |
| Browse filters/empty state | Pending | Pending | Pending | Smoke pass | Browse content/filters rendered; no console errors/warnings observed. |
| Property detail + video/map | Pending | Pending | Pending | Smoke pass | Detail, video-tour placeholder, and sample map placeholder rendered; no console errors/warnings. |
| Login + demo role switch | Smoke pass (390px) | Pending | Pending | Pending | Login form and DEMO ROLES visible; no console errors/warnings observed. |
| Landlord submission validation | Pending | Pending | Pending | Pending | Covered by automated tests; browser QA pending. |
| Inspector checklist | Pending | Pending | Pending | Pending | Covered by automated tests; browser QA pending. |
| Admin queue actions | Pending | Pending | Pending | Pending | Covered by automated tests; browser QA pending. |

## Known limitations
- Coverage is below 100% and uneven across pages.
- Build has a large-chunk warning.
- No real payments/auth/verification/backend; demo data only.
- Fresh whole-branch reviewer pass not completed.

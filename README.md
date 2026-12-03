# RentSafe Ghana

A full-stack rental-property discovery and verification application (React, Express and PostgreSQL), built as a KNUST BIT 293 capstone. The design is described in `docs/superpowers/specs/2026-11-30-rentsafe-fullstack-design.md`.

> Seeded listings, inspections and reviews are sample records and are labelled as such in the app. Handover is a simulation: RentSafe moves no money. Trust scores are estimates, and the six-month advance limit is platform policy, not legal advice.

## Setup

On this Windows machine, npm must be invoked as `npm.cmd` because PowerShell blocks `npm.ps1`.

```bash
npm.cmd install
npm.cmd run dev        # Vite + Express together
```

Copy `.env.example` to `.env` and fill values locally. Never commit `.env`. In development the API works without PostgreSQL: `GET /api/health` reports `database: "unavailable"` until `DATABASE_URL` is configured.

## Where data is kept (currently: this browser)

Until a PostgreSQL database is set up, the app runs in **browser storage mode**, the default:

- The server's own services and validation rules run inside the page (`src/local/`). Tables are saved in `localStorage` under `rentsafe.data.v4`; uploaded files go into IndexedDB, because `localStorage` holds only about 5 MB.
- Everything stays on that one device and browser profile. Nobody else sees it, and clearing the site's data deletes it.
- Anyone using that browser profile can read and change the data, so it is not for real identity documents or private files.
- No email is sent: a password reset shows its link on screen.
- Sign-up also offers Inspector and Admin, because there is nobody else to create those accounts.
- A notice at the top of every page says that data is saved in this browser only.

`npm.cmd run dev:web` or `npm.cmd run build` is enough; the Express server is not needed.

To switch back to the server and PostgreSQL, build with `VITE_DATA_SOURCE=api` (for example in `.env`). The page tests always run in API mode.

## Photos and the walkthrough video

- Sample listings use real photographs from Wikimedia Commons (CC0, CC BY or CC BY-SA), not AI images or renders. Each photo is credited under the gallery and on `/photo-credits`; they illustrate the sample listings and are not photos of those properties. See `public/assets/README.md`.
- The home page walkthrough (`public/assets/walkthrough/`) is a two-minute screen recording (MP4, with a WebM fallback) of this app running on sample data: searching, a listing and its video tour, the trust report, a viewing request, an inspection and the admin's final decision. It is silent, has English captions (`walkthrough.en.vtt`) and never plays by itself. Its scene text lives in `src/data/walkthrough.js`; re-record it after UI changes and update the captions.
- Each sample listing with photos has a video tour in `public/assets/tours/`: a short silent slideshow made from that listing's photos, labelled on screen and on the page as made from photos, not filmed footage. Landlords' own uploaded videos replace it for real listings.

## Current scripts

- `npm.cmd run dev` — Vite and Express together (`dev:web` + `dev:api`)
- `npm.cmd run dev:web` — Vite only, with `/api` proxied to `http://localhost:3000`
- `npm.cmd run dev:api` — Express API with `--watch`
- `npm.cmd start` — Express entry point; serves the built SPA from `dist/` when present
- `npm.cmd run build` — production build into `dist/`
- `npm.cmd run preview` — serve the production build
- `npm.cmd test -- --run` — run the frontend test suite once
- `npm.cmd run test:api` — run the server test suite once
- `npm.cmd run coverage` — run frontend tests with coverage

## Current structure

- `src/components/` — reusable UI, layout, property and media components
- `src/pages/` — public and role-specific pages
- `src/state/` — session state backed by the API
- `src/data/` — seeded sample records
- `src/utils/` — pure filtering, sorting and validation functions
- `src/styles/` — design tokens, base styles and layout utilities
- `docs/` — design, implementation plans, API contract, QA and project documentation
- `server/` — Express app, environment/database config, health route and API tests
- `src/api/` — browser API client with normalized errors
- `shared/` — policy, trust-score, inspection checklist, case categories and sample-record rules used by both sides

## Full-stack boundaries

- Frontend-first experience: premium UI, responsive design, accessible interactions and purposeful motion.
- Server-enforced auth/RBAC: client route guards are not security boundaries.
- PostgreSQL persistence in API mode. Browser storage mode (above) is a stopgap until a database exists; only `src/local/` touches browser storage.
- Handover remains a labelled simulation; sample listings stay labelled.
- No deployment, push, PR, purchase, or production data change without explicit PM approval.

## Documentation index

- `docs/superpowers/specs/2026-11-30-rentsafe-fullstack-design.md` — full-stack design source of truth
- `docs/superpowers/plans/2026-11-30-rentsafe-fullstack.md` — implementation plan
- `docs/architecture.md` — system and module architecture
- `docs/api-contract.md` — REST endpoint contract
- `docs/ui-design-system.md` — tokens, primitives, layouts, accessibility
- `docs/ui-library-comparison.md` — UI resource evaluation
- `docs/animation-system.md` — animation stack and reduced-motion contract
- `docs/technology-decisions.md` — decision record
- `docs/design-decisions.md` — historical and current decisions
- `docs/testing-report.md` — actual automated results and QA status
- `docs/qa/manual-testing-checklist.md` — human QA checklist
- `docs/qa/bug-log.md` — observed issues and limitations
- `docs/deployment.md` — full-stack deployment readiness (not deployed)
- `docs/team-roles.md` — official team roles; backend ownership PM-to-assign
- `docs/milestones.md` — proposed phases and approval gates
- `docs/source/figma-copy-inventory.md` — exact Figma copy source

## Team and deployment status

- **Team:** nine official members recorded in `docs/team-roles.md`; backend/database/security ownership pending PM assignment.
- **Project dates:** no lecturer-confirmed deadlines recorded; milestones are proposals pending approval.
- **Deployment:** not deployed. No host selected; see `docs/deployment.md`.
- **Manual QA / human signoff:** not complete. The automated frontend results are historical; full-stack verification is pending implementation.

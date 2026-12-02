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
- `shared/` — policy, trust-score and sample-record rules used by both sides

## Full-stack boundaries

- Frontend-first experience: premium UI, responsive design, accessible interactions and purposeful motion.
- Server-enforced auth/RBAC: client route guards are not security boundaries.
- PostgreSQL persistence: no cross-user demo `localStorage`.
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

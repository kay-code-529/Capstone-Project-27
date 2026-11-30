# RentSafe Ghana

A rental-property discovery and verification capstone application. The repository currently contains the completed frontend prototype; the approved direction is a full-stack React + Express + PostgreSQL application described in `docs/superpowers/specs/2026-11-30-rentsafe-fullstack-design.md`.

> Prototype disclaimer: all listings, inspection records, trust scores, accounts, reports, and escrow states are demonstration data. No real payments, identity verification, legal determinations, testimonials, statistics, or map coordinates are used.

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
- `src/state/` — demo session and guarded application state (to be replaced by API state)
- `src/data/` — seeded demonstration records
- `src/services/` — current localStorage boundary (to be removed after migration)
- `src/utils/` — pure filtering, sorting and validation functions
- `src/styles/` — design tokens, base styles and layout utilities
- `docs/` — design, implementation plans, API contract, QA and project documentation
- `server/` — Express app, environment/database config, health route and API tests
- `src/api/` — browser API client with normalized errors
- `shared/` — planned pure policy modules; not implemented yet

## Full-stack boundaries

- Frontend-first experience: premium UI, responsive design, accessible interactions and purposeful motion.
- Server-enforced auth/RBAC: client route guards are not security boundaries.
- PostgreSQL persistence: no cross-user demo `localStorage`.
- Escrow and verification remain labelled demonstrations.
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

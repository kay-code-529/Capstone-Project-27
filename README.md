# RentSafe Ghana

A rental-property discovery and verification prototype for a university capstone project.

> Prototype disclaimer: all listings, inspection records, trust scores, accounts and escrow states are demonstration data. No real payments, identity verification or legal determinations take place.

## Setup

On this Windows machine, npm must be invoked as `npm.cmd` because PowerShell blocks `npm.ps1`.

```bash
npm.cmd install
npm.cmd run dev
```

## Scripts

- `npm.cmd run dev` — local development server
- `npm.cmd run build` — production build into `dist/`
- `npm.cmd run preview` — serve the production build
- `npm.cmd test -- --run` — run the test suite once
- `npm.cmd run coverage` — run tests with coverage

## Structure

- `src/components/` — reusable UI, layout, property and media components
- `src/pages/` — public and role-specific pages
- `src/state/` — demo session and guarded application state
- `src/data/` — seeded demonstration records
- `src/services/` — the only module that touches `localStorage`
- `src/utils/` — pure filtering, sorting and validation functions
- `src/styles/` — design tokens, base styles and layout utilities
- `docs/` — design, implementation plan, QA and project documentation

## Demo boundaries

- Frontend-only prototype: no real payments, escrow, authentication, identity verification, or legal determinations.
- Demo data is seeded locally and persisted in versioned `localStorage` keys through `src/services/storage.js`.
- Role switching is a demo control, not a security boundary.

## Documentation

- `docs/design-decisions.md` — architecture, trust/policy, and design decisions.
- `docs/testing-report.md` — actual test/build/coverage/browser smoke results.
- `docs/deployment.md` — build and static-host deployment notes (status: not deployed).
- `docs/team-roles.md` and `docs/milestones.md` — team placeholders and milestone tracking.
- `docs/qa/bug-log.md` — observed issues/limitations.

## Sources

Visual reference: Figma file `Capstone_27` (`7h22AZXgfE1deLqpVBxDhM`). Screen copy is recorded in `docs/source/figma-copy-inventory.md`.

Team details and deployment host: **TBD**.

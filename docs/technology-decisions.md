# Technology Decisions

This is a decision record for the full-stack phase. Each decision is planning-level until the implementation plan is approved and executed.

## TD-001: JavaScript only, no TypeScript

- **Decision:** all application, server, shared, test, and config code is JavaScript/JSX. No `.ts`, `.tsx`, `tsconfig.json`, TS interfaces, or TS-only templates.
- **Why:** explicit project constraint; existing codebase is JS; avoids converting copied UI resources.
- **Alternatives rejected:** TypeScript-first registries and templates.

## TD-002: Vite + React 19 frontend

- **Decision:** keep the existing Vite + React 19 + React Router SPA and upgrade it in place.
- **Why:** the UI is the centrepiece and already implemented; no reason to rewrite it.
- **Alternatives rejected:** Next.js (server rendering Adds complexity not required by the capstone), plain HTML/JS (loses existing work).

## TD-003: Express + PostgreSQL full-stack service

- **Decision:** one Express service serves `/api/*` and production `dist/`, backed by PostgreSQL.
- **Why:** single origin, simple cookies, one deployment artifact, real persistence.
- **Alternatives:** static SPA + serverless functions + managed Postgres was viable but adds split-origin and secret-management overhead.

## TD-004: Sequelize with reversible migrations

- **Decision:** use Sequelize models, `sequelize-cli` migrations, and sample seeders.
- **Why:** JavaScript-native ORM, clear migration path, no TS schema language.
- **Rules:** `down` written with `up`; additive changes preferred; no production apply without approval.

## TD-005: Server-side sessions and bcrypt

- **Decision:** `express-session` + `connect-pg-simple`, `bcryptjs`, secure cookie flags, session regeneration, expiring hashed reset tokens.
- **Why:** browser cookies are easier to secure and reason about than custom JWT storage for this capstone.
- **Rules:** RBAC and ownership checks on the server; UI guards are not security.

## TD-006: React Query for server state

- **Decision:** `@tanstack/react-query` owns API reads/caches/mutations; domain `localStorage` is removed.
- **Why:** loading/error/retry/optimistic states are first-class and reduce bespoke provider code.

## TD-007: Plain CSS design system with selected headless primitives

- **Decision:** keep `src/styles/` tokens and CSS; wrap Radix dialog/dropdown/tabs/select/tooltip in JSX components; use Recharts for charts.
- **Why:** preserves Figma fidelity and no-TypeScript constraint while improving accessibility where native elements are insufficient.
- **Rejected:** Tailwind, shadcn registry installs, Magic UI, Aceternity UI, Motion Primitives.

## TD-008: Coherent animation stack

- **Decision:** Motion primary, AutoAnimate for lists/forms, GSAP + `@gsap/react` for homepage cinematic sequence only, Lenis homepage-only pilot. No Lottie/Three.js now.
- **Why:** meets the requirement to evaluate and meaningfully use resources without bloating ordinary UI.
- **Rules:** reduced motion everywhere, lazy-load heavy modules, no autoplay audio.

## TD-009: Honest media placeholders

- **Decision:** local validated uploads in development; no production object storage selected. Photos, video tours, maps, and walkthrough remain labelled demonstrations until real assets are supplied.
- **Why:** no real footage, coordinates, or storage credentials exist; avoid fabricated evidence.

## TD-010: Escrow simulation only

- **Decision:** `escrowSimulations` stores a labelled demo lifecycle with idempotency keys; no gateway, real funds, or webhooks.
- **Why:** product requirement is explanation, not payment processing.

## TD-011: Full-stack hosting pending approval

- **Decision:** no deploy. Recommended direction: full-stack host with managed PostgreSQL (Render/Railway/Fly.io) or split static + Node API.
- **Why:** the previous static-only recommendation is stale; backend requires runtime and secrets.

## TD-012: Team ownership honesty

- **Decision:** use the nine supplied names and original responsibilities; mark backend/database/security as PM-to-assign.
- **Why:** do not fabricate contribution assignments.

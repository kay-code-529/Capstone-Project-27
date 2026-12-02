# Design Decisions

## Architecture

- **Current observed code:** frontend-only React/Vite prototype with seeded demo data and `localStorage`.
- **Approved direction for implementation:** full-stack React + Express + PostgreSQL application. The existing UI is preserved and upgraded; the demo reducer/localStorage layer is replaced by server-backed state. See `docs/superpowers/specs/2026-11-30-rentsafe-fullstack-design.md`.
- **API:** REST under `/api`; one Express service serves the API and, in production, the built SPA.
- **Database:** PostgreSQL with Sequelize models and reversible migrations. No manual schema edits or production data changes without approval.
- **Auth/session:** bcrypt password hashing; server-side sessions in `express-session` + `connect-pg-simple`; `HttpOnly`, `SameSite=Lax`, `Secure` in production; session regeneration on login; expiring hashed reset tokens.
- **Authorization:** server-side RBAC plus object-level ownership checks. React `RoleRoute` is convenience only and must never be described as a security boundary.
- **Security:** helmet, credentials CORS, rate limits, express-validator, CSRF double-submit token, centralized error shape, upload allowlist, parameterized ORM queries.
- **State management:** `@tanstack/react-query` for API data and mutations; `AuthProvider` hydrates from `GET /api/auth/me`. Domain `localStorage` is removed after migration.

## Trust and policy

- **Trust score** is a derived demonstration estimate, not a real-world risk score. Formula (base 100): advance > 6 months −30, duplicate flag −20, no inspection −20, landlord ID unchecked −15, utilities unconfirmed −10, price outlier −5, unresolved report −10. Bands: ≥85 Low, 60–84 Medium, <60 High. Each deduction is stored and displayed with a reason.
- **Six-month advance rule** is a configurable demo policy only, not legal advice. Listings above 6 months are flagged for review and cannot be verified until corrected.
- **Inspection checklist** has exactly 5 items: Premises match the photos; Utilities confirmed; Landlord ID checked; Advance within the 6-month demo policy; No duplicate listing found.
- **State machine**: `draft → submitted → inspection_scheduled → inspection_complete | changes_requested`; `changes_requested → resubmitted → inspection_scheduled`; `inspection_complete → verified | rejected`. Inspector completes inspection; admin performs final verification/moderation. Landlord submission can never set verified.
- **Escrow/payment** is a labelled simulation with idempotency keys and no real money movement.

## Visual/design

- Figma file `Capstone_27` (`7h22AZXgfE1deLqpVBxDhM`) is the primary visual reference; screen copy comes from `docs/source/figma-copy-inventory.md`.
- Confirmed tokens: `#00152F`, `#F7F9FF`, `#FFFFFF`, `#43474E`, `#121D26`, `#C4C6CF`, `#E4EFFD`; Poppins Bold headings, Inter UI, 8px card radius, 9999px pills, shadow `0 1px 1px rgba(0,0,0,.05)`.
- Icons: `lucide-react` only. Styling: plain CSS; no Tailwind.
- Animation: Motion primary, AutoAnimate for lists/forms, GSAP + `@gsap/react` for homepage cinematic sequence only, Lenis homepage-only pilot; reduced motion honoured; no Lottie or Three.js now.
- Media: local labelled placeholders; no fabricated footage, coordinates, testimonials, or statistics.

## Quality and process

- JavaScript/JSX and Node.js JavaScript only; no TypeScript.
- Commands on this machine use `npm.cmd`.
- Automated tests must report verbatim results; manual cross-browser/device/accessibility QA and final human signoff remain pending.
- No push, PR, deploy, purchase, production data change, or destructive operation without explicit PM approval.
- Build currently emits a large JS chunk warning; code splitting is part of the full-stack quality task.

# RentSafe Ghana Full-Stack Design Document

**Date:** 2026-11-30
**Status:** Approved by the PM on 2026-11-30. Execution is subagent-driven with a fresh reviewer after each task. PostgreSQL provisioning is deferred until Task 2; the approved walkthrough direction is a labelled nine-scene storyboard. Deployment, GitHub push/PR, purchases, production data changes, and destructive operations still require separate explicit approval.
**Supersedes:** the local-storage-only portions of `docs/superpowers/specs/2026-11-27-rentsafe-ghana-design.md` and `docs/design-decisions.md`.

## 1. Intent

Convert RentSafe Ghana from a frontend-only capstone prototype into a genuine full-stack web application while preserving the existing premium React UI as the centre of the product. The application must demonstrate HTML5, CSS3, JavaScript ES6+, ReactJS, Node.js/Express, a relational PostgreSQL database, secure authentication, role-based access control, media handling, tested APIs, and a coherent responsive design system.

The product remains an honest demonstration: no real money, real identity verification, real legal determination, or fabricated evidence. Its purpose is to show how structured inspection, landlord checks, duplicate monitoring, explainable risk scoring, and advance-policy review could support safer rental decisions in Ghana.

## 2. Sources of truth

- Visual reference: Figma file `Capstone_27` (`7h22AZXgfE1deLqpVBxDhM`).
- Screen copy: `docs/source/figma-copy-inventory.md`. Do not invent marketing claims.
- Prototype history: `docs/superpowers/plans/2026-11-27-rentsafe-ghana.md`.
- Current observed code: repository at `main`, HEAD `5f4a4a1`, clean worktree before this planning pass.
- Team names and responsibilities: section 15 of this document.

## 3. Scope

### Goals

- Premium, frontend-first experience representing roughly 70% of implementation effort: cinematic homepage, polished discovery and property detail, auth pages, About/Team page, and four role dashboards.
- Server-backed functionality representing roughly 30%: Express API, PostgreSQL persistence, session auth, password hashing, reset flow, RBAC, uploads, ownership scoping, and explainable domain workflows.
- Persistent users, properties, media references, inspections, verifications, trust/risk assessments, duplicate flags, reviews, viewing requests, saved properties, reports, notifications, handover records, and audit logs.
- Real cross-user workflows: a renter request appears to the landlord; an inspector completion appears to admin; verification changes the public property state.
- Explainable Low/Medium/High risk categories with the recorded reasons and deductions visible to users.
- Accessible responsive UI at 320, 768, 1024, and 1440 px, with `prefers-reduced-motion` honoured.
- Automated frontend/API tests, manual QA checklist, security checks, performance review, and accurate documentation.

### Non-goals

- Real payments, escrow accounts, refunds, or financial transfers.
- Real identity verification, legal advice, fraud guarantees, or law enforcement actions.
- Real email delivery until credentials are supplied; reset links may be returned only in a clearly labelled development response or logged to a local development file that is never committed.
- Real property footage, map coordinates, testimonials, or statistics unless supplied or explicitly derived from the Figma copy inventory.
- Deployment, GitHub pushes, pull requests, purchases, or production data changes without explicit approval.

### Anti-goals

- Inert buttons or role pages that do not change server state.
- Client-side role checks described as security.
- A landlord submit action that can set `verified`.
- Unlabelled simulated escrow or inspection states.
- Tailwind, TypeScript, or copied component templates that require TS conversion.

## 4. Constraints and decided choices

- **Languages:** HTML5, CSS3, JavaScript ES6+, JSX, Node.js JavaScript. No TypeScript source, config, dependency, or template requiring TS conversion.
- **Frontend:** Vite + React 19 + React Router, plain CSS design tokens, `lucide-react` icons.
- **Backend:** Node.js + Express, REST JSON API under `/api`, same-origin cookies in production, Vite proxy in development.
- **Database:** PostgreSQL with Sequelize models and reversible migrations. No ad-hoc schema edits.
- **Auth:** `bcryptjs` password hashing; server-side sessions using `express-session` + `connect-pg-simple`; `httpOnly`, `SameSite=Lax`, `Secure` in production; session regeneration on login; expiring hashed password-reset tokens.
- **Authorization:** server-enforced RBAC plus object-level ownership checks on every protected route. Client route guards are convenience only.
- **Validation:** `express-validator` at the API boundary for every mutation; allowed-list upload validation; parameterized ORM queries only.
- **Security middleware:** `helmet`, same-origin CORS with credentials, rate limits on auth and public writes, CSRF double-submit token on cookie-based unsafe methods, centralized error handler with the same error shape everywhere.
- **API state:** `@tanstack/react-query` for server data, loading, error, retry, and optimistic UI states. No domain `localStorage`.
- **UI primitives:** plain CSS components plus small accessible headless Radix primitives where native behaviour is difficult (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`, `@radix-ui/react-select`, `@radix-ui/react-tooltip`).
- **Charts:** `recharts` fed only by real API data.
- **Animation:** Motion primary; `@formkit/auto-animate` for list/form transitions; GSAP + `@gsap/react` for the cinematic homepage only; Lenis as a homepage-only pilot with `respectReducedMotion`; no Lottie without supplied JSON art; no Three.js.
- **UI resource policy:** React Bits `*-JS-CSS` variants may be adapted selectively. 21st.dev, Magic UI, Aceternity UI, Motion Primitives, and shadcn/ui are inspiration/pattern references only; do not install their TS/Tailwind registries.
- **Design tokens:** navy `#00152F`, page `#F7F9FF`, surface `#FFFFFF`, secondary text `#43474E`, input text `#121D26`, border `#C4C6CF`, badge `#E4EFFD`; Poppins Bold headings, Inter UI; card radius `8px`, pill radius `9999px`, shadow `0 1px 1px rgba(0,0,0,.05)`.
- **Policy:** the six-month advance threshold is a configurable demonstration rule, not legal advice.
- **Trust score:** base 100; advance > 6 months −30; duplicate flag −20; no inspection −20; landlord ID unchecked −15; utilities unconfirmed −10; price outlier −5; unresolved report −10; clamp 0–100; bands ≥85 Low, 60–84 Medium, <60 High. Every deduction is stored and shown with its reason.
- **Inspection checklist:** exactly `Premises match the photos`, `Utilities confirmed`, `Landlord ID checked`, `Advance within the 6-month demo policy`, `No duplicate listing found`.
- **Listing state machine:** `draft → submitted → inspection_scheduled → inspection_complete | changes_requested`; `changes_requested → resubmitted → inspection_scheduled`; `inspection_complete → verified | rejected` after admin review.
- **Walkthrough:** the existing 3-scene labelled placeholder must expand to nine labelled scenes from problem statement through final brand message. It must not be presented as finished video unless a real asset is supplied.
- **Commands:** on this Windows machine use `npm.cmd` because PowerShell blocks `npm.ps1`.

## 5. Current baseline

- Frontend-only React 19 + Vite 8 SPA with 17 test files / 59 passing tests as documented on 2026-11-29; build passes with a single ~507 kB chunk warning.
- `src/state/` and `src/services/storage.js` hold all domain state in `localStorage`.
- `src/data/seed.js` contains 15 sample properties and four demo credential pairs.
- Route table, UI primitives, role dashboards, and labelled media placeholders already exist and should be upgraded rather than discarded.
- No server, API, database, ORM, migration, environment file, upload endpoint, or HTTP client exists.
- No local PostgreSQL, `psql`, `pg_ctl`, or Docker was detected. Database provisioning is an unresolved environment decision.

## 6. Architecture

### Development

```text
Browser
  └── React SPA on Vite dev server
        └── /api/* proxied to Express
              └── Express app
                    ├── session auth + RBAC + validation + CSRF
                    ├── Sequelize models/services
                    └── PostgreSQL (local or managed, approved)
```

### Production

```text
Browser
  └── Express serves dist/ and /api/*
        ├── static SPA fallback to index.html
        ├── secure session cookie
        ├── validated REST endpoints
        └── PostgreSQL
```

One Express service is chosen to keep a single origin, simple cookies, one deployment artifact, and a manageable capstone operation. A split static-host/serverless arrangement is a viable alternative but adds cross-origin and secret-management complexity.

### Backend file structure

```text
server/
  app.js                 Express app assembly
  index.js               process entry, listen, graceful shutdown
  config/env.js          validated environment configuration
  config/database.js     Sequelize connection
  middleware/            auth, rbac, csrf, validation, errors, rate limits
  routes/                auth, properties, inspections, admin, requests,
                         reports, notifications, uploads, escrow, health
  controllers/           HTTP request/response translation only
  services/              domain logic; reusable by controllers/tests
  models/                Sequelize model definitions
  migrations/            reversible schema changes
  seeders/               sample data derived from Figma copy
  storage/               local media storage adapter
  tests/                 API and service tests
```

### Frontend file structure additions

```text
src/
  api/client.js          fetch wrapper, credentials, error normalization
  api/queries.js         query keys and reusable server-state hooks
  state/AuthProvider.jsx rewritten to hydrate from GET /api/auth/me
  state/AppDataProvider.jsx removed once all domain reads use API hooks
  components/ui/         expanded accessible design-system primitives
  components/marketing/  homepage cinematic sections
  pages/AboutPage.jsx    official nine-member team page
  features/              API-backed hooks grouped by domain
```

## 7. Frontend design

### Design-system layers

1. Tokens: colour, spacing, type, radius, shadow, motion duration, z-index.
2. Primitives: Button, Badge, Card, Field, Modal, Tabs, Select, Tooltip, Skeleton, StatusPill, Reveal.
3. Patterns: PageHeader, FilterBar, PropertyCard, TrustReport, VerificationTimeline, EmptyState, ErrorState, DataTable, NotificationList.
4. Layouts: PublicLayout, DashboardLayout, AuthLayout.
5. Pages: thin compositions of the above.

### Page upgrades

- **Home:** restrained cinematic hero, exact Figma search copy, trust strip, DB-backed counts, featured listings from the API, nine-scene labelled walkthrough with transcript and controls, verification explainer, final CTA, professional footer.
- **Browse:** URL-backed filters, server pagination/sorting, active filter chips, actionable empty state, accessible filter drawer on mobile, Motion/AutoAnimate reflow.
- **Property detail:** gallery, labelled video placeholder or supplied media, schematic map, trust report with factor deductions, duplicate audit, verification timeline, landlord card, tenant feedback, viewing request modal.
- **Auth:** real login/signup/logout/reset flows, server validation errors, loading states, accessible field errors, demo-role helper explicitly labelled as non-secure.
- **About/Team:** nine official members with preserved responsibilities, product story from the Figma copy, no invented biographies.
- **Dashboards:** quiet data-dense styling, real API data, charts, status pills, table actions, notification toasts, empty/error states.

## 8. API contract summary

Canonical rules:

- Base path `/api`.
- Plural nouns, camelCase query/response fields, UPPER_SNAKE enum values.
- Every error is `{ "error": { "code": "MACHINE_CODE", "message": "Human readable", "details": ... } }`.
- `400` malformed, `401` unauthenticated, `403` unauthorized, `404` missing, `409` conflict, `422` validation failed, `429` rate limited, `500` unexpected.
- Lists return `{ data, pagination: { page, pageSize, totalItems, totalPages } }`.
- All state-changing endpoints require CSRF header on unsafe cookie requests and are tested for role/ownership.
- Development may expose reset links only through a local, gitignored artifact; production behaviour requires explicit approval.

### Endpoint groups

| Group | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/password-reset/request`, `POST /api/auth/password-reset/:token` |
| Properties | `GET /api/properties`, `GET /api/properties/:id`, `GET /api/properties/:id/trust-report`, `GET /api/properties/:id/timeline`, `POST /api/properties`, `PATCH /api/properties/:id` |
| Saved homes | `GET /api/renter/saved`, `POST /api/renter/saved/:propertyId`, `DELETE /api/renter/saved/:propertyId` |
| Viewing requests | `POST /api/viewing-requests`, `GET /api/viewing-requests`, `PATCH /api/viewing-requests/:id/respond`, `PATCH /api/viewing-requests/:id/reschedule`, `PATCH /api/viewing-requests/:id/cancel` |
| Inspections | `GET /api/inspections`, `GET /api/inspections/:id`, `POST /api/inspections/:id/complete`, `POST /api/inspections/:id/request-changes` |
| Admin | `GET /api/admin/overview`, `GET /api/admin/duplicates`, `POST /api/admin/duplicates/:id/resolve`, `GET /api/admin/high-risk`, `POST /api/admin/high-risk/:id/resolve`, `POST /api/admin/properties/:id/verify`, `POST /api/admin/properties/:id/reject` |
| Reports | `POST /api/reports`, `GET /api/reports`, `GET /api/reports/:id`, `PATCH /api/reports/:id/status` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read` |
| Escrow simulation | `POST /api/escrow-simulations`, `GET /api/escrow-simulations/:id`, `PATCH /api/escrow-simulations/:id/walkthrough`, `PATCH /api/escrow-simulations/:id/handover` |
| Uploads | `POST /api/uploads`, `GET /api/uploads/:id` |

Full input/output contracts, status mappings, and payload examples belong in `docs/api-contract.md`.

## 9. Database design

All tables use UUID primary keys and `createdAt`/`updatedAt` timestamps unless noted.

| Table | Key fields and constraints |
|---|---|
| `users` | `email` unique, `passwordHash`, `fullName`, `phone`, `role` enum, `status` enum |
| `passwordResetTokens` | `userId` FK, `tokenHash` unique, `expiresAt`, `usedAt` |
| `properties` | `landlordId` FK, title/type/area/city/region/addressLabel, `monthlyRent`, bedrooms, bathrooms, `advanceMonths`, status enum, submitted/inspected/verified timestamps, `duplicateFlag`, `priceOutlier` |
| `mediaAssets` | optional `propertyId`/`uploaderId`, `kind` enum, `storageKey` unique, original name, MIME type, size, checksum |
| `inspections` | `propertyId` FK, `inspectorId` FK, status enum, exact five-item checklist JSON, notes, completedAt |
| `trustAssessments` | `propertyId` FK, score, band enum, factors JSON, assessedAt, optional actor |
| `duplicateFlags` | `propertyId`, optional `matchedPropertyId`, reason, evidence JSON, status enum, resolver and resolution timestamp |
| `reviews` | `propertyId`, optional `userId`, author label, rating, body, status enum |
| `viewingRequests` | `propertyId`, `renterId`, date/time, message, phone, status enum, timestamps |
| `savedProperties` | composite primary key `userId + propertyId` |
| `reports` | `reporterId`, optional `propertyId`, `caseRef` unique, issue type, description, contact email, status enum, evidence JSON |
| `notifications` | `userId`, type, title, body, `readAt` |
| `escrowSimulations` | reference, `propertyId`, `renterId`, amount, status enum, attempts, checks JSON, `idempotencyKey` unique, timestamps |
| `policySettings` | key/value rows; `advanceLimitMonths = 6` for the demo |
| `auditLogs` | actor, action, entity type/id, reason, timestamp |

Migration policy: additive and reversible first; write `up` and `down` together; seed only from the Figma copy inventory; never apply to production or production-like data without explicit approval.

## 10. Security and RBAC

| Area | Rule |
|---|---|
| Authentication | bcrypt hashing; session ID in `httpOnly` cookie; regenerate on login; fixed logout invalidation; brute-force rate limit |
| Password reset | single-use random token stored only as hash; expiry; no account enumeration in response copy |
| Authorization | role checks in middleware and ownership checks in services; admin/inspector routes deny renter/landlord; landlord can mutate only owned properties |
| Input | express-validator on every mutation; file type/size allowlist; no user-controlled storage paths or SQL interpolation |
| CSRF | double-submit token cookie/header comparison with constant-time check on unsafe methods |
| Output | consistent errors; no stack traces or secrets in responses; React escapes text by default |
| Secrets | `.env` ignored; `.env.example` documents names only; no credentials in code, docs, logs, or bundles |
| Abuse | rate limits on login, register, reset, report, viewing request, and upload endpoints |
| Audit | moderation, verification, and duplicate-resolution decisions write `auditLogs` with actor and reason |

## 11. Media

Development storage is a local directory outside `public/`, accessed only through an authenticated API route with generated storage keys. Uploads are limited to PNG/JPG/WebP photos, PDF evidence, and approved video types; 10 MB per file unless a smaller product limit is set. Original filenames are display metadata only. Production object storage is not selected; it requires PM approval and credentials. Current property photos, video tours, area maps, and walkthrough remain clearly labelled placeholders until real assets are supplied.

## 12. Animation system

- Motion: `MotionConfig reducedMotion="user"`, `useReducedMotion()`, `AnimatePresence`, layout transitions, hero reveals, form feedback, timeline/dashboard state changes.
- AutoAnimate: filter results, notification lists, validation messages, inspection checklists, table row changes; never set `disrespectUserMotionPreference`.
- GSAP + `@gsap/react`: homepage cinematic story beats only, with `gsap.matchMedia()` reduced branch and `useGSAP()` cleanup; lazy-loaded where possible.
- Lenis: homepage pilot only, `respectReducedMotion: true`, never inside dashboards or nested scroll regions.
- No Lottie or Three.js in this phase.
- Budget: prefer transform/opacity, no autoplay audio, no continuous animation on dense dashboards, lazy-load heavy modules, and verify no horizontal overflow at all four breakpoints.

## 13. Testing and quality

- Frontend: existing Vitest + React Testing Library tests extended for API loading/error/empty states, real auth flows, About/Team, nine-scene walkthrough, reduced motion, and responsive smoke.
- API: Vitest with a Node config plus `supertest`; contract tests for every endpoint group; RBAC and ownership tests on every protected mutation; validation and error-shape tests.
- Database: migration up/down verification against an approved local or staging database; seed-count and constraint checks. If no test database is available, DB-backed suites are reported as SKIPPED, never as passed.
- Security: dependency review, CSRF, rate-limit, password hashing, session cookie flags, upload allowlist, and authorization tests.
- Performance: code-split GSAP/Lenis/Recharts and heavy pages; investigate the existing >500 kB chunk warning; measure production build output.
- Human QA: `docs/qa/manual-testing-checklist.md` remains pending until executed by an authorised tester.
- Completion claims require verbatim command output and inspection, per `verification-before-completion`.

## 14. Deployment posture

Not deployed. The previous static-only recommendation is superseded. Pending approval, the intended target is a full-stack host such as Render/Railway/Fly.io or an equivalent split static + Node API arrangement with managed PostgreSQL. Requirements before any deploy: explicit approval, host/credentials, health check, migrations reviewed, environment variables configured, tests/build passing, manual QA signed off, rollback path documented, and no secrets committed.

## 15. Team and ownership

| Role | Responsibility | Member |
|---|---|---|
| Project Manager | Scope, milestones, coordination, delivery tracking, stakeholder communication; approvals | Kwaku Adu Sarfo |
| Assistant Project Manager | Supporting coordination and delivery tracking | Emmanuella Boadi Kwarteng |
| Assistant QA Engineer | Supporting test execution and bug logging | Turkson Nana |
| Front-End Developer | React implementation, routing, state, UI behaviour, integration | Ofori-Addo Roseline Adobea |
| Research and Documentation Lead | Research, documentation quality, evidence and reporting | Innocentia Dede Addobea |
| Front-End Developer | React implementation and integration | Kelvin Anaba Apodi |
| Front-End Developer | React implementation and integration | Abena Kwaduaa Boakye |
| Quality Assurance Engineer | Test planning, QA execution, regression checks, signoff coordination | Agyenim-Boateng Prince |
| UI/UX Designer | Figma alignment, visual QA, accessibility, responsive design review | Fred Kofi Apprey Zanu |

Backend, database, and security ownership is **not assigned** among the supplied responsibilities. The PM must assign these or explicitly accept agent-assisted implementation without attributing it to an unlisted member.

## 16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| No local PostgreSQL/Docker | PM decides local install or managed DB; DB-backed tests are skipped and reported honestly until available |
| Dependency permissions / lockfile guard | Use `npm.cmd` for installs; never hand-edit `package-lock.json`; ask if blocked |
| Scope size | Frontend-first tasks each produce a testable deliverable; backend follows in reviewable slices |
| Large bundle | Code-split heavy libraries and pages; measure build after each animation addition |
| Asset absence | Keep honest labels and transcript; do not present storyboard scenes as final video |
| Human signoff | Track as pending; never claim completed QA or final approval |
| GitHub/MCP auth failures | Do not push or open PRs; use local commits only until access and approval are confirmed |

## 17. Approval gates

1. PM approves this full-stack spec and the implementation plan.
2. PM approves dependency installation and confirms the environment/database source.
3. PM assigns backend/database/security ownership or records agent-assisted work.
4. PM approves the nine-scene walkthrough direction (labelled storyboard vs supplied video asset).
5. PM approves host, media storage, and deployment separately; no deploy occurs by default.

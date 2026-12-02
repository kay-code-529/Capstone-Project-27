# RentSafe Ghana Full-Stack Implementation Plan

> **For agentic workers:** REQUIRED: Implement this plan task-by-task using OpenCode subagents (the `general` agent) or directly in the current session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the existing RentSafe Ghana prototype into a working frontend-first full-stack React/Express/PostgreSQL application with real sessions, RBAC, persistent workflows, premium responsive UI, explainable risk, and verified documentation.

**Architecture:** One Express service will serve a REST API under `/api` and the built Vite SPA from `dist/` in production; Vite proxies `/api` in development. PostgreSQL is accessed through Sequelize models and reversible migrations. The existing React UI is upgraded in place with a design system, React Query server state, accessible primitives, and a coherent Motion/GSAP/Lenis/AutoAnimate layer.

**Tech Stack:** HTML5, CSS3, JavaScript ES6+/JSX, React 19, React Router 7, Vite 8, Node.js 24, Express, Sequelize, PostgreSQL, express-session, connect-pg-simple, bcryptjs, helmet, cors, express-rate-limit, express-validator, multer, dotenv, @tanstack/react-query, Radix UI JS primitives, recharts, lucide-react, Motion, GSAP, Lenis, AutoAnimate, Vitest, React Testing Library, Supertest. Invoke npm as `npm.cmd` on this Windows machine.

**Spec:** `docs/superpowers/specs/2026-11-30-rentsafe-fullstack-design.md` and `docs/source/figma-copy-inventory.md`.

## Global Constraints

- JavaScript ES6+/JSX and Node.js JavaScript only. No TypeScript source, config, dependency, or template requiring TS conversion.
- HTML5 semantic structure, CSS3 visual presentation, JavaScript logic/state; ReactJS is the UI library.
- Exact Figma tokens: navy `#00152F`, page `#F7F9FF`, surface `#FFFFFF`, secondary text `#43474E`, input text `#121D26`, border `#C4C6CF`, badge `#E4EFFD`; Poppins Bold display, Inter UI; card radius `8px`, pill radius `9999px`, shadow `0 1px 1px rgba(0,0,0,.05)`.
- Responsive verification widths: 320, 768, 1024, 1440 px. Respect `prefers-reduced-motion`.
- Screen copy comes from `docs/source/figma-copy-inventory.md`; do not invent marketing claims.
- Six-month advance threshold is a configurable **demonstration** rule, never legal advice.
- Trust score: base 100; advance > 6 months −30, duplicate flag −20, no inspection −20, landlord ID unchecked −15, utilities unconfirmed −10, price outlier −5, unresolved report −10; clamp 0–100; bands ≥85 Low, 60–84 Medium, <60 High; every deduction has a visible reason.
- Inspection checklist has exactly five items: `Premises match the photos`, `Utilities confirmed`, `Landlord ID checked`, `Advance within the 6-month demo policy`, `No duplicate listing found`.
- Listing state machine: `draft → submitted → inspection_scheduled → inspection_complete | changes_requested`; `changes_requested → resubmitted → inspection_scheduled`; `inspection_complete → verified | rejected` after admin review.
- No real payments, escrow, identity verification, legal determinations, testimonials, statistics, or map coordinates.
- Do not install Tailwind, TypeScript, shadcn CLI output, Magic UI, Aceternity UI, or Motion Primitives. Adapt only React Bits `*-JS-CSS` variants when justified.
- No domain `localStorage`; `src/services/storage.js` is removed or reduced to a migration shim after API state is live.
- All protected API routes enforce authentication, role, and object ownership on the server; React route guards are convenience only.
- No push, PR, deployment, purchase, production data change, or destructive command without explicit PM approval. Local commits are allowed.
- Commands on this machine use `npm.cmd`. Report failures verbatim; never claim a test passed without output.

## Review Focus

The following failure modes are the most likely to damage trust. Each is pinned by a test in the named task.

1. A renter/landlord calling an admin or inspector mutation must get `403` and must not change verification state — test in Task 3 and Task 5.
2. A landlord must not read or mutate another landlord's property — test in Task 4.
3. A viewing request with a past date or incomplete Ghana phone must return `422` with field details and must not be stored — test in Task 5.
4. A retried escrow simulation with the same idempotency key must not create a second hold — test in Task 6.
5. Zero-result filters, API errors, loading states, and reduced-motion preference must produce usable UI and no horizontal overflow at 320/768/1024/1440 — tests in Tasks 7, 9, 10, and 12.

## File Structure

- `shared/` — pure policy, trust scoring, and state-machine modules imported by frontend and server.
- `server/config/` — validated env and Sequelize connection.
- `server/middleware/` — auth, RBAC, CSRF, validation, rate limits, errors.
- `server/routes/`, `server/controllers/`, `server/services/`, `server/models/` — one responsibility each.
- `server/migrations/`, `server/seeders/` — reversible schema and sample data.
- `server/storage/` — local media adapter with generated storage keys.
- `server/tests/` — Node/Vitest API and service tests.
- `src/api/` — fetch client, query keys, domain hooks.
- `src/state/` — API-backed auth session only; demo reducer removed after Task 11.
- `src/components/ui/` — design-system primitives.
- `src/components/marketing/` — cinematic homepage sections.
- `src/features/` — API-backed hooks grouped by domain.
- `src/pages/AboutPage.jsx` — official team page.
- `docs/api-contract.md` — canonical endpoint contract.

---

### Task 1: Full-stack tooling, environment contract, and health endpoint

**Files:**
- Modify: `package.json`, `vite.config.js`, `README.md`, `.gitignore`
- Create: `.env.example`, `vitest.server.config.js`, `server/config/env.js`, `server/config/database.js`, `server/app.js`, `server/index.js`, `server/routes/health.js`, `server/tests/health.test.js`, `src/api/client.js`, `src/api/client.test.js`, `docs/api-contract.md`

**Interfaces:**
- Consumes: existing Vite/Vitest setup and `npm.cmd` convention.
- Produces:
  - `createApp()` from `server/app.js` → configured Express app without calling `listen()`.
  - `apiFetch(path, options)` from `src/api/client.js` → parsed JSON; throws `ApiError { code, message, status, details }`.
  - `GET /api/health` → `{ status: 'ok', database: 'ok'|'unavailable' }`.

- [ ] **Step 1: Install approved dependencies via `npm.cmd` only after PM approval**

```bash
npm.cmd install express pg sequelize sequelize-cli express-session connect-pg-simple bcryptjs helmet cors express-rate-limit express-validator multer dotenv @tanstack/react-query @formkit/auto-animate gsap @gsap/react lenis recharts @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-tabs @radix-ui/react-select @radix-ui/react-tooltip
npm.cmd install -D supertest
```

Expected: `package.json` contains no TypeScript packages; `package-lock.json` is changed only by npm.

- [ ] **Step 2: Add scripts and env example**

Set scripts: `dev` → `concurrently -k "npm.cmd run dev:web" "npm.cmd run dev:api"`, `dev:web` → `vite`, `dev:api` → `node --watch server/index.js`, `build` → `vite build`, `start` → `node server/index.js`, `test` → `vitest`, `test:api` → `vitest run --config vitest.server.config.js`, `coverage` → existing coverage script. Add `.env.example` with `PORT`, `DATABASE_URL`, `TEST_DATABASE_URL`, `SESSION_SECRET`, `NODE_ENV`, `CLIENT_ORIGIN`; no values.

- [ ] **Step 3: Write failing tests**

`server/tests/health.test.js` asserts `GET /api/health` returns 200 and `{ status: 'ok' }` using Supertest.
`src/api/client.test.js` asserts `apiFetch('/api/health')` calls `fetch` with `credentials: 'include'` and that a `{ error: ... }` payload throws `ApiError` with the server code.

- [ ] **Step 4: Run tests to verify they fail**

Run: `npm.cmd run test:api` then `npm.cmd test -- --run src/api/client.test.js`
Expected: FAIL because modules do not exist.

- [ ] **Step 5: Implement configuration, app assembly, health route, and API client**

Validate required env at startup with a clear error; configure Sequelize from `DATABASE_URL` but let health degrade to `database: 'unavailable'` without crashing in development. Apply `helmet`, credentials CORS limited to `CLIENT_ORIGIN`, JSON body parsing, `/api` router, and central error handler. Keep Vite proxy `/api` → `http://localhost:3000` in `vite.config.js`.

- [ ] **Step 6: Run tests and build**

Run: `npm.cmd run test:api`, `npm.cmd test -- --run`, `npm.cmd run build`
Expected: new tests PASS; existing 17/59 remain PASS; build exits 0.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vite.config.js .env.example vitest.server.config.js server src/api docs/api-contract.md README.md
git commit -m "feat: add full-stack tooling, health endpoint, and API client"
```

---

### Task 2: Shared policy/truth modules, database models, migrations, and seeders

**Files:**
- Create: `shared/policy.js`, `shared/trust.js`, `shared/listingStates.js`, `shared/*.test.js`, `server/models/*.js`, `server/migrations/*-initial.js`, `server/seeders/*-demo.js`, `server/tests/schema.test.js`
- Modify: `src/utils/propertyUtils.js`, `docs/design-decisions.md`

**Interfaces:**
- Consumes: Sequelize connection from Task 1.
- Produces:
  - `ADVANCE_LIMIT_MONTHS = 6`.
  - `calculateTrust(property)` → `{ score, band, factors: [{ label, deduction, detail }] }`.
  - `transitionListing(currentState, nextState, actorRole)` → boolean.
  - Sequelize models named `User`, `PasswordResetToken`, `Property`, `MediaAsset`, `Inspection`, `TrustAssessment`, `DuplicateFlag`, `Review`, `ViewingRequest`, `SavedProperty`, `Report`, `Notification`, `EscrowSimulation`, `PolicySetting`, `AuditLog`.

- [ ] **Step 1: Write failing shared tests**

Assert: a clean listing scores 100 Low; 24-month advance deducts 30; duplicate + missing inspection + report scores 40 High; every factor has a non-empty reason; inspector cannot set `verified`; admin cannot set `inspection_complete`; landlord cannot set either.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run shared`
Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement shared modules and re-export from `src/utils/propertyUtils.js`**

Move the existing deduction formula verbatim into `shared/trust.js`; keep the old export name `calculateTrustScore` as an alias so current tests continue to pass.

- [ ] **Step 4: Implement reversible initial migration and seeder**

Create all tables from the spec with UUID keys, enums, foreign keys, unique indexes, and timestamps. Seeder data must use only copy from `docs/source/figma-copy-inventory.md`; mark it as sample data. Write `down` for every migration. Do not apply to any production or production-like database.

- [ ] **Step 5: Verify**

Run: `npm.cmd test -- --run shared`, `npm.cmd test -- --run src/utils/propertyUtils.test.js`
Expected: PASS. If `TEST_DATABASE_URL` is absent, `server/tests/schema.test.js` must report SKIPPED, not PASS.

- [ ] **Step 6: Commit**

```bash
git add shared server/models server/migrations server/seeders src/utils/propertyUtils.js docs/design-decisions.md
git commit -m "feat: add shared policy, schema, migrations, and seed data"
```

---

### Task 3: Authentication, session security, CSRF, validation, and RBAC

**Files:**
- Create: `server/middleware/auth.js`, `server/middleware/rbac.js`, `server/middleware/csrf.js`, `server/middleware/validate.js`, `server/middleware/errors.js`, `server/middleware/rateLimit.js`, `server/services/authService.js`, `server/controllers/authController.js`, `server/routes/auth.js`, `server/tests/auth.test.js`
- Modify: `server/app.js`, `docs/api-contract.md`

**Interfaces:**
- Consumes: models from Task 2 and `createApp()` from Task 1.
- Produces:
  - `requireAuth`, `requireRole(...roles)`, `requireSelfOrRole(paramName, ...roles)` middleware.
  - `csrfProtect`, `asyncHandler`, `sendApiError`, `validationRules(name)`.
  - Auth endpoints from the spec; `GET /api/auth/me` → `{ user }` or 401.

- [ ] **Step 1: Write failing auth/security tests**

Assert: duplicate register returns 409 `EMAIL_IN_USE`; password is hashed with bcrypt; login sets `HttpOnly` session cookie; unauthenticated `/api/auth/me` returns 401; renter calling admin overview returns 403; unsafe POST without matching CSRF token returns 403; password reset token is single-use and expired tokens return 410 `RESET_EXPIRED`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd run test:api server/tests/auth.test.js`
Expected: FAIL because auth routes do not exist.

- [ ] **Step 3: Implement auth and middleware**

Use `express-session` with `connect-pg-simple`, regenerate session on successful login, hash with `bcryptjs`, store reset token hashes only, and use `crypto.timingSafeEqual` for CSRF comparison. Never include account-existence details in reset responses.

- [ ] **Step 4: Add all auth endpoints and document them**

Implement register, login, logout, me, reset request, and reset confirm. Add request/response examples and status codes to `docs/api-contract.md`.

- [ ] **Step 5: Run tests**

Run: `npm.cmd run test:api server/tests/auth.test.js`
Expected: PASS with every assertion above.

- [ ] **Step 6: Commit**

```bash
git add server docs/api-contract.md
git commit -m "feat: add secure sessions, RBAC, CSRF, and password reset"
```

---

### Task 4: Property, trust, and public discovery API

**Files:**
- Create: `server/services/propertyService.js`, `server/services/trustService.js`, `server/controllers/propertyController.js`, `server/routes/properties.js`, `server/tests/properties.test.js`
- Modify: `server/app.js`, `docs/api-contract.md`

**Interfaces:**
- Consumes: `calculateTrust` from Task 2 and auth middleware from Task 3.
- Produces:
  - `listProperties(filters, pagination)` → `{ data, pagination }`.
  - `getPropertyDetail(id)`, `getTrustReport(id)`, `getTimeline(id)`.
  - `createProperty(ownerId, input)`, `updateProperty(actor, id, input)` with ownership checks.

- [ ] **Step 1: Write failing property API tests**

Assert: `GET /api/properties` paginates and filters; `GET /api/properties/:id/trust-report` factors sum to the score; `PATCH /api/properties/:id` by a non-owner landlord returns 403; public detail never includes landlord ID number or password fields; a landlord cannot set `status: 'verified'`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd run test:api server/tests/properties.test.js`
Expected: FAIL because routes do not exist.

- [ ] **Step 3: Implement services, controllers, and routes**

Persist a `TrustAssessment` on each relevant property mutation; derive public score from the latest assessment. Return only public-safe fields. Apply `transitionListing` before accepting any status change.

- [ ] **Step 4: Run tests**

Run: `npm.cmd run test:api server/tests/properties.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server docs/api-contract.md
git commit -m "feat: add property discovery and explainable trust API"
```

---

### Task 5: Viewing, inspection, verification, duplicate, and reporting APIs

**Files:**
- Create: `server/services/workflowService.js`, `server/controllers/workflowController.js`, `server/routes/viewingRequests.js`, `server/routes/inspections.js`, `server/routes/admin.js`, `server/routes/reports.js`, `server/tests/workflows.test.js`
- Modify: `server/app.js`, `docs/api-contract.md`

**Interfaces:**
- Consumes: property service from Task 4, RBAC from Task 3, shared state machine from Task 2.
- Produces:
  - `createViewingRequest(renterId, input)`; `respondToRequest(landlordId, id, action)`; `rescheduleRequest(renterId, id, input)`; `cancelRequest(renterId, id)`.
  - `completeInspection(inspectorId, id, input)`; `requestInspectionChanges(inspectorId, id, input)`.
  - `verifyProperty(adminId, id, reason)`, `rejectProperty(adminId, id, reason)`, `resolveDuplicate(adminId, id, decision, reason)`.
  - `submitReport(reporterId, input)`, `updateReportStatus(adminId, id, status)`.

- [ ] **Step 1: Write failing workflow tests**

Assert: past viewing date and phone `024555` return 422 with both field details; valid request persists and is visible to owning landlord; landlord A cannot respond to landlord B's request; inspector approval with fewer than five checks or empty notes returns 422; landlord cannot call verify; admin verify before completed inspection returns 409; duplicate resolution without reason returns 422; report status change by non-admin returns 403.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd run test:api server/tests/workflows.test.js`
Expected: FAIL because routes do not exist.

- [ ] **Step 3: Implement workflows and audit logging**

Use transactions for multi-table changes. Every admin/inspector decision writes an `AuditLog` with actor, action, entity, and reason. Recompute `TrustAssessment` after inspection, report, or duplicate changes.

- [ ] **Step 4: Run tests**

Run: `npm.cmd run test:api server/tests/workflows.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server docs/api-contract.md
git commit -m "feat: add viewing, inspection, moderation, and report workflows"
```

---

### Task 6: Uploads, notifications, saved homes, and escrow simulation APIs

**Files:**
- Create: `server/storage/localStorage.js`, `server/services/mediaService.js`, `server/services/notificationService.js`, `server/services/escrowService.js`, `server/controllers/mediaController.js`, `server/controllers/escrowController.js`, `server/routes/uploads.js`, `server/routes/notifications.js`, `server/routes/renter.js`, `server/routes/escrow.js`, `server/tests/support.test.js`
- Modify: `server/app.js`, `docs/api-contract.md`

**Interfaces:**
- Consumes: `multer`, models from Task 2, auth from Task 3.
- Produces:
  - `storeUpload(file, kind, uploaderId)` → public-safe media record.
  - `saveProperty(userId, propertyId)`, `unsaveProperty(userId, propertyId)`, `listSavedProperties(userId)`.
  - `createEscrowSimulation(renterId, propertyId, idempotencyKey)`, `updateWalkthrough(renterId, id, checks)`, `confirmHandover(renterId, id)`.
  - `listNotifications(userId)`, `markNotificationRead(userId, id)`.

- [ ] **Step 1: Write failing support tests**

Assert: executable file upload returns 415; 11 MB upload returns 413; saved property is idempotent and scoped to user; user A cannot read user B's notifications; same idempotency key with same payload replays one simulation; same key with different payload returns 422 `IDEMPOTENCY_KEY_REUSED`; failed simulation does not create a successful hold.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd run test:api server/tests/support.test.js`
Expected: FAIL because routes do not exist.

- [ ] **Step 3: Implement adapters and routes**

Generate storage keys with `crypto.randomUUID()` plus a validated extension; store outside `public/`; stream only through authenticated routes. Claim idempotency keys with a unique DB constraint, not a read-then-write check.

- [ ] **Step 4: Run tests**

Run: `npm.cmd run test:api server/tests/support.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server docs/api-contract.md
git commit -m "feat: add uploads, notifications, saved homes, and escrow simulation"
```

---

### Task 7: Expanded design system and accessible primitives

**Files:**
- Modify: `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/components.css`, `src/styles/layout.css`, `src/components/ui/Button.jsx`, `src/components/ui/Field.jsx`, `src/components/ui/Modal.jsx`, `src/components/ui/StatusPill.jsx`, `src/components/ui/ui.test.jsx`
- Create: `src/components/ui/Tabs.jsx`, `src/components/ui/Select.jsx`, `src/components/ui/Tooltip.jsx`, `src/components/ui/EmptyState.jsx`, `src/components/ui/ErrorState.jsx`, `src/components/ui/DataTable.jsx`, `src/components/layout/AuthLayout.jsx`

**Interfaces:**
- Consumes: exact tokens from Global Constraints.
- Produces:
  - `<Button variant="primary|secondary|ghost|danger" size="sm|md|lg" loading>` with `aria-busy`.
  - `<Field label error describedBy>` with labelled control and `role="alert"` error.
  - `<Modal open onClose title>` using Radix Dialog, focus return, and Escape close.
  - `<EmptyState title body action>`, `<ErrorState title body retry>`, `<DataTable columns rows emptyMessage>`.

- [ ] **Step 1: Extend failing UI tests**

Assert: loading Button has `aria-busy="true"` and is disabled; Field error is linked with `aria-describedby`; Modal closes on Escape and returns focus to trigger; EmptyState renders action; DataTable renders empty message for zero rows.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/components/ui`
Expected: FAIL for new assertions.

- [ ] **Step 3: Expand tokens and primitives**

Add spacing, type, motion-duration, z-index, and semantic state tokens while preserving every confirmed Figma token value. Wrap Radix primitives in project-styled `.jsx` components only; do not add Tailwind or TS.

- [ ] **Step 4: Run tests and build**

Run: `npm.cmd test -- --run src/components/ui` then `npm.cmd run build`
Expected: PASS; build exits 0.

- [ ] **Step 5: Commit**

```bash
git add src
git commit -m "feat: expand accessible design system primitives"
```

---

### Task 8: API-backed auth session, route guards, and About/Team page

**Files:**
- Modify: `src/state/AuthProvider.jsx`, `src/components/layout/RoleRoute.jsx`, `src/components/auth/DemoRoleSwitcher.jsx`, `src/pages/auth/LoginPage.jsx`, `src/pages/auth/SignupPage.jsx`, `src/pages/auth/ForgotPasswordPage.jsx`, `src/pages/auth/ResetPasswordPage.jsx`, `src/App.jsx`, `src/state/AuthProvider.test.jsx`, `src/pages/auth/*.test.jsx`
- Create: `src/pages/AboutPage.jsx`, `src/pages/AboutPage.test.jsx`, `src/features/auth/useAuth.js`

**Interfaces:**
- Consumes: `apiFetch` from Task 1 and auth endpoints from Task 3.
- Produces: `useAuth()` → `{ user, status, login, logout, register, requestReset, resetPassword }`; route table includes `/about`.

- [ ] **Step 1: Write failing tests**

Assert: app shows a loading session state before `/api/auth/me` resolves; login posts credentials and stores only the returned user in memory; logout clears user and redirects; `RoleRoute allow={['admin']}` blocks a renter; AboutPage renders all nine official members and no invented biography text.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/state/AuthProvider.test.jsx src/pages/auth src/pages/AboutPage.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Replace demo auth with API auth**

Use `react-query` mutations, display server validation codes in `Field` errors, and keep the demo role switcher only as a credential prefill labelled as non-secure.

- [ ] **Step 4: Add About/Team page**

Use the nine names and responsibilities from the spec verbatim. Mark backend/database/security ownership as `PM to assign` rather than attributing it to a team member.

- [ ] **Step 5: Run tests**

Run: `npm.cmd test -- --run src/state/AuthProvider.test.jsx src/pages/auth src/pages/AboutPage.test.jsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src
git commit -m "feat: connect auth UI to sessions and add About page"
```

---

### Task 9: Premium homepage and nine-scene cinematic walkthrough

**Files:**
- Modify: `src/pages/HomePage.jsx`, `src/pages/HomePage.test.jsx`, `src/components/media/WalkthroughPlayer.jsx`, `src/components/media/WalkthroughPlayer.test.jsx`, `src/styles/pages.css`, `src/styles/motion.css`
- Create: `src/components/marketing/Hero.jsx`, `src/components/marketing/TrustStrip.jsx`, `src/components/marketing/VerificationStory.jsx`, `src/components/marketing/FinalCta.jsx`, `src/features/properties/usePublicProperties.js`

**Interfaces:**
- Consumes: `apiFetch`, design primitives, property list endpoint from Task 4.
- Produces: `WalkthroughPlayer` with nine scenes, captions, transcript, play/pause/replay, keyboard control, and reduced-motion fallback; `Hero` search submits to `/browse` with URL params.

- [ ] **Step 1: Write failing homepage/walkthrough tests**

Assert: nine scenes exist; scene 1 states the rental-fraud problem; scene 9 ends with `A verified rental platform prototype. Sample data for a student project.`; play/pause/replay controls update the scene; transcript contains all nine captions; reduced motion does not auto-advance; featured cards come from API data and show a skeleton while loading.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/pages/HomePage.test.jsx src/components/media/WalkthroughPlayer.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Implement homepage sections and walkthrough**

Use exact Figma search/trust copy. Load GSAP/Lenis lazily only for this page; keep all effects behind reduced-motion checks; label the walkthrough as a demonstration storyboard, not finished video.

- [ ] **Step 4: Verify tests and browser smoke**

Run: `npm.cmd test -- --run src/pages/HomePage.test.jsx src/components/media/WalkthroughPlayer.test.jsx` then start the dev server and inspect at 320/768/1024/1440 with browser tooling. Expected: PASS; no console errors; no horizontal overflow.

- [ ] **Step 5: Commit**

```bash
git add src
git commit -m "feat: upgrade homepage with cinematic nine-scene walkthrough"
```

---

### Task 10: API-backed discovery and property detail

**Files:**
- Modify: `src/pages/BrowsePage.jsx`, `src/pages/BrowsePage.test.jsx`, `src/pages/PropertyDetailPage.jsx`, `src/pages/PropertyDetailPage.test.jsx`, `src/components/properties/FilterPanel.jsx`, `src/components/properties/PropertyGallery.jsx`, `src/components/properties/TrustReport.jsx`, `src/components/properties/ViewingRequestModal.jsx`, `src/styles/pages.css`
- Create: `src/features/properties/useProperties.js`, `src/features/properties/usePropertyDetail.js`, `src/features/viewingRequests/useViewingRequest.js`

**Interfaces:**
- Consumes: property endpoints from Task 4 and viewing endpoint from Task 5.
- Produces: typed-by-convention hooks that return `{ data, isLoading, isError, error, refetch }`; URL filter state; viewing mutation.

- [ ] **Step 1: Write failing discovery tests**

Assert: URL filters map to API query params; zero results render `No homes match yet`; failed fetch renders ErrorState with retry; trust report lists deductions with reasons; viewing modal blocks past date and phone `024555`; video, map, and walkthrough placeholders remain visibly labelled.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/pages/BrowsePage.test.jsx src/pages/PropertyDetailPage.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Replace client filtering with API queries**

Keep URL as the source of truth for filters and pagination. Use Motion/AutoAnimate for result reflow and modal transitions, not for data correctness.

- [ ] **Step 4: Run tests and browser smoke**

Run: `npm.cmd test -- --run src/pages/BrowsePage.test.jsx src/pages/PropertyDetailPage.test.jsx`; inspect browse and detail at four widths. Expected: PASS; no console errors; no overflow.

- [ ] **Step 5: Commit**

```bash
git add src
git commit -m "feat: connect discovery and property detail to APIs"
```

---

### Task 11: Four role dashboards connected to real workflows

**Files:**
- Modify: `src/pages/renter/*.jsx`, `src/pages/landlord/*.jsx`, `src/pages/inspector/*.jsx`, `src/pages/admin/*.jsx`, matching `*.test.jsx`, `src/components/layout/DashboardLayout.jsx`
- Create: `src/features/renter/*.js`, `src/features/landlord/*.js`, `src/features/inspector/*.js`, `src/features/admin/*.js`

**Interfaces:**
- Consumes: workflows from Task 5 and support APIs from Task 6.
- Produces: API-backed hooks for each dashboard; no direct reducer dispatch for domain state.

- [ ] **Step 1: Write failing dashboard tests**

Assert: renter requests show server statuses and empty state; landlord form requires four photos and valid advance, submits through API, and lists only owned properties; inspector checklist blocks approval with fewer than five checks or empty notes; admin overview counts come from API; admin charts render real values; no dashboard exposes another role's action.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/pages/renter src/pages/landlord src/pages/inspector src/pages/admin`
Expected: FAIL.

- [ ] **Step 3: Connect dashboards and remove remaining reducer dependencies**

Use `useQuery` for reads and `useMutation` for actions; invalidate relevant query keys after success; show explicit pending/error UI. Delete `src/state/AppDataProvider.jsx` and `src/state/reducer.js` only after no imports remain.

- [ ] **Step 4: Run tests and browser smoke**

Run: `npm.cmd test -- --run src/pages/renter src/pages/landlord src/pages/inspector src/pages/admin`; inspect all four dashboards at 320/768/1024/1440. Expected: PASS; no overflow.

- [ ] **Step 5: Commit**

```bash
git add src
git commit -m "feat: connect role dashboards to persistent workflows"
```

---

### Task 12: Animation integration, performance, security pass, QA evidence, and docs

**Files:**
- Modify: `src/main.jsx`, `src/App.jsx`, `src/styles/motion.css`, `package.json`, `docs/testing-report.md`, `docs/qa/bug-log.md`, `docs/qa/manual-testing-checklist.md`, `docs/architecture.md`, `docs/ui-design-system.md`, `docs/ui-library-comparison.md`, `docs/animation-system.md`, `docs/technology-decisions.md`, `docs/deployment.md`, `docs/team-roles.md`, `docs/milestones.md`, `README.md`
- Create: `src/components/motion/AppMotionProvider.jsx`, `src/components/motion/PageTransition.jsx`

**Interfaces:**
- Consumes: all previous tasks.
- Produces: `AppMotionProvider` with `MotionConfig reducedMotion="user"`; route transitions; verified build and test evidence.

- [ ] **Step 1: Write failing integration tests**

Assert: app roots contain `MotionConfig`; reduced-motion media query disables transform animations; route change preserves landmarks; no component reads domain `localStorage`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test -- --run src/App.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Add motion provider, route transitions, and code splitting**

Lazy-load GSAP/Lenis/Recharts and heavy routes. Keep AutoAnimate defaults. Do not add Lottie or Three.js. Investigate the >500 kB chunk warning and record the measured result honestly.

- [ ] **Step 4: Run complete verification**

Run each command separately:
```bash
npm.cmd test -- --run
npm.cmd run test:api
npm.cmd run coverage
npm.cmd run build
```
Expected: frontend and API suites PASS; DB-backed skips are reported as SKIPPED; build exits 0. Record exact counts, percentages, chunk sizes, and warnings in `docs/testing-report.md` and `docs/qa/bug-log.md`.

- [ ] **Step 5: Security and dependency review**

Review trust boundaries from `docs/architecture.md`: auth, RBAC, ownership, validation, CSRF, rate limits, upload allowlist, secrets, error output, and dependency licenses. Report findings with file/line and smallest fix; do not claim a clean audit without evidence.

- [ ] **Step 6: Update docs and mark human QA as pending**

Fill team roles with the nine official names; keep backend/database/security ownership as PM-to-assign. Revise deployment doc for full-stack hosting but do not deploy. Keep manual cross-browser/device/accessibility QA and final signoff explicitly pending.

- [ ] **Step 7: Commit documentation and final verification evidence**

```bash
git add .
git commit -m "docs: verify full-stack implementation and update QA evidence"
```

## Self-Review

- Spec coverage: every section of the design spec has an owning task: tooling/architecture (1), shared policy/database (2), security/auth (3), property/trust (4), workflows (5), support APIs (6), design system (7), auth UI/team (8), homepage (9), discovery (10), dashboards (11), quality/docs (12).
- Step scan: each task ends with a runnable command and an expected result; test steps name exact assertions.
- Type consistency: names `apiFetch`, `calculateTrust`, `transitionListing`, `requireAuth`, `requireRole`, `useAuth`, `listProperties`, `createViewingRequest`, `completeInspection`, `verifyProperty`, `createEscrowSimulation`, and `AppMotionProvider` are used consistently across Interfaces blocks.
- Review Focus: each of the five listed failure modes is pinned by tests in Tasks 3–7, 9, 10, and 12.
- Proportion: code bodies are intentionally absent; tests, signatures, files, and exact values carry the decisions.

## Approval record

The PM approved this plan on 2026-11-30 and selected:

- **Execution:** subagent-driven. A fresh general agent implements each task; a fresh reviewer checks it before the next task starts; finish with a whole-branch review.
- **Dependencies:** installation approved.
- **Database:** defer provisioning until Task 2. DB-backed suites report `SKIPPED` when `TEST_DATABASE_URL` is unavailable; never report them as passed.
- **Walkthrough:** labelled nine-scene storyboard with captions, transcript, controls, and reduced-motion fallback. Do not present it as finished video.

Backend/database/security ownership remains `PM to assign` in `docs/team-roles.md`. Deployment, GitHub push/PR, purchases, production data changes, and destructive operations still require separate explicit approval.

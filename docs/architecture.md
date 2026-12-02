# RentSafe Ghana Architecture

**Status:** Implemented in code and covered by automated tests; not yet run against PostgreSQL. It follows `docs/superpowers/plans/2026-11-30-rentsafe-fullstack.md`.

## System context

```text
Developer/browser
  ├── Vite dev server (React SPA)
  │     └── /api/* proxy → Express on port 3000
  └── Production browser
        └── Express serves dist/ + /api/* from one origin
              └── PostgreSQL
```

The application has one Express process in this phase. This keeps cookies same-origin, avoids split-origin CORS complexity, and produces one deployment artifact. A split static/Serverless arrangement remains possible but is not chosen.

## Frontend layers

| Layer | Responsibility | Key paths |
|---|---|---|
| Entry/composition | Mount React, providers, routes | `src/main.jsx`, `src/App.jsx` |
| API | Fetch wrapper, query keys, domain hooks | `src/api/`, `src/features/` |
| Session | API-backed auth state and route guards | `src/state/AuthProvider.jsx`, `src/components/layout/RoleRoute.jsx` |
| Design system | Tokens, primitives, patterns | `src/styles/`, `src/components/ui/` |
| Feature UI | Public pages and role dashboards | `src/pages/`, `src/components/properties/` |
| Motion | Reduced-motion provider and page transitions | `src/components/motion/` |

React owns presentation and interaction only. Authorization, validation, persistence, and domain transitions live on the server.

## Backend layers

| Layer | Responsibility | Key paths |
|---|---|---|
| Config | Environment validation and Sequelize connection | `server/config/` |
| Middleware | Session, RBAC, CSRF, validation, rate limits, errors | `server/middleware/` |
| Routes | URL mapping and middleware composition | `server/routes/` |
| Controllers | HTTP request/response translation | `server/controllers/` |
| Services | Domain rules and transactions | `server/services/` |
| Models/migrations | Persistence schema and reversible changes | `server/models/`, `server/migrations/` |
| Storage | Generated media keys and local disk adapter | `server/storage/` |
| Tests | Contract, service, and security tests | `server/tests/` |

Controllers never contain business rules. Services are the reusable boundary for tests and future job processing.

## Shared code

`shared/` holds pure JavaScript modules imported by both sides:

- `policy.js` — `ADVANCE_LIMIT_MONTHS = 6`.
- `trust.js` — `calculateTrust(property)` and factor explanations.
- `listingStates.js` — `transitionListing(currentState, nextState, actorRole)`.

No TypeScript and no build-step conversion are involved.

## Authentication and authorization flow

1. `POST /api/auth/register` validates input, hashes password with bcrypt, creates a `renter` or `landlord` user.
2. `POST /api/auth/login` verifies password, regenerates session, sets `HttpOnly` + `SameSite=Lax` cookie (`Secure` in production).
3. `GET /api/auth/me` hydrates the React session; `RoleRoute` uses it only for UI convenience.
4. Every protected API route runs `requireAuth`, `requireRole(...)`, and where needed `requireSelfOrRole(...)`.
5. Unsafe cookie-based methods require a double-submit CSRF token header.
6. Password reset tokens are random, hashed at rest, single-use, and expiring.

## Data flow example: viewing request

```text
Renter form → POST /api/viewing-requests
  → express-validator → requireAuth + renter role
  → workflowService.createViewingRequest()
  → ViewingRequest row + Notification for landlord
  → React Query invalidation → landlord dashboard shows request
```

The same pattern applies to inspection completion, admin verification, reports, and escrow simulation.

## Database domains

`users`, `passwordResetTokens`, `properties`, `mediaAssets`, `inspections`, `trustAssessments`, `duplicateFlags`, `reviews`, `viewingRequests`, `savedProperties`, `reports`, `notifications`, `escrowSimulations`, `policySettings`, `auditLogs`.

See the design spec section 9 for key fields and constraints. All schema changes use reversible Sequelize migrations; no manual production edits.

## Trust boundaries

| Boundary | Controls |
|---|---|
| Public → API | Rate limits, validation, no sensitive fields in responses |
| Browser → protected API | Session cookie, CSRF token, role/ownership middleware |
| Upload → storage | MIME/extension allowlist, 10 MB limit, generated storage key, no path traversal |
| API → database | Parameterized ORM queries and transactions |
| Admin/inspector actions | Server role checks, required reasons, audit log |
| Frontend rendering | React escaping, no raw HTML from API/Markdown |

## Deployment posture

Not deployed. Approved target options are a full-stack host with managed PostgreSQL (Render/Railway/Fly.io) or an equivalent split static + Node API arrangement. Health checks, migrations, environment variables, backup/rollback, and manual QA must be confirmed before any deployment. See `docs/deployment.md`.

## Known current gaps

- Migrations, seeders and queries have never run against PostgreSQL.
- Uploaded files are stored on the local disk; no object storage is selected.
- No email provider, so password reset links are not delivered.
- Database provisioning and backend ownership are unresolved PM decisions.

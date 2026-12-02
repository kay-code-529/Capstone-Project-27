# Deployment

## Status

**Not deployed — awaiting plan review, explicit PM approval, host decision, credentials, backend/database ownership, and manual QA signoff.**

## Architecture to deploy

The previous static-only recommendation is superseded. The planned application is full-stack:

- Frontend: Vite + React SPA built into `dist/`.
- Backend: one Node/Express service serving `/api/*` and, in production, static `dist/` with SPA fallback to `index.html`.
- Database: PostgreSQL accessed by Sequelize; migrations reviewed and applied through an approved command.
- Migrations: `npm.cmd run db:migrate` (includes the `sessions` table). `npm.cmd run db:seed` adds labelled sample listings; seeded accounts cannot sign in. Neither has been run against a database yet.
- Proxy: production trusts exactly one proxy hop; confirm this for the chosen host.
- Auth: server-side sessions in PostgreSQL-backed store; secure cookies require HTTPS in production.
- Media: local development storage now; production object storage not selected.

## Candidate hosts (not approved)

| Option | Fit | Notes |
|---|---|---|
| Render | Strong fit | Web service + managed PostgreSQL; straightforward env/secret management |
| Railway | Strong fit | Node service + managed PostgreSQL; simple preview environments |
| Fly.io | Strong fit | More operational control; requires container/network configuration |
| Vercel/Netlify split | Viable | Static SPA plus serverless/Node API and managed Postgres; more cross-origin/secret complexity |
| GitHub Pages | Not sufficient alone | Static only; would still need an approved API host |

No host has been selected. No deployment credentials have been provided.

## Environment variables (names only; values never committed)

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `TEST_DATABASE_URL`
- `SESSION_SECRET`
- `CLIENT_ORIGIN`

`.env` is ignored. `.env.example` documents names only. Secrets must be configured in the host environment, never in source, docs, logs, or client bundles.

## Build and local verification

On Windows in this repo, use `npm.cmd`:

```bash
npm.cmd install
npm.cmd run dev
npm.cmd test -- --run
npm.cmd run test:api
npm.cmd run coverage
npm.cmd run build
npm.cmd start
```

`npm.cmd run dev` runs Vite and the Express API together.

## Pre-deploy checklist (required before any deploy)

- [ ] PM explicitly approves deployment and selects the host.
- [ ] Backend/database/security ownership is assigned.
- [ ] Environment variables and secrets exist in the target host.
- [ ] Managed PostgreSQL is provisioned; backup/recovery and rollback path are confirmed.
- [ ] Migrations reviewed; no production data modification without explicit approval.
- [ ] `npm.cmd test -- --run` passes with recorded output.
- [ ] `npm.cmd run test:api` passes with recorded output; skips are reported honestly.
- [ ] `npm.cmd run coverage` and `npm.cmd run build` pass; warnings documented.
- [ ] Health check and smoke tests pass on staging.
- [ ] Manual QA checklist executed and signed off by authorised team member.
- [ ] Sample listings and the handover simulation are labelled; no claim of payment handling or legal advice.
- [ ] Team names/dates/host recorded in docs.
- [ ] Same artifact/container tested and shipped.
- [ ] Logs and error monitoring routed somewhere the team will review.

## Human decisions required

- Confirm host and account access.
- Confirm database provider and credentials.
- Confirm production media storage if uploads are enabled.
- Choose an email provider (password reset).
- Choose who creates the first inspector and administrator accounts; sign-up offers renter and landlord only.
- Confirm rollback owner and command.
- Provide explicit deployment approval.

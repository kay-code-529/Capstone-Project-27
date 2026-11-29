# Deployment

## Status
**Not deployed — awaiting team approval, host decision, and credentials.**

## Existing architecture (observed)

- **Frontend:** Vite + React SPA (`package.json`, `src/`, `index.html`). Build output is static `dist/`.
- **Backend/API:** None present in repo (no `api/`, `server/`, `backend/` folders; no server runtime scripts).
- **Database:** None. Demo data is seeded in frontend and persisted in browser `localStorage` via `src/services/storage.js`.
- **Auth/payments/verification:** Demo-only UI/state flows; no real authentication, payments, escrow, or identity verification.

## Recommendation (before proceeding)

### Recommended now: Static frontend hosting + SPA fallback
**Recommendation: Vercel (primary) or Netlify (equivalent alternative). GitHub Pages is possible with extra SPA fallback care.**

**Why this fits the current architecture:**
- The app is a static frontend build (`npm.cmd run build` produces `dist/`), so it does not need a Node server, container, or managed backend.
- There is no database to provision/migrate. `localStorage` is browser-local demo state.
- Vercel/Netlify provide simple static deploys, HTTPS, preview deploys, and easy SPA rewrite rules.
- Cost/ops are low for a capstone demo; no backend secrets or server maintenance required.

**Host constraints to configure:**
- SPA fallback rewrite: route unknown paths to `index.html` (React Router).
- Build command: `npm.cmd run build` (Windows local) / `npm run build` (CI host).
- Publish directory: `dist`.
- Environment variables: none required for current demo.

### If scope changes later (not current architecture)
- **Add backend/API:** use Vercel/Netlify Functions for light serverless endpoints, or Render/Railway/Fly.io for a persistent Node service.
- **Add database:** managed Postgres (Supabase/Neon/Render Postgres) with migrations and server-side env vars.
- **Add real auth/payments:** requires backend, secret management, audit logging, and security review before deployment. Do not deploy those as demo-only UI.

## Build / preview (local)
On Windows in this repo, use `npm.cmd`:

```bash
npm.cmd install
npm.cmd run build
npm.cmd run preview
```

## Pre-deploy checks (required before any deploy)
- [ ] Team approval to deploy.
- [ ] Host selected and credentials/access confirmed.
- [ ] `npm.cmd test -- --run` passes.
- [ ] `npm.cmd run build` passes.
- [ ] Manual QA checklist executed and signed off by authorised team member.
- [ ] Demo disclaimers visible (no real payments/auth/verification).
- [ ] Team names/dates/host filled in docs.
- [ ] SPA fallback configured on host.
- [ ] No secrets committed; env vars documented (currently none).

## Human decisions required
- Confirm host (Vercel/Netlify/GitHub Pages/other).
- Confirm whether future scope includes real backend/database/auth/payments.
- Provide deployment credentials/access and explicit approval before any deploy action.
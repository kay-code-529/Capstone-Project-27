# Deployment

## Status
**Not deployed — awaiting team approval and host credentials.**

## Build
On Windows in this repo, use `npm.cmd`:

```bash
npm.cmd install
npm.cmd run build
npm.cmd run preview
```

Build output: `dist/` (static assets).

## Static hosting
The app is a frontend-only Vite React SPA. It can be deployed to any static host that supports SPA fallback routing (e.g., Netlify, Vercel, GitHub Pages with SPA config).

Required SPA fallback: route all unknown paths to `index.html`.

## Environment variables
None required for the demo prototype.

## Pre-deploy checks
- `npm.cmd test -- --run` passes.
- `npm.cmd run build` passes.
- Manual browser QA at 320/768/1024/1440 px.
- Demo disclaimers remain visible (no real payments/auth/verification).
- Team names/dates/host filled in before submission.
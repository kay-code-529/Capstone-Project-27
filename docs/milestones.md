# Milestones

> **Date policy:** No lecturer-confirmed deadlines were found in the repository docs. Dates below are proposed internal milestones pending PM/team review and approval. They are not officially agreed deadlines.

## Completed frontend prototype (2026-11-27 → 2026-11-29)

| Phase | Milestone | Status | Notes |
|---|---|---|---|
| 1 | Vite/React scaffold, tokens, base layout, tests | Complete | Frontend-only foundation |
| 2 | Seed data, storage, property/validation utilities | Complete | Demo data in `localStorage` |
| 3 | State, guards, role routes | Complete | Client-side demo guards only |
| 4 | Design system/layouts | Complete | Reusable UI primitives |
| 5 | Public discovery | Complete | DevTools smoke done; human QA pending |
| 6 | Auth and dashboards | Complete | Demo auth; no server |
| 7 | Premium layer | Complete | Honest 3-scene placeholder; superseded by nine-scene requirement |
| 8 | Tests/build/docs | Automated complete; human QA pending | 17 files / 59 tests; coverage recorded |
| 9 | Deployment recommendation | Draft complete; stale for full-stack | Static-host recommendation superseded |

## Full-stack phases

| Task | Milestone | Responsible role | Expected output | Status |
|---|---|---|---|---|
| 1 | Tooling, env contract, health endpoint | PM to assign backend owner | Scripts, env example, API client, health check | Implemented; automated checks pass; database and human QA pending |
| 2 | Shared policy, schema, migrations, seeders | PM to assign database owner | Reversible schema and sample data | Implemented; automated checks pass; database and human QA pending |
| 3 | Auth, session, CSRF, RBAC | PM to assign security owner | Secure sessions and server authorization | Implemented; automated checks pass; database and human QA pending |
| 4 | Property/trust API | PM to assign backend owner | Discovery, detail, trust report | Implemented; automated checks pass; database and human QA pending |
| 5 | Viewing/inspection/admin/report APIs | PM to assign backend owner | Persistent role workflows | Implemented; automated checks pass; database and human QA pending |
| 6 | Uploads/notifications/saved/escrow APIs | PM to assign backend owner | Support workflows and labelled simulation | Implemented; automated checks pass; database and human QA pending |
| 7 | Design system expansion | Front-End Developers + UI/UX Designer | Accessible primitives and patterns | Implemented; automated checks pass; database and human QA pending |
| 8 | Auth UI + About/Team | Front-End Developers | API-backed auth pages and nine-member team page | Implemented; automated checks pass; database and human QA pending |
| 9 | Homepage + nine-scene walkthrough | Front-End Developers + UI/UX Designer | Cinematic responsive homepage | Implemented; automated checks pass; database and human QA pending |
| 10 | Discovery + detail API integration | Front-End Developers | Real-data browse/detail | Implemented; automated checks pass; database and human QA pending |
| 11 | Four dashboards API integration | Front-End Developers | Persistent role dashboards | Implemented; automated checks pass; database and human QA pending |
| 12 | Animation, performance, QA evidence, docs | Whole team; QA signoff by QA roles | Verified build, accurate reports, no deploy | Implemented; automated checks pass; database and human QA pending |

## Confirmed lecturer deadlines

- **None recorded in repository docs.** Add confirmed deadlines when provided by the lecturer/team.

## Approval record and remaining gates

- **Approved 2026-11-30:** full-stack design/spec, implementation plan, dependency installation, subagent-driven execution, labelled nine-scene walkthrough storyboard.
- **Deferred by PM:** PostgreSQL provisioning until Task 2; DB-backed suites must report `SKIPPED` until `TEST_DATABASE_URL` is available.
- **Still required:** backend/database/security ownership assignment before claiming human ownership of those areas.
- **Still required separately:** host, storage, and deployment approval. No deployment, push, PR, purchase, production data change, or destructive operation is authorised by this approval.

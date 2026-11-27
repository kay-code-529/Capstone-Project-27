# RentSafe Ghana — Design Document

**Date:** 2026-11-27
**Status:** Proposed — awaiting approval before implementation

## Intent and why

Build a university capstone application that demonstrates HTML5, CSS3, JavaScript (ES6+), ReactJS, responsive design, dynamic functionality, state management, UI/UX quality, Git collaboration, testing/debugging and deployment. The product is RentSafe Ghana: a rental-property discovery and verification platform for renters, landlords, inspectors and administrators. It must reduce uncertainty in rental decisions by showing structured property information, inspection records, landlord identity review, duplicate-listing checks and clearly explained advance-payment terms — without claiming to eliminate fraud or guarantee safety.

The supplied Figma file (`7h22AZXgfE1deLqpVBxDhM`, “Capstone_27”) is the primary visual reference. Its canvas contains three grouped sections (desktop renter journey, mobile renter journey, mobile account/operations) plus many state/validation variants. The user supplied a complete text inventory of those screens.

## What exists today

- `rentsafe.html` — an empty 11-line HTML skeleton. No framework, components, routes, tests, assets or Git repository.
- Node v24.11.1, npm 11.21.1, Git 2.56 available. npm must be called as `npm.cmd` on this machine (PowerShell blocks `npm.ps1`).
- Figma MCP is connected but the Starter plan rate limit is currently active. Layout and copy were read before the limit; only a partial token sweep was possible.
- No backend credentials, database URL or environment configuration exists.

## Goals

- Functional property discovery: search, filters (location, type, budget, bedrooms, verification, risk), sorting, saved properties, detail pages with media, verification timeline and viewing requests.
- Four role areas with working, role-appropriate actions:
  - Renter: overview, saved homes, viewing requests/appointments, reports, support cases, handover record, account settings.
  - Landlord: overview, submitted properties and statuses, multi-step submission with image/video upload, ID submission, advance terms, viewing-request responses, corrections and resubmission.
  - Inspector: assigned inspections, 5-point checklist with the exact required items, evidence upload, notes, approve/request-changes. Verification state changes only through this workflow.
  - Admin: portfolio stats, duplicate/high-risk queues, review tools, policy alerts, disputes and support cases.
- Transparent trust information: explain each factor; explicitly state that a score is not a guarantee.
- Six-month advance threshold presented as a configurable **demonstration** rule, not legal advice.
- Property-protection/escrow stages shown only as a labelled simulation. No real money movement.
- Homepage cinematic product walkthrough component with play/pause, captions, replay, poster, keyboard control and an accessible transcript. Because no rendered video was supplied, it is labelled a demonstration walkthrough, not real footage.
- Property-specific video-tour support as a separate feature using a `<video>`/demo placeholder clearly labelled as demonstration media.
- Interactive schematic area map for sample Greater Accra/Kumasi locations. No invented precise coordinates or address claims.
- Responsive at 320, 768, 1024 and 1440 px; accessible semantics, labels, focus states, contrast and `prefers-reduced-motion`.
- Reusable design system, modular files, tests, Git history, documentation and a verified production build.

## Non-goals

- Real payments, escrow accounts, refunds or financial transfers.
- Real identity verification, real inspection records, real legal determinations or claims of fraud elimination.
- Real authentication backed by a server in this phase.
- Actual rendered walkthrough/property footage unless the team supplies media files.
- Fabricated test results, team contributions, user research, statistics or testimonials.

## Anti-goals (what would make this a failure even if it looks good)

- Static screens with inert buttons.
- Marking a property inspected/verified because a landlord submitted it.
- Ordinary users reaching admin actions.
- Purple/indigo generic AI styling that ignores the Figma palette.
- Unlabelled simulated financial or verification states.

## Constraints and decided choices

- **Languages:** JavaScript ES6+ and JSX only. No TypeScript unless the team explicitly approves a justified change.
- **Build:** Vite + React. HTML provides semantic page structure; CSS holds the design system; JavaScript holds logic and state.
- **Router:** React Router for public and role-scoped routes.
- **Styling:** custom CSS with tokens in `src/styles/tokens.css`; no Tailwind. Confirmed Figma tokens: `#00152F` primary navy, `#F7F9FF` page background, `#FFFFFF` surface, `#43474E` secondary text, `#121D26` input text, `#C4C6CF` borders, `#E4EFFD` light-blue badge; Poppins Bold display and Inter Regular/Semi Bold UI; 8px card radius, pill radius 9999px, subtle `0 1px 1px rgba(0,0,0,.05)` shadow. Additional state colours will be derived from these and documented when the MCP limit permits a full sweep.
- **Icons:** `lucide-react` only.
- **Animation:** CSS transitions plus the `motion` package for page/modal/list transitions, with a global reduced-motion guard. No GSAP, Lenis, Lottie, Rive or Three.js in this phase.
- **Persistence approach (chosen by user):** frontend demo with versioned `localStorage` state behind `src/services/storage.js`. A demo role switcher controls the active role. No real credentials are stored. Every persisted verification, score and escrow state is marked demonstration data. The service boundary allows a later Supabase/backend swap without rewriting pages.
- **Testing:** Vitest + React Testing Library for logic and key workflows; browser verification at the four breakpoints before a phase is called complete.
- **Git:** initialise a repository, `.gitignore`, meaningful commits, feature branches; no secrets committed.
- **Documentation:** README, team-role template, milestone tracker, design decisions, testing report, deployment notes. Team names/dates remain `TBD` until the team supplies them.
- **Deployment:** prepare a static production build. Actual deployment to an external host requires explicit team approval and credentials; local `vite preview` verification is the substitute until then.

## Approaches considered

1. **Frontend demo + localStorage (chosen).** Fastest path to fully working flows, no secrets, easy static deployment, and honest about being a prototype. Trade-off: no server-enforced permissions or cross-device persistence; role checks are demonstration-only.
2. **Supabase.** Real auth, Postgres, storage and row-level policies. Trade-off: requires team-created project keys and schema/policy work; higher setup risk for a first phase.
3. **Node/Express + database.** Full control and explainability. Trade-off: hosting, migrations and operations overhead; delays the visible product.

Approach 1 is the foundation. The data-service module is the seam for approach 2 or 3 later.

## Architecture outline

- `src/data/` — seeded sample properties, verification records, review queues and demo accounts derived from the Figma copy.
- `src/services/storage.js` — versioned read/write of demo state; the only module that touches `localStorage`.
- `src/state/AppDataProvider.jsx` + `useReducer` — domain actions (save property, submit request, submit listing, complete checklist, review listing, etc.).
- `src/state/AuthProvider.jsx` — demo session and active role; route guards read from here.
- `src/components/` — reusable design-system primitives and feature components (Header, Footer, PropertyCard, FilterPanel, VerificationTimeline, WalkthroughPlayer, etc.).
- `src/pages/` — public and role pages, kept small by delegating to components.
- `src/styles/` — tokens, base, layout and component CSS.
- `src/utils/` — pure functions for filtering, sorting, validation and score explanation, each with tests.
- `public/assets/` — Figma-exported images and any team-supplied media, downloaded locally so no temporary Figma URLs remain in code.

## Build order (phases)

1. Foundation: repo, Vite/React scaffold, design tokens, layout primitives, routing, state services, test setup.
2. Core discovery: homepage, browse/search/filters, property details, verification display, saving and viewing requests.
3. Role workflows: renter dashboard, landlord submission/management, inspector checklist, admin review.
4. Premium layer: product walkthrough component, property video tours, schematic map, animations, responsive polish.
5. Quality and handoff: tests, browser verification, documentation, production build, deployment preparation.

Each phase ends with evidence (commands run and results), not just written code.

## Risks and mitigations

- **Figma MCP rate limit:** tokens and some screen details unverified. Mitigation: use confirmed tokens, document assumptions, re-read when the limit resets; do not claim a complete palette.
- **Asset expiry:** Figma asset URLs are short-lived. Mitigation: download to `public/assets/` during implementation; if expired, re-export via MCP before finishing any screen that uses them.
- **Scope size:** the master prompt covers many workflows. Mitigation: phase-by-phase delivery with a reviewable deliverable each time; no big-bang implementation.
- **Academic integrity:** sample data must not read as real. Mitigation: visible prototype banners and explicit labels in UI and docs.
- **Role safety:** client-side guards are not security. Mitigation: label them as demonstration controls; never describe them as production authorisation.

## Builder-check resolutions (2026-11-27)

An independent reviewer raised five questions. Resolutions, so the plan has no hidden guesses:

1. **Source copy.** The exact inventory pasted by the user is now persisted at `docs/source/figma-copy-inventory.md`. The full master prompt remains in the session; its requirements are summarised above. New screens must use that inventory rather than invented marketing copy. When Figma MCP access returns, the inventory is cross-checked against the file.

2. **Inspector checklist and verification state machine.** Two lists exist and both are honoured:
   - *Inspector compliance checklist* (exact Figma labels, 5 items): `Premises match the photos`, `Utilities confirmed`, `Landlord ID checked`, `Advance within the 6-month demo policy`, `No duplicate listing found`.
   - *Physical walkthrough checks* (master prompt items, shown in the renter/escrow walkthrough): water supply and pressure; prepaid electricity meter; doors and windows; walls, fixtures, keys and access. Together with `Premises match the photos` these cover every item the master prompt requires.
   - Listing states: `draft → submitted → inspection_scheduled → inspection_complete | changes_requested`; `changes_requested → resubmitted → inspection_scheduled`; `inspection_complete → verified | rejected` after admin review. Only an inspector may set `inspection_complete` or `changes_requested`; only an admin may set `verified` or `rejected`. A landlord submission can never set either. Timeline dates come from the record, never from hardcoded decorative labels.

3. **Depth of secondary workflows.** No read-only dummy screens. Every action named in the master prompt updates demo state: viewing-request send/accept/reschedule/cancel, landlord edits/resubmission and request responses, inspector approve/request-changes, admin keep/remove/review/dispute actions, support report submission, handover confirmation and account recovery simulation. Purely explanatory content (safety tips, verification explainer) stays presentational.

4. **Trust score and advance rule.** Demonstration scoring starts at 100 and deducts only for recorded factors: advance above 6 months (−30), duplicate flagged (−20), inspection incomplete (−20), landlord ID not checked (−15), utilities not confirmed (−10), price outlier (−5), unresolved renter report (−10). Risk bands: ≥85 low, 60–84 medium, <60 high. Every factor is displayed with its deduction and the score is explicitly labelled a demonstration estimate, not a guarantee. Crossing 6 months sets `policyFlag`, deducts, raises an admin policy alert and blocks `verified` until corrected. No claim of legal advice.

5. **Assets.** Figma-exported property images are downloaded into `public/assets/` if their export URLs remain valid; otherwise locally generated SVG/CSS placeholders labelled demonstration. No real walkthrough or property footage is assumed. The walkthrough component uses a generated poster and labelled demonstration slides; property video tours use a `<video>` element with clearly labelled demo media or an upload slot for team-supplied footage. The map is a schematic SVG with sample area pins, not fabricated coordinates.

## Left to the builder

Exact file names, component APIs, reducer action names, test assertions and task sequencing will be fixed in the implementation plan. Exact screen copy comes from `docs/source/figma-copy-inventory.md`. Team member names, target dates and deployment host are left `TBD` for the team.

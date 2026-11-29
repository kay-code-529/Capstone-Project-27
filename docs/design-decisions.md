# Design Decisions

## Demo architecture
- **Frontend-only demo**: no backend, no real authentication, no real payments, no real verification. All state is local and seeded.
- **Storage**: only `src/services/storage.js` may access `localStorage`. Versioned keys: `rentsafe.demo.v1` (app state) and `rentsafe.session.v1` (demo session/role).
- **State management**: React Context + `useReducer` in `src/state/AppDataProvider.jsx` and `src/state/reducer.js`. Actions are guarded by demo role where appropriate.

## Trust and policy
- **Trust score** is a derived demonstration estimate, not a real-world risk score. Formula (base 100): advance > 6 months −30, duplicate flag −20, no inspection −20, landlord ID unchecked −15, utilities unconfirmed −10, price outlier −5, unresolved report −10. Bands: ≥85 low, 60–84 medium, <60 high.
- **Six-month advance rule** is a configurable demo policy only, not legal advice. Listings above 6 months are flagged for review.
- **Inspection checklist** has exactly 5 items: Premises match the photos; Utilities confirmed; Landlord ID checked; Advance within the 6-month demo policy; No duplicate listing found.
- **State machine**: `draft → submitted → inspection_scheduled → inspection_complete | changes_requested`; `changes_requested → resubmitted → inspection_scheduled`; `inspection_complete → verified | rejected`. Inspector completes inspection; admin performs final verification/moderation decisions in this demo.

## Visual/design
- Figma file `Capstone_27` (`7h22AZXgfE1deLqpVBxDhM`) is the primary visual reference.
- Confirmed tokens: `#00152F`, `#F7F9FF`, `#FFFFFF`, `#43474E`, `#121D26`, `#C4C6CF`, `#E4EFFD`; Poppins Bold headings, Inter UI, 8px card radius, 9999px pills, shadow `0 1px 1px rgba(0,0,0,.05)`.
- Icons: `lucide-react` only. Motion: CSS transitions + `motion` and respects `prefers-reduced-motion`.
- Media: local labelled placeholders; no fabricated real footage or real map coordinates.

## Known limitations
- Figma MCP starter rate limits prevented a full token sweep; additional state colors were derived from confirmed tokens.
- Demo role guards are UI/state guards only, not security boundaries.
- Build emits a large JS chunk warning; acceptable for prototype scope but can be code-split later.

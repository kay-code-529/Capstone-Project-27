# QA Bug Log

| ID | Date | Area | Severity | Status | Observed result | Expected | Notes |
|---|---|---|---|---|---|---|---|
| BL-001 | 2026-11-29 | Build | Low | Open | `npm.cmd run build` warns: JS chunk > 500 kB after minification (506.76 kB). | No blocking warning, or documented accepted tradeoff. | Prototype accepted; consider code-splitting before production. |
| BL-002 | 2026-11-29 | Auth / Dev server | Low | Open | Vite preview/dev background command timed out after 600s in harness (SIGTERM) during earlier run. | Dev/preview server stays manageable during scripted checks. | Not a product bug; run preview in a dedicated terminal for manual QA. |
| BL-003 | 2026-11-29 | Process / Signoff | Medium | Open | Manual cross-browser/device/accessibility QA and final human reviewer signoff are not complete. | All required manual QA executed and signed off by authorised team member before submission/deploy. | Checklist prepared at `docs/qa/manual-testing-checklist.md`; execution pending human action. |
| BL-004 | 2026-11-29 | Docs / Submission | Medium | Open | Team names, confirmed dates, and deployment host are placeholders/TBD. | Actual team names, lecturer-confirmed/proposed-approved dates, and approved host recorded before submission. | Do not fabricate. Requires team input. |
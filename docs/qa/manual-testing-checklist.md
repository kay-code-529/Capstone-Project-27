# Manual Testing Checklist — RentSafe Ghana

> **Status:** Prepared for human execution. **Do not claim manual testing or final human approval is complete.**  
> **Date prepared:** 2026-11-29  
> **Build under test:** local `main` branch; verify commit hash before testing.

## How to use

- Record tester name, date, browser/version, device, viewport, and commit hash for every session.
- Mark each item: `Pass`, `Fail`, `Blocked`, or `N/A`.
- Attach screenshots/video and console logs for failures.
- Log defects in `docs/qa/bug-log.md` with observed vs expected, steps, severity, and environment.
- Re-run affected checks after fixes (regression).

## Automated vs human verification

| Area | Automated (already run) | Human verification still required |
|---|---|---|
| Unit/component/reducer tests | `npm.cmd test -- --run` — 24 files, 141 tests passed (2026-12-02). | Exploratory testing, usability, visual correctness, real-device behavior, accessibility judgement. |
| Production build | `npm.cmd run build` — pass; chunk-size warning documented. | Preview/hosted smoke test, SPA routing on target host, asset loading on slow networks. |
| Coverage | `npm.cmd run coverage` — 65.77% stmts, 59.34% branches, 59.68% funcs, 70.62% lines. | Manual checks for uncovered flows (auth edge cases, signup/forgot/reset, renter/landlord/inspector/admin UI details). |
| Responsive smoke | DevTools MCP smoke at 320/768/1024/1440 on key flows; no console errors/horizontal overflow observed. | Real Chrome/Edge/Firefox/mobile/tablet/desktop testing, touch, keyboard, zoom, orientation, assistive tech. |
| Accessibility | Basic semantics/labels present in some components; not audited. | Full keyboard, screen reader, contrast, focus, reduced motion, zoom/reflow, form error announcement audit. |

## Test session template

| Field | Value |
|---|---|
| Tester | TBD (human) |
| Date/time | TBD |
| Commit hash | TBD |
| Environment | Local preview / staging / other |
| Browser + version | TBD |
| OS/device | TBD |
| Viewport/resolution | TBD |
| Assistive tech (if any) | TBD |
| Result summary | TBD |
| Signoff | Pending — authorised team member |

## A. Browser matrix (human required)

Execute critical flows in each browser. Record version and OS.

| Browser | Desktop | Mobile emulation | Real device (if available) | Status | Notes |
|---|---|---|---|---|---|
| Chrome (latest stable) | Required | Required | Recommended | Pending |  |
| Edge (latest stable) | Required | Required | Optional | Pending |  |
| Firefox (latest stable) | Required | Required | Optional | Pending |  |
| Safari (if available) | Optional | N/A | Recommended on iOS | Pending | Record if not tested. |

## B. Device / viewport matrix (human required)

| Viewport / device class | Target | Checks | Status |
|---|---|---:|---|
| Mobile small | 320x568+ | No horizontal overflow, readable text, tappable controls, nav/menu usable | Pending |
| Mobile typical | 390x844 | Forms, modals, cards, CTA visibility | Pending |
| Tablet portrait | 768x1024 | Grid/layout transitions, nav, dashboard sidebars | Pending |
| Tablet landscape | 1024x768 | Tables/queues/cards, modal positioning | Pending |
| Desktop | 1280/1440 wide | Max-width layout, spacing, hover/focus states | Pending |
| Large desktop | 1920 wide | No excessive stretching, content readable | Pending |
| Zoom/reflow | 200% zoom | No lost content, focus visible, no trapped scroll | Pending |
| Orientation | Portrait/landscape | Layout adapts; no clipped controls | Pending |

## C. Accessibility checklist (human required)

| ID | Check | Expected | Status |
|---|---|---|---|
| A11Y-01 | Keyboard-only navigation | All interactive controls reachable/operable via Tab/Shift+Tab/Enter/Space/Escape; no keyboard trap. | Pending |
| A11Y-02 | Visible focus | Clear focus indicator on links, buttons, inputs, selects, checkboxes, modal controls. | Pending |
| A11Y-03 | Skip link / landmarks | Skip link works; header/nav/main/footer/aside landmarks make sense. | Pending |
| A11Y-04 | Form labels/errors | Every input has label; errors announced (`role="alert"`/`aria-describedby`); invalid fields identifiable. | Pending |
| A11Y-05 | Modal/dialog behavior | Focus moves into modal, trapped while open, Escape/close works, focus returns on close. | Pending |
| A11Y-06 | Images/media placeholders | Meaningful alt/labels; decorative icons hidden; demo placeholders clearly labeled. | Pending |
| A11Y-07 | Color contrast | Text/UI contrast meets WCAG AA for normal/large text and controls (spot-check key screens). | Pending |
| A11Y-08 | Reduced motion | With `prefers-reduced-motion: reduce`, animations/transitions minimized; content still usable. | Pending |
| A11Y-09 | Screen reader smoke | NVDA/VoiceOver/Narrator smoke on home, login, browse, detail modal, landlord form, inspector checklist, admin queue. | Pending |
| A11Y-10 | Semantic headings/structure | Headings ordered reasonably; buttons/links used appropriately; lists/tables semantic. | Pending |
| A11Y-11 | Zoom 200%/reflow | No horizontal scrolling except data tables where unavoidable; content readable. | Pending |
| A11Y-12 | Touch target size | Controls comfortably tappable on mobile (approx 44px target where possible). | Pending |

## D. Responsiveness & visual QA (human required)

| ID | Check | Expected | Status |
|---|---|---|---|
| RWD-01 | No horizontal overflow | No unintended horizontal scroll at 320/390/768/1024/1440/1920. | Pending |
| RWD-02 | Navigation | Mobile nav opens/closes; links reachable; active states visible. | Pending |
| RWD-03 | Cards/grids | Property cards, dashboard cards, queues wrap cleanly; no overlap/cutoff. | Pending |
| RWD-04 | Forms | Inputs/buttons full-width or aligned appropriately on mobile; errors readable. | Pending |
| RWD-05 | Modals | Viewing request modal fits viewport; scrolls internally; close button reachable. | Pending |
| RWD-06 | Media | Walkthrough/video/map placeholders scale; labels visible; no layout shift. | Pending |
| RWD-07 | Typography/spacing | No clipped headings, overlapping text, or unreadable line lengths. | Pending |
| RWD-08 | Demo banners/disclaimers | Prototype/sample/no-real-payments disclaimers visible where required. | Pending |

## E. Core workflow checklist (human required)

### E1. Public discovery
| ID | Workflow | Steps | Expected | Status |
|---|---|---|---|---|
| WF-PUB-01 | Home load | Open `/` | Hero, search, trust copy, featured rentals, walkthrough demo, footer load without console errors. | Pending |
| WF-PUB-02 | Home search | Use hero search filters and submit | Navigates to `/browse` with query params; results reflect filters. | Pending |
| WF-PUB-03 | Browse filters | Change location/type/price/bedrooms/verification/advanced toggles | Results update; active chips/count update; URL/shareable state behaves correctly. | Pending |
| WF-PUB-04 | Empty state | Apply restrictive filters | Clear empty state shown; reset/clear action restores results. | Pending |
| WF-PUB-05 | Property detail | Open property card/detail | Gallery, trust report, timeline, amenities, landlord, CTA, demo disclaimers visible. | Pending |
| WF-PUB-06 | Viewing modal validation | Open request viewing, submit invalid data | Inline errors shown; invalid request not created; entered values preserved. | Pending |
| WF-PUB-07 | Viewing request auth guard | While signed out, submit valid request | User prompted to sign in with a renter account; no request created. | Pending |
| WF-PUB-08 | Walkthrough controls | Play/pause/replay walkthrough | Controls work by mouse/touch/keyboard; captions/labels visible; respects reduced motion. | Pending |

### E2. Sign-in and roles
| ID | Workflow | Expected | Status |
|---|---|---|---|
| WF-AUTH-01 | Login page | Form starts empty; password can be shown and hidden. | Pending |
| WF-AUTH-02 | Sign in as renter | Opens browse; protected routes accessible. | Pending |
| WF-AUTH-03 | Other roles | Landlord, inspector and admin accounts open their own dashboard; other roles' pages are denied. | Pending |
| WF-AUTH-04 | Sign out | Session cleared appropriately; protected routes redirect/guard. | Pending |
| WF-AUTH-05 | Forgot/reset/signup | Accounts are created; reset needs an email provider (BL-024). | Pending |

### E3. Renter workflows
| ID | Workflow | Expected | Status |
|---|---|---|---|
| WF-REN-01 | Save/unsave property | Save toggles on card/detail; appears in renter dashboard saved list. | Pending |
| WF-REN-02 | Create viewing request | Signed-in renter can submit valid request; confirmation/status visible. | Pending |
| WF-REN-03 | Requests page | Request list shows status/date/time; reschedule/cancel actions update state. | Pending |
| WF-REN-04 | Report issue | Required fields validated; submission shows "Your report has been saved for review"; report stored in demo state. | Pending |
| WF-REN-05 | Handover/escrow simulation | Start/fail/retry/confirm actions follow demo rules; no duplicate hold; no real payment claims. | Pending |
| WF-REN-06 | Account page | Demo account info/actions visible; signout works. | Pending |

### E4. Landlord workflows
| ID | Workflow | Expected | Status |
|---|---|---|---|
| WF-LAN-01 | Landlord dashboard | Listings/statuses visible; navigation works. | Pending |
| WF-LAN-02 | Submission validation | Missing required fields/photos/declaration block submission with clear errors. | Pending |
| WF-LAN-03 | Advance policy flag | >6 months shows demo policy flag before submission. | Pending |
| WF-LAN-04 | Valid submission | Creates listing with appropriate submitted state; confirmation/status visible. | Pending |
| WF-LAN-05 | Changes requested/resubmit | Landlord can edit/resubmit only where allowed; status updates correctly. | Pending |

### E5. Inspector workflows
| ID | Workflow | Expected | Status |
|---|---|---|---|
| WF-INS-01 | Assigned inspections | Assigned/submitted listings visible; open inspection detail. | Pending |
| WF-INS-02 | Checklist guard | Cannot approve without all 5 checks and notes. | Pending |
| WF-INS-03 | Approve inspection | Sets inspection-complete/admin-review state; no direct verified status. | Pending |
| WF-INS-04 | Request changes | Requires reason; sets changes_requested with recorded reason/reviewer. | Pending |
| WF-INS-05 | Role guard | Non-inspector cannot complete inspection via UI routes. | Pending |

### E6. Admin workflows
| ID | Workflow | Expected | Status |
|---|---|---|---|
| WF-ADM-01 | Dashboard queues | Portfolio, pending verification, duplicates, high-risk queues render. | Pending |
| WF-ADM-02 | Verify eligible listing | Inspection-complete policy-compliant listing can be verified. | Pending |
| WF-ADM-03 | Block ineligible verify | Over-6-month/duplicate-flagged listing cannot be verified; UI explains why. | Pending |
| WF-ADM-04 | Request changes | Admin can request changes from pending/eligible states per demo rules. | Pending |
| WF-ADM-05 | Duplicate actions | Keep both/remove one update demo state and notifications appropriately. | Pending |
| WF-ADM-06 | High-risk review | Mark reviewed / resolve action updates state; risk/trust display remains demo-labeled. | Pending |

## F. Data, state, and error handling (human required)

| ID | Check | Expected | Status |
|---|---|---|---|
| STATE-01 | Refresh persistence (prototype) | Current prototype state persists through reload using versioned localStorage keys; reset behavior understood. Full-stack phase must verify persistence through PostgreSQL instead. | Pending |
| STATE-02 | Invalid route | Unknown routes show helpful not-found page, no crash. | Pending |
| STATE-03 | Direct protected URL | Visiting protected route while signed out/unauthorized redirects or blocks appropriately. | Pending |
| STATE-04 | Console errors | No uncaught errors/warnings during normal flows. | Pending |
| STATE-05 | Double-submit/rapid clicks | No duplicate requests/holds/notifications from rapid interaction. | Pending |
| STATE-06 | Back/forward navigation | Browser history works across browse/detail/auth/dashboard flows. | Pending |

## G. Full-stack phase checks (implemented; human checks pending)

| ID | Check | Expected | Status |
|---|---|---|---|
| FS-01 | Database persistence | Two browsers/roles see the same property, request, inspection, and notification state after refresh. | Pending |
| FS-02 | Registration/login/logout | Real accounts persist; password is hashed; logout invalidates session; reset token is single-use. | Pending |
| FS-03 | RBAC and ownership | Renter/landlord cannot call inspector/admin actions; landlord cannot read or mutate another landlord's property. | Pending |
| FS-04 | Server validation | Invalid viewing date/phone, advance over policy, incomplete checklist, and invalid upload are rejected with field-level messages. | Pending |
| FS-05 | Explainable risk | Trust report shows score, band, every deduction, and the non-guarantee disclaimer from real API data. | Pending |
| FS-06 | Verification state machine | Landlord cannot verify; inspector cannot final-verify; admin cannot verify before completed inspection. | Pending |
| FS-07 | Escrow simulation | Idempotency key prevents duplicate hold; UI states are labelled demonstration only. | Pending |
| FS-08 | Media/upload | Valid media uploads appear through authorized routes; invalid type/size is rejected; storage paths are never exposed. | Pending |
| FS-09 | API loading/error/empty | Skeletons, ErrorState with retry, and actionable EmptyState appear across discovery and dashboards. | Pending |
| FS-10 | Animation/reduced motion | Nine-scene walkthrough, transcript, controls, and reduced-motion fallback work; no smooth-scroll hijack in dashboards. | Pending |
| FS-11 | Responsive full-stack | Public pages and four dashboards have no overflow at 320/768/1024/1440 and remain keyboard navigable. | Pending |
| FS-12 | Deployment readiness | Health check, migrations, env vars, rollback path, and manual QA signoff confirmed before any deploy. | Pending |

## H. Final human signoff (pending)

| Item | Owner | Status | Date | Notes |
|---|---|---|---|---|
| Manual QA executed | QA Engineer / assigned tester | Pending | TBD |  |
| Accessibility review completed | QA/UI-UX | Pending | TBD |  |
| Responsive/device review completed | QA/UI-UX | Pending | TBD |  |
| Bug log updated and triaged | QA/PM | Pending | TBD |  |
| Final human approval for submission | Authorised team member | Pending | TBD |  |
| Deployment approval | Authorised team member | Pending | TBD | Do not deploy without explicit approval. |
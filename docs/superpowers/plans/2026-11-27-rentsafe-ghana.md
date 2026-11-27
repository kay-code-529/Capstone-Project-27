# RentSafe Ghana Implementation Plan

> **For agentic workers:** REQUIRED: Implement this plan task-by-task using OpenCode subagents (the `general` agent) or directly in the current session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build RentSafe Ghana as a modular React/JavaScript capstone app with working property discovery, four role workflows, transparent demo verification, responsive polished UI, tests, Git history and a verified production build.

**Architecture:** Vite + React (JavaScript/JSX) frontend with custom CSS design tokens; all demo data lives in seeded modules and a versioned `localStorage` service behind `src/services/storage.js`. A `useReducer`-based `AppDataProvider` owns domain state and guards role-sensitive transitions; an `AuthProvider` owns a clearly labelled demo session. Pages stay thin and consume reusable components. No backend, real payments or real identity verification in this phase.

**Tech Stack:** HTML5, CSS3, JavaScript ES6+, React 19, React Router, Vitest + React Testing Library + jsdom, `lucide-react`, `motion`; Node 24 / npm 11 (invoke as `npm.cmd` on this Windows machine).

**Spec:** `docs/superpowers/specs/2026-11-27-rentsafe-ghana-design.md` and `docs/source/figma-copy-inventory.md`.

## Global Constraints

- JavaScript ES6+ and JSX only. No TypeScript unless the team explicitly approves a justified change.
- HTML5 semantic structure, CSS3 visual presentation, JavaScript logic/state; ReactJS is the UI library, not a replacement for the three primary technologies.
- Confirmed Figma tokens (use exactly): navy `#00152F`, page `#F7F9FF`, surface `#FFFFFF`, secondary text `#43474E`, input text `#121D26`, border `#C4C6CF`, light-blue badge `#E4EFFD`; Poppins Bold display, Inter UI; 8px card radius, 9999px pill radius, `0 1px 1px rgba(0,0,0,.05)` shadow.
- Responsive verification widths: 320, 768, 1024, 1440 px. Respect `prefers-reduced-motion`.
- All screen copy comes from `docs/source/figma-copy-inventory.md`; do not invent marketing claims.
- Six-month advance threshold is a **configurable demonstration rule**, never legal advice. No real money, real authentication or real verification claims.
- Storage keys: `rentsafe.demo.v1` (domain state), `rentsafe.session.v1` (demo session). Only `src/services/storage.js` touches `localStorage`.
- Icons: `lucide-react` only. Animation: CSS transitions + `motion` only. No Tailwind, GSAP, Lenis, Lottie, Rive, Three.js or TypeScript.
- Commands on this machine use `npm.cmd` (PowerShell blocks `npm.ps1`).
- Do not fabricate tests, team names, dates, testimonials or inspection records. Team names/dates/deployment host remain `TBD`.

## Review Focus

These are the inputs whose wrong behaviour would most damage trust. Each is pinned by a test in the named task.

1. A renter or landlord dispatching an admin/inspector action must not change verification state — test in Task 4 (`role guards`).
2. An inspector cannot approve an incomplete 5-item checklist or empty notes; a listing over 6 months advance cannot become `verified` — tests in Tasks 4 and 12.
3. An invalid viewing request (past date / incomplete Ghana phone) must not be sent and must preserve entered values — test in Task 3 and Task 8.
4. A filter combination with zero matches must show the actionable empty state, not a blank grid — test in Task 7.
5. A failed escrow simulation retry must not record a second hold — test in Task 4 and Task 10.

---

### Task 1: Repository, Vite scaffold, tokens and app shell

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `tests/setup.js`, `src/main.jsx`, `src/App.jsx`, `src/App.test.jsx`, `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/layout.css`, `README.md`
- Keep unchanged: `rentsafe.html` (legacy empty skeleton; Vite entry is `index.html`)

**Interfaces:**
- Produces: app entry at `src/main.jsx`; route table exported from `src/App.jsx` as default component; CSS custom properties `--navy`, `--page`, `--surface`, `--text-secondary`, `--input-text`, `--border`, `--badge`, `--radius-card`, `--radius-pill`, `--shadow-subtle`, `--font-display`, `--font-ui`.

- [ ] **Step 1: Initialise Git and install exact dependencies**
```bash
git init
npm.cmd init -y
npm.cmd install react@19 react-dom@19 react-router-dom lucide-react motion
npm.cmd install -D vite @vitejs/plugin-react vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```
Expected: `package.json` contains the listed dependencies; `node_modules` exists and is ignored by `.gitignore`.

- [ ] **Step 2: Write failing shell test**
Create `src/App.test.jsx`:
```jsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders RentSafe Ghana brand and navigation landmarks', () => {
  render(<App />);
  expect(screen.getAllByText(/RentSafe Ghana/i).length).toBeGreaterThan(0);
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});
```

- [ ] **Step 3: Run test to verify it fails**
Run: `npm.cmd test -- --run src/App.test.jsx`
Expected: FAIL (`Cannot find module './App'`).

- [ ] **Step 4: Configure scripts, tokens and minimal shell**
Set `scripts` in `package.json`: `dev` → `vite`, `build` → `vite build`, `preview` → `vite preview`, `test` → `vitest`, `coverage` → `vitest run --coverage`. Configure `vite.config.js` with `react()` plugin and Vitest `environment: 'jsdom'`, `setupFiles: ['./tests/setup.js']`. Define tokens in `tokens.css` with the exact Global Constraint values; `base.css` imports tokens and sets box-sizing, body font/background, focus-visible outline, `@media (prefers-reduced-motion: reduce)` rule that disables transitions/animations. `layout.css` defines `.container`, `.section`, `.grid-2`, `.grid-3`, `.stack`, `.cluster`, `.visually-hidden`. Implement `App.jsx` with `BrowserRouter`, `SiteHeader`/`SiteFooter` placeholders (may be inline in this task), `<main>` and routes `/` → a temporary `<h1>RentSafe Ghana</h1>` plus `*` → NotFound placeholder. Import CSS in `main.jsx`. Add `.gitignore` (`node_modules`, `dist`, `.env`, `coverage`, `*.log`, `.DS_Store`). Write README with setup commands, `npm.cmd` note, demo-data disclaimer and `TBD` team section.

- [ ] **Step 5: Run test and build to verify they pass**
Run: `npm.cmd test -- --run src/App.test.jsx` then `npm.cmd run build`
Expected: test PASS; build exits 0 and emits `dist/index.html`.

- [ ] **Step 6: Commit scaffold to main**
```bash
git add . && git commit -m "chore: scaffold Vite React app with design tokens"
```

---

### Task 2: Seed data, storage service and property utilities

**Files:**
- Create: `src/data/seed.js`, `src/services/storage.js`, `src/utils/propertyUtils.js`, `src/utils/propertyUtils.test.js`
- Modify: none

**Interfaces:**
- Consumes: nothing beyond Task 1 module resolution.
- Produces:
  - `createInitialState()` → app state object.
  - `loadState()`, `saveState(state)`, `resetState()` — only localStorage consumers.
  - `calculateTrustScore(property)` → `{ score: number, riskBand: 'low'|'medium'|'high', factors: Array<{label, deduction, detail}> }`.
  - `filterProperties(properties, filters)` → array. `filters` keys: `query`, `area`, `type`, `minPrice`, `maxPrice`, `bedrooms` (`'any'|'1'|'2'|'3'|'4+'`), `verification` (`'all'|'inspected'|'idChecked'|'metersTested'`), `maxRisk` (`'all'|'low'|'mediumLow'`), `savedOnly`, `savedIds`.
  - `sortProperties(properties, sort)` → array. `sort` ∈ `'recommended'|'priceAsc'|'priceDesc'|'trustDesc'|'newest'`.
  - `getVerificationSteps(property)` → `[{label, date, note, done}]` with `label` values `Submitted`, `Inspected`, `Verified`.

- [ ] **Step 1: Write failing utility tests**
Create `src/utils/propertyUtils.test.js` with these exact cases:
```js
import { describe, expect, it } from 'vitest';
import { calculateTrustScore, filterProperties, sortProperties, getVerificationSteps } from './propertyUtils';
import { createInitialState } from '../data/seed';

const { properties } = createInitialState();
const clean = properties.find(p => p.id === 'RS-2894');

describe('calculateTrustScore', () => {
  it('scores a fully checked listing 100 low risk', () => {
    expect(calculateTrustScore(clean).score).toBe(100);
    expect(calculateTrustScore(clean).riskBand).toBe('low');
  });
  it('deducts 30 for a 24-month advance and marks medium risk', () => {
    const flagged = { ...clean, advanceMonths: 24 };
    expect(calculateTrustScore(flagged).score).toBe(70);
    expect(calculateTrustScore(flagged).riskBand).toBe('medium');
    expect(calculateTrustScore(flagged).factors.some(f => /advance/i.test(f.label))).toBe(true);
  });
  it('deducts for duplicate, missing inspection and reports', () => {
    const risky = { ...clean, duplicateFlag: true, inspectedAt: null, inspection: null, reportCount: 1 };
    expect(calculateTrustScore(risky).score).toBe(40);
    expect(calculateTrustScore(risky).riskBand).toBe('high');
  });
});

describe('filterProperties', () => {
  it('filters by price, area, type and bedrooms together', () => {
    const result = filterProperties(properties, { area: 'East Legon', type: 'Apartment / Flat', bedrooms: '2', minPrice: 1000, maxPrice: 4000 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(p => p.monthlyRent >= 1000 && p.monthlyRent <= 4000)).toBe(true);
    expect(result.every(p => p.bedrooms === 2)).toBe(true);
  });
  it('filters saved properties only when savedIds is supplied', () => {
    const result = filterProperties(properties, { savedOnly: true, savedIds: ['RS-2894'] });
    expect(result.map(p => p.id)).toEqual(['RS-2894']);
  });
  it('returns empty array for an impossible budget', () => {
    expect(filterProperties(properties, { maxPrice: 1 })).toEqual([]);
  });
});

describe('sortProperties', () => {
  it('sorts by price ascending without mutating input', () => {
    const input = [...properties];
    const result = sortProperties(input, 'priceAsc');
    expect(result[0].monthlyRent).toBeLessThanOrEqual(result[1].monthlyRent);
    expect(input).toEqual([...properties]);
  });
});

describe('getVerificationSteps', () => {
  it('derives timeline from record dates', () => {
    const steps = getVerificationSteps(clean);
    expect(steps.map(s => s.label)).toEqual(['Submitted', 'Inspected', 'Verified']);
    expect(steps.every(s => s.done)).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/utils/propertyUtils.test.js`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement seed data and storage**
`createInitialState()` returns `{ properties, savedPropertyIds: [], viewingRequests: [], reports: [], escrow: createInitialEscrow(), notifications: [] }`. Seed at least these exact records from the copy inventory: `RS-2894` Modern 2-Bedroom Apartment (East Legon, 3200, 6 months, verified, landlord Kofi Mensah, all 5 checklist items true, submittedAt `2026-11-03`, inspectedAt `2026-11-06`, verifiedAt `2026-11-09`); `RS-901` 2-Bed Flat, Madina Zongo Junction (1800, duplicateFlag true, `changes_requested`); `RS-442` Modern Studio Apartment, Airport Residential (3500, 24 months, `submitted`); `RS-319` 3-Bedroom House, Spintex Road (4200, 18 months, landlordIdChecked false, `submitted`); `RS-771` 1-Bedroom Self-Contained, Dansoman (1200, reportCount 2, `submitted`); Charity Court Studio Residence; Zongo Junction Two-Room Suite; Embassy Gardens Annex Flat; Dzorwulu Green Court; The Arcadia Cantonments; Zongo Junction Compound Flat; Spintex Road Gated Compound; Agbogba Hills Self-Contained; Self-Contained Studio near KNUST; Affordable 1-Bedroom Hall. Property shape exactly: `{ id, title, area, city, region, addressLabel, monthlyRent, bedrooms, bathrooms, type, advanceMonths, description, amenities, images, videoTour, landlord, status, submittedAt, inspectedAt, verifiedAt, inspection, duplicateFlag, priceOutlier, reportCount, review }`. `inspection.items` keys exactly `premisesMatchPhotos`, `utilitiesConfirmed`, `landlordIdChecked`, `advanceWithinPolicy`, `noDuplicateListing`. `createInitialEscrow()` → `{ reference: '#RS-2894', status: 'not_started', amount: 19200, attempts: 0, walkthroughChecks: {}, error: null }`. `storage.js` uses the exact keys from Global Constraints, guards `typeof window` and corrupt JSON by returning `createInitialState()`/`null`.

- [ ] **Step 4: Implement property utilities**
Deductions exactly: advance > 6 → 30; duplicateFlag → 20; no `inspectedAt` → 20; `!landlord.idChecked` → 15; `!inspection?.items.utilitiesConfirmed` → 10; priceOutlier → 5; reportCount > 0 → 10. Clamp 0–100. Band: `>=85` low, `>=60` medium, else high. Every deduction produces one factor with `label`, `deduction`, `detail`. `filterProperties` treats missing filters as no constraint; `savedOnly` requires `savedIds`; `sortProperties` returns a new sorted array.

- [ ] **Step 5: Run tests to verify they pass**
Run: `npm.cmd test -- --run src/utils/propertyUtils.test.js`
Expected: PASS (5 tests).

- [ ] **Step 6: Commit**
```bash
git checkout -b feat/task-2-data-utilities
git add src/data src/services src/utils && git commit -m "feat: add seeded demo data and property utilities"
git checkout main && git merge --ff-only feat/task-2-data-utilities
```

---

### Task 3: Form validation utilities

**Files:**
- Create: `src/utils/validation.js`, `src/utils/validation.test.js`

**Interfaces:**
- Consumes: nothing from Task 2.
- Produces:
  - `validateViewingRequest(values, today = new Date())` → `{ valid: boolean, errors: { date?: string, phone?: string, message?: string } }`.
  - `validateListingDraft(draft)` → `{ valid, errors }` with keys `title`, `type`, `bedrooms`, `bathrooms`, `area`, `monthlyRent`, `advanceMonths`, `photos`, `idType`, `idNumber`, `declaration`.
  - `validateResetPassword(values)` → `{ valid, errors: { password?, confirm? } }`.

- [ ] **Step 1: Write failing validation tests**
```js
import { describe, expect, it } from 'vitest';
import { validateViewingRequest, validateListingDraft, validateResetPassword } from './validation';

const base = { date: '2026-11-30', time: '10:00 AM – 11:00 AM', phone: '0245550187', message: 'I would like to check the water supply.' };

describe('validateViewingRequest', () => {
  it('accepts a complete future request', () => {
    expect(validateViewingRequest(base, new Date('2026-11-27T00:00:00Z')).valid).toBe(true);
  });
  it('rejects past date and incomplete phone without altering values', () => {
    const result = validateViewingRequest({ ...base, date: '2026-11-01', phone: '024' }, new Date('2026-11-27T00:00:00Z'));
    expect(result.valid).toBe(false);
    expect(result.errors.date).toMatch(/future/i);
    expect(result.errors.phone).toBeTruthy();
    expect(base.phone).toBe('0245550187');
  });
  it('rejects a message over 400 characters', () => {
    expect(validateViewingRequest({ ...base, message: 'x'.repeat(401) }).valid).toBe(false);
  });
});

describe('validateListingDraft', () => {
  it('requires 4 photos and a declaration', () => {
    const result = validateListingDraft({ title: 'Flat', type: 'Apartment / Flat', bedrooms: 2, bathrooms: 2, area: 'East Legon', monthlyRent: 3200, advanceMonths: 6, photos: [], idType: 'National ID', idNumber: 'GHA-000000000-0', declaration: false });
    expect(result.errors.photos).toBeTruthy();
    expect(result.errors.declaration).toBeTruthy();
  });
});

describe('validateResetPassword', () => {
  it('requires 12 characters and matching confirmation', () => {
    const result = validateResetPassword({ password: 'short', confirm: 'different' });
    expect(result.errors.password).toMatch(/12 characters/i);
    expect(result.errors.confirm).toMatch(/match/i);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/utils/validation.test.js` — expected FAIL.

- [ ] **Step 3: Implement validators**
Use `/^0\d{9}$/` for Ghana phone; require date strictly after `today` (compare `YYYY-MM-DD` strings after normalising `today` to local date); message ≤ 400 characters; monthlyRent > 0; advanceMonths ≥ 1; photos length ≥ 4; declaration true. Return only failing error keys. Never mutate input.

- [ ] **Step 4: Run tests to verify they pass**
Run: `npm.cmd test -- --run src/utils/validation.test.js` — expected PASS.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-3-validation
git add src/utils/validation.js src/utils/validation.test.js && git commit -m "feat: add viewing, listing and password validation"
git checkout main && git merge --ff-only feat/task-3-validation
```

---

### Task 4: State providers, reducer guards and demo role routes

**Files:**
- Create: `src/state/actions.js`, `src/state/reducer.js`, `src/state/AppDataProvider.jsx`, `src/state/AuthProvider.jsx`, `src/components/layout/RoleRoute.jsx`, `src/state/reducer.test.js`, `src/state/AuthProvider.test.jsx`, `tests/AppProviders.jsx`

**Interfaces:**
- Consumes: `createInitialState()` (Task 2), `loadState`/`saveState` (Task 2), storage keys (Global Constraints).
- Produces:
  - `appReducer(state, action)` and `initialAppState` for tests.
  - `useAppData()` → `{ state, dispatch }`.
  - `useAuth()` → `{ session, signIn, signOut, setRole, sendResetLink, resetPassword }`; `session = { signedIn, role, email, name, remember }`; role ∈ `'renter'|'landlord'|'inspector'|'admin'`.
  - Action type constants exported from `actions.js`: `PROPERTY/SAVE`, `PROPERTY/UNSAVE`, `REQUEST/CREATE`, `REQUEST/RESPOND`, `REQUEST/RESCHEDULE`, `LISTING/SUBMIT`, `LISTING/UPDATE`, `INSPECTION/COMPLETE`, `ADMIN/VERIFY`, `ADMIN/REQUEST_CHANGES`, `ADMIN/KEEP_BOTH`, `ADMIN/REMOVE_ONE`, `ADMIN/RESOLVE_HIGH_RISK`, `REPORT/SUBMIT`, `ESCROW/START`, `ESCROW/FAIL`, `ESCROW/CHECKS`, `ESCROW/HANDOVER`, `ESCROW/RETRY`, `NOTIFICATION/READ`.
  - `<RoleRoute allow={['admin']}><Page /></RoleRoute>`.
  - `AppProviders` test helper exported from `tests/AppProviders.jsx`, wrapping children in `AuthProvider` then `AppDataProvider`.

- [ ] **Step 1: Write failing reducer and guard tests**
```js
import { describe, expect, it } from 'vitest';
import { appReducer, initialAppState } from './reducer';
import * as A from './actions';

const allowAll = { premisesMatchPhotos: true, utilitiesConfirmed: true, landlordIdChecked: true, advanceWithinPolicy: true, noDuplicateListing: true };

describe('role guards', () => {
  it('denies verify from a renter', () => {
    const next = appReducer(initialAppState, { type: A['ADMIN/VERIFY'], id: 'RS-442', actorRole: 'renter' });
    expect(next).toBe(initialAppState);
  });
  it('denies inspection completion from a landlord', () => {
    const next = appReducer(initialAppState, { type: A['INSPECTION/COMPLETE'], id: 'RS-442', actorRole: 'landlord', items: allowAll, notes: 'Checked' });
    expect(next).toBe(initialAppState);
  });
});

describe('inspection and policy gates', () => {
  it('denies approval with an incomplete checklist', () => {
    const next = appReducer(initialAppState, { type: A['INSPECTION/COMPLETE'], id: 'RS-442', actorRole: 'inspector', items: { ...allowAll, utilitiesConfirmed: false }, notes: 'Water not running' });
    expect(next).toBe(initialAppState);
  });
  it('denies verification while advance exceeds 6 months', () => {
    const inspected = appReducer(initialAppState, { type: A['INSPECTION/COMPLETE'], id: 'RS-442', actorRole: 'inspector', items: allowAll, notes: 'All checks passed on site.' });
    const next = appReducer(inspected, { type: A['ADMIN/VERIFY'], id: 'RS-442', actorRole: 'admin' });
    expect(next).toBe(inspected);
  });
  it('records only one escrow hold after a failed simulation is retried', () => {
    const held = appReducer(initialAppState, { type: A['ESCROW/START'], amount: 19200, actorRole: 'renter' });
    const failed = appReducer(held, { type: A['ESCROW/FAIL'], actorRole: 'renter', error: 'connection interrupted' });
    const retried = appReducer(failed, { type: A['ESCROW/RETRY'], amount: 19200, actorRole: 'renter' });
    expect(retried.escrow.attempts).toBe(1);
    expect(retried.escrow.status).toBe('held');
    expect(retried.notifications.filter(n => /deposit held/i.test(n.message))).toHaveLength(1);
  });
  it('saves and unsaves a property', () => {
    const saved = appReducer(initialAppState, { type: A['PROPERTY/SAVE'], id: 'RS-2894' });
    expect(saved.savedPropertyIds).toContain('RS-2894');
    expect(appReducer(saved, { type: A['PROPERTY/UNSAVE'], id: 'RS-2894' }).savedPropertyIds).not.toContain('RS-2894');
  });
});
```
Also add `src/state/AuthProvider.test.jsx` rendering `AuthProvider` with a probe component and asserting `signIn({ email: 'a@b.gh', role: 'admin' })` sets `session.role === 'admin'` and `signOut()` clears it.

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/state` — expected FAIL.

- [ ] **Step 3: Implement actions, reducer and providers**
Reducer must guard `actorRole` for `INSPECTION/COMPLETE` (`inspector`), `ADMIN/*` (`admin`), `LISTING/*` (`landlord`), `REQUEST/*` and `ESCROW/*` (`renter` except landlord request responses). `INSPECTION/COMPLETE` requires all five items true and `notes.trim().length >= 10`; sets `inspectedAt` to a supplied `date` (default today ISO) and status `inspection_complete`. `ADMIN/VERIFY` requires status `inspection_complete`, `property.advanceMonths <= 6` and `!property.duplicateFlag`; sets status `verified`, `verifiedAt` and a review record. `ADMIN/REQUEST_CHANGES` sets `changes_requested` and stores reasons. `ESCROW/START` sets `status: 'held'` and `attempts: 1` once only; `ESCROW/FAIL` records an error without incrementing attempts; `ESCROW/RETRY` is a no-op when already held and restores `held` after a failure without adding a second hold notification. Every accepted action appends a notification. Providers persist via Task 2 storage service on state/session change; `AuthProvider` exposes demo-only methods (no password verification) and `RoleRoute` redirects unauthorised sessions to `/login`.

- [ ] **Step 4: Run tests to verify they pass**
Run: `npm.cmd test -- --run src/state` — expected PASS.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-4-state
git add src/state src/components/layout/RoleRoute.jsx && git commit -m "feat: add guarded demo state and auth providers"
git checkout main && git merge --ff-only feat/task-4-state
```

---

### Task 5: Design-system primitives and app layouts

**Files:**
- Create: `src/components/ui/Button.jsx`, `Badge.jsx`, `Card.jsx`, `Field.jsx`, `Modal.jsx`, `Skeleton.jsx`, `StatusPill.jsx`, `src/components/layout/SiteHeader.jsx`, `SiteFooter.jsx`, `PublicLayout.jsx`, `DashboardLayout.jsx`, `src/components/ui/*.test.jsx`, `src/styles/components.css`

**Interfaces:**
- Consumes: tokens (Task 1), `useAuth()` (Task 4).
- Produces:
  - `<Button variant="primary|secondary|ghost|danger" size="sm|md|lg" loading={bool}>` forwarding native button props.
  - `<Badge tone="navy|blue|green|amber|red" children>`; `<StatusPill status={property.status}>`.
  - `<Card>`, `<Field label htmlFor error hint>`, `<Modal open onClose title>`, `<Skeleton lines={n}>`.
  - `<PublicLayout>` with header/main/footer; `<DashboardLayout role="renter|landlord|inspector|admin">` with sidebar nav.

- [ ] **Step 1: Write failing component tests**
```jsx
import { render, screen } from '@testing-library/react';
import Button from './Button';
import Field from './Field';
import Modal from './Modal';

test('button exposes loading state and cannot be clicked while loading', () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Search</Button>);
  const button = screen.getByRole('button', { name: /search/i });
  expect(button).toBeDisabled();
});
test('field associates label, hint and error', () => {
  render(<Field label="Email address" htmlFor="email" hint="Use your registered email" error="Required"><input id="email" /></Field>);
  expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
  expect(screen.getByText(/use your registered email/i)).toBeInTheDocument();
  expect(screen.getByText(/required/i)).toBeInTheDocument();
});
test('modal is labelled and closes via button', () => {
  const onClose = vi.fn();
  render(<Modal open onClose={onClose} title="Request a viewing">Body</Modal>);
  expect(screen.getByRole('dialog', { name: /request a viewing/i })).toBeInTheDocument();
  screen.getByRole('button', { name: /close/i }).click();
  expect(onClose).toHaveBeenCalled();
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/components/ui` — expected FAIL.

- [ ] **Step 3: Implement primitives and layouts**
Use semantic `<header>`, `<main>`, `<footer>`, `<nav aria-label>`; `Modal` moves focus to dialog, closes on Escape, restores focus on unmount, renders nothing when `open === false`; `Button` uses `type="button"` by default; all interactive elements have visible `:focus-visible` styles from `base.css`. `SiteHeader` shows RentSafe Ghana brand, public nav (`Browse`, `How verification works`, `List a property`) and role-aware dashboard/auth links; mobile nav collapses to a labelled menu button. `SiteFooter` uses the exact footer strings from the copy inventory. `DashboardLayout` shows role-specific nav and a "Prototype · Sample details · No real payments" banner.

- [ ] **Step 4: Run tests to verify they pass**
Run: `npm.cmd test -- --run src/components/ui` — expected PASS.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-5-ui-primitives
git add src/components src/styles/components.css && git commit -m "feat: add design system primitives and layouts"
git checkout main && git merge --ff-only feat/task-5-ui-primitives
```

---

### Task 6: Home page with search, featured rentals and verification explainer

**Files:**
- Create: `src/pages/HomePage.jsx`, `src/components/properties/PropertyCard.jsx`, `src/components/properties/PropertyCard.test.jsx`, `src/pages/HomePage.test.jsx`
- Modify: `src/App.jsx` (wire `/` to `HomePage`, wrap in `PublicLayout`)

**Interfaces:**
- Consumes: `useAppData()` (Task 4), `Button`/`Badge`/`Card` (Task 5), `filterProperties`, `calculateTrustScore` (Task 2), copy inventory.
- Produces: `<PropertyCard property onSave isSaved>`; `<HomePage>` navigates to `/browse?area=...&type=...&maxPrice=...` on Search.

- [ ] **Step 1: Write failing tests**
```jsx
test('hero and search are present', () => {
  render(<MemoryRouter><AppProviders><HomePage /></AppProviders></MemoryRouter>);
  expect(screen.getByRole('heading', { name: /find verified rentals you can trust/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/location/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/property type/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/monthly budget/i)).toBeInTheDocument();
});
test('search navigates with filters', async () => {
  // user selects East Legon + Apartment, clicks Search, assert location.pathname === '/browse' and search params include area, type, maxPrice
});
test('property card shows rent, trust band and advance term', () => {
  render(<PropertyCard property={clean} onSave={vi.fn()} isSaved={false} />);
  expect(screen.getByText(/GH₵ 3,200/)).toBeInTheDocument();
  expect(screen.getByText(/trust score 100 · low risk/i)).toBeInTheDocument();
  expect(screen.getByText(/6 months advance requested/i)).toBeInTheDocument();
});
```
Define `clean` from `createInitialState()` and `AppProviders` as a test helper wrapping `AppDataProvider` + `AuthProvider`.

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/HomePage.test.jsx src/components/properties/PropertyCard.test.jsx` — expected FAIL.

- [ ] **Step 3: Implement HomePage and PropertyCard**
Include exact copy: badge `SAMPLE LISTINGS PLATFORM DEMO`, hero heading/subhead, trust strip, three trust cards, `Featured Rentals` with `Sample listings` and `View all verified properties`, three-step `Submit → Inspect → Verify` explainer, `Rent with more confidence` and `Never Pay Viewing Fees to Unverified Agents`. Search fields are labelled selects/inputs with exact placeholder values from the inventory. Featured cards come from seeded properties, not hardcoded JSX. Card shows image (or labelled placeholder), `Inspected by RentSafe`, rent, beds/baths, trust band, advance term, landlord ID status, save and `View details` actions.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/HomePage.test.jsx src/components/properties/PropertyCard.test.jsx` then `npm.cmd run dev`; open `/` in browser at 390px and 1280px; confirm no console errors and hero/search/cards visible.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-6-home
git add src/pages/HomePage.jsx src/components/properties src/App.jsx && git commit -m "feat: build home page and property cards"
git checkout main && git merge --ff-only feat/task-6-home
```

---

### Task 7: Browse listings with working filters, sorting and empty state

**Files:**
- Create: `src/components/properties/FilterPanel.jsx`, `src/pages/BrowsePage.jsx`, `src/pages/BrowsePage.test.jsx`
- Modify: `src/App.jsx` (`/browse`)

**Interfaces:**
- Consumes: `filterProperties`, `sortProperties` (Task 2), `PropertyCard` (Task 6), `useAppData` (Task 4), URL search params.
- Produces: `<FilterPanel filters onChange onClear resultCount>` with filter keys matching Task 2 exactly.

- [ ] **Step 1: Write failing tests**
```jsx
test('changing a filter updates visible results', async () => {
  render(<MemoryRouter initialEntries={['/browse']}><AppProviders><BrowsePage /></AppProviders></MemoryRouter>);
  expect(screen.getByText(/rentals/i)).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText(/property type/i), 'Apartment / Flat');
  expect(screen.getAllByText(/apartment \/ flat/i).length).toBeGreaterThan(0);
});
test('shows actionable empty state when nothing matches', () => {
  render(<MemoryRouter initialEntries={['/browse?maxPrice=1']}><AppProviders><BrowsePage /></AppProviders></MemoryRouter>);
  expect(screen.getByRole('heading', { name: /no homes match yet/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /clear filters and search/i })).toBeInTheDocument();
});
test('sort control changes order', async () => {
  // select "Price: low to high" and assert first card rent <= second card rent
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/BrowsePage.test.jsx` — expected FAIL.

- [ ] **Step 3: Implement BrowsePage and FilterPanel**
Read initial filters from `useSearchParams` so Home Search deep-links work. Render exact filter labels from the inventory (Price Range, Area / Neighborhood with counts, Property Type, Bedrooms, Verification Status, Maximum Risk Level), active chips with `✕` to remove, `Clear filters`, `Sort by:` with `Recommended`, price ascending/descending, trust descending, newest. Show `Showing {n} rentals` and `Showing 1 - {n} of {n} rentals` dynamically (not the static 24). Empty state uses exact copy and buttons `Increase your budget range.`, `Try fewer bedrooms or clear this filter.`, `Clear filters and search`.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/BrowsePage.test.jsx`; verify `/browse` at 320px and 1024px in browser: filter drawer works, cards reflow, no horizontal scroll.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-7-browse
git add src/pages/BrowsePage.jsx src/components/properties/FilterPanel.jsx && git commit -m "feat: add working property search and filters"
git checkout main && git merge --ff-only feat/task-7-browse
```

---

### Task 8: Property details, verification report and viewing requests

**Files:**
- Create: `src/components/properties/PropertyGallery.jsx`, `VerificationTimeline.jsx`, `TrustReport.jsx`, `ViewingRequestModal.jsx`, `src/pages/PropertyDetailPage.jsx`, `src/pages/PropertyDetailPage.test.jsx`
- Modify: `src/App.jsx` (`/property/:id`)

**Interfaces:**
- Consumes: `calculateTrustScore`, `getVerificationSteps` (Task 2), `validateViewingRequest` (Task 3), `REQUEST/CREATE` (Task 4), `Modal`/`Button` (Task 5).
- Produces: `<PropertyDetailPage>` with gallery, trust report, timeline, landlord panel, amenities, sticky CTA and viewing modal.

- [ ] **Step 1: Write failing tests**
```jsx
test('renders verification timeline and audit factors', () => {
  render(<MemoryRouter initialEntries={['/property/RS-2894']}><AppProviders><PropertyDetailPage /></AppProviders></MemoryRouter>);
  expect(screen.getByText(/verification timeline/i)).toBeInTheDocument();
  expect(screen.getByText(/trust score 100 \/ 100 · low risk/i)).toBeInTheDocument();
  expect(screen.getByText(/not a guarantee of safety/i)).toBeInTheDocument();
});
test('invalid viewing request is not sent and preserves values', async () => {
  // open modal, enter past date and phone '024', click Send viewing request
  expect(screen.getByText(/the viewing request has not been sent/i)).toBeInTheDocument();
  expect(screen.getByDisplayValue('024')).toBeInTheDocument();
});
test('completed viewing request creates a request and confirms', async () => {
  // submit valid values, assert confirmation copy 'Viewing request sent' and state.requests length grows
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/PropertyDetailPage.test.jsx` — expected FAIL.

- [ ] **Step 3: Implement detail page and subcomponents**
Use copy inventory for breadcrumb, `About This Premise`, `AUDITED AMENITIES & INFRASTRUCTURE`, `Duplicate Listing Audit: Passed` (only when no duplicate), tenant feedback only where seeded, `6 months advance requested (GH₵ 19,200 total)` computed from `monthlyRent * advanceMonths`. Timeline comes from `getVerificationSteps`. Trust report lists every factor with deduction and the exact disclaimer. Gallery supports thumbnail selection, `Photos (n)`, `Video tour`, full-screen view and labelled demo placeholders when no real media. Viewing modal has `Preferred date`, `Preferred time`, `Message to landlord`, `Contact phone` with 400-char counter and validation; success creates a request in app state.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/PropertyDetailPage.test.jsx`; verify `/property/RS-2894` at 390px and 1440px: gallery, sticky CTA, modal keyboard access, no console errors.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-8-property-details
git add src/components/properties src/pages/PropertyDetailPage.jsx && git commit -m "feat: add property details and viewing requests"
git checkout main && git merge --ff-only feat/task-8-property-details
```

---

### Task 9: Authentication pages and demo role switcher

**Files:**
- Create: `src/pages/auth/LoginPage.jsx`, `SignupPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `src/components/auth/DemoRoleSwitcher.jsx`, `src/pages/auth/*.test.jsx`
- Modify: `src/App.jsx` (`/login`, `/signup`, `/forgot-password`, `/reset-password`)

**Interfaces:**
- Consumes: `useAuth()` (Task 4), `validateResetPassword` (Task 3), `Field`/`Button` (Task 5).
- Produces: demo-only sign-in/sign-up/recovery flows; `DemoRoleSwitcher` sets active role.

- [ ] **Step 1: Write failing tests**
```jsx
test('login pre-fills demo credentials for selected role', async () => {
  render(<MemoryRouter><AppProviders><LoginPage /></AppProviders></MemoryRouter>);
  await userEvent.click(screen.getByRole('button', { name: /inspector/i }));
  expect(screen.getByLabelText(/email address/i)).toHaveValue('inspector@demo.rensafe.gh');
});
test('password reset validation blocks weak password', async () => {
  render(<MemoryRouter><AppProviders><ResetPasswordPage /></AppProviders></MemoryRouter>);
  await userEvent.type(screen.getByLabelText(/new password/i), 'short');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'short');
  await userEvent.click(screen.getByRole('button', { name: /save new password/i }));
  expect(screen.getByText(/at least 12 characters/i)).toBeInTheDocument();
});
test('unauthorised role route redirects to login', () => {
  render(<MemoryRouter initialEntries={['/admin']}><AppProviders><RoleRoute allow={['admin']}><div>Admin</div></RoleRoute></AppProviders></MemoryRouter>);
  expect(screen.queryByText('Admin')).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/auth` — expected FAIL.

- [ ] **Step 3: Implement auth pages**
Exact copy from inventory: `Sign in to access your verified rental account`, `Prototype Environment` disclaimer, role blurbs, `Identity checks happen separately. Signing up does not create a verified badge.`, reset sent/instructions/recovered screens. Demo credentials per role are fixed sample strings; never store or display real passwords. `DemoRoleSwitcher` renders four role buttons with `Selected: {role}` and `Demo roles are for test exploration only, not real permissions.`

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/auth`; verify login at 390px and 1280px, role switching changes dashboard links, no console errors.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-9-auth
git add src/pages/auth src/components/auth && git commit -m "feat: add demo authentication and role switcher"
git checkout main && git merge --ff-only feat/task-9-auth
```

---

### Task 10: Renter dashboard, requests, reports and handover

**Files:**
- Create: `src/pages/renter/RenterDashboardPage.jsx`, `RequestsPage.jsx`, `ReportPage.jsx`, `HandoverPage.jsx`, `AccountPage.jsx`, `src/pages/renter/*.test.jsx`
- Modify: `src/App.jsx` (renter routes), `src/state/reducer.js` (request/report/escrow action completeness if needed)

**Interfaces:**
- Consumes: `useAppData()`, `useAuth()`, `REQUEST/RESPOND`, `REQUEST/RESCHEDULE`, `REPORT/SUBMIT`, `ESCROW/*` (Task 4), `validateViewingRequest` (Task 3).
- Produces: working renter workflows.

- [ ] **Step 1: Write failing tests**
```jsx
test('saved properties appear on renter dashboard', () => {
  // dispatch PROPERTY/SAVE for RS-2894, render dashboard, assert title present
});
test('report submission creates a case and shows saved state', async () => {
  // fill 'What happened?', choose issue type, submit, assert 'Your report has been saved for review.'
});
test('escrow retry after a failed simulation does not duplicate hold', () => {
  // dispatch ESCROW/START, ESCROW/FAIL, then ESCROW/RETRY; assert attempts === 1 and one hold notification
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/renter` — expected FAIL.

- [ ] **Step 3: Implement renter pages**
Dashboard overview with saved properties, requests and quick actions. Requests page supports `Open selected request`, `Reschedule viewing`, `Cancel viewing`, `Manage your visit`, `Wrong address?`, `Report a problem`. Reports page uses exact support copy, issue types and evidence upload UI (file input, local preview only, no upload to server). Handover page shows 4-stage demonstration lifecycle, walkthrough checks and `Confirm walkthrough and move-in`; every money state labelled `Prototype · Sample details · No real payments`. Account page shows demo role and sign-out.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/renter`; verify at 390px and 1024px that status updates appear immediately.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-10-renter
git add src/pages/renter && git commit -m "feat: build renter dashboard and workflows"
git checkout main && git merge --ff-only feat/task-10-renter
```

---

### Task 11: Landlord dashboard, submission and corrections

**Files:**
- Create: `src/pages/landlord/LandlordDashboardPage.jsx`, `ListingFormPage.jsx`, `ListingStatusPage.jsx`, `src/pages/landlord/*.test.jsx`
- Modify: `src/App.jsx` (landlord routes)

**Interfaces:**
- Consumes: `LISTING/SUBMIT`, `LISTING/UPDATE`, `REQUEST/RESPOND` (Task 4), `validateListingDraft` (Task 3).
- Produces: 4-step landlord submission with validation and status tracking.

- [ ] **Step 1: Write failing tests**
```jsx
test('24-month advance request is flagged before submission', async () => {
  // fill required fields with advanceMonths 24, submit, assert 'Advance policy flag' and status not verified
});
test('submission requires 4 photos and declaration', async () => {
  // submit empty draft, assert photo and declaration errors
});
test('landlord cannot verify own listing', () => {
  const next = appReducer(state, { type: A['ADMIN/VERIFY'], id: 'RS-901', actorRole: 'landlord' });
  expect(next).toBe(state);
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/landlord` — expected FAIL.

- [ ] **Step 3: Implement landlord pages**
Steps exactly: `1. Property Details`, `2. Rental Pricing & Advance`, `3. Photos & Video`, `4. Landlord Identification`, plus declaration. Image/video inputs store local previews only; show `PNG, JPG up to 10MB each` and `Optional 1-minute video increases renter trust score.` Status page shows `Submission received`, `Next: inspection scheduling`, or `Changes requested • advance term needs review` with the three Figma correction steps and `Edit and resubmit`. Listing response actions accept/suggest viewing times. Never set `verified` or `inspection_complete` from a landlord action.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/landlord`; verify form at 390px and 1440px, validation messages visible and keyboard accessible.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-11-landlord
git add src/pages/landlord && git commit -m "feat: build landlord submission and management"
git checkout main && git merge --ff-only feat/task-11-landlord
```

---

### Task 12: Inspector dashboard and 5-point checklist

**Files:**
- Create: `src/pages/inspector/InspectorDashboardPage.jsx`, `InspectionPage.jsx`, `src/pages/inspector/*.test.jsx`
- Modify: `src/App.jsx` (inspector routes)

**Interfaces:**
- Consumes: `INSPECTION/COMPLETE` (Task 4), `calculateTrustScore` (Task 2), exact checklist keys from Task 2.
- Produces: assigned-inspection workflow with approve/request-changes.

- [ ] **Step 1: Write failing tests**
```jsx
test('all five checklist items and notes are required', async () => {
  // render inspection for RS-442, click 'Approve and verify', assert no state change and error text
});
test('completed checklist sends listing to admin review, not verified', async () => {
  // check all five, type notes >= 10 chars, approve, assert status 'inspection_complete' and admin review note
});
test('request changes records reasons', async () => {
  // request changes with reason, assert 'changes requested' copy and reason stored
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/inspector` — expected FAIL.

- [ ] **Step 3: Implement inspector pages**
Exactly five checklist labels from the design resolution: `Premises match the photos`, `Utilities confirmed`, `Landlord ID checked`, `Advance within the 6-month demo policy`, `No duplicate listing found`. Each has its copy-inventory detail text. Notes field shows `0 / 400` counter and `Required for verification`. `Approve and verify` is disabled/guarded until all five are checked and notes are non-empty; on success show `Inspection approved` and explain `Sent to administrator for final verification`. Provide separate `Request changes` action with required reason. Show `Moderation guidance` text from inventory.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/inspector`; verify checklist at 390px and 1024px; no console errors.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-12-inspector
git add src/pages/inspector && git commit -m "feat: build inspector checklist workflow"
git checkout main && git merge --ff-only feat/task-12-inspector
```

---

### Task 13: Administrator dashboard, moderation queues and alerts

**Files:**
- Create: `src/pages/admin/AdminDashboardPage.jsx`, `ReviewPage.jsx`, `src/pages/admin/*.test.jsx`
- Modify: `src/App.jsx` (admin routes)

**Interfaces:**
- Consumes: `ADMIN/VERIFY`, `ADMIN/REQUEST_CHANGES`, `ADMIN/KEEP_BOTH`, `ADMIN/REMOVE_ONE`, `ADMIN/RESOLVE_HIGH_RISK` (Task 4), `calculateTrustScore` (Task 2).
- Produces: working admin moderation.

- [ ] **Step 1: Write failing tests**
```jsx
test('admin can verify an inspection-complete policy-compliant listing', () => {
  const allTrue = { premisesMatchPhotos: true, utilitiesConfirmed: true, landlordIdChecked: true, advanceWithinPolicy: true, noDuplicateListing: true };
  const inspected = appReducer(initialAppState, { type: A['INSPECTION/COMPLETE'], id: 'RS-771', actorRole: 'inspector', items: allTrue, notes: 'All verified on site.' });
  const verified = appReducer(inspected, { type: A['ADMIN/VERIFY'], id: 'RS-771', actorRole: 'admin' });
  expect(verified.properties.find(p => p.id === 'RS-771').status).toBe('verified');
});
test('duplicate review actions update state', () => {
  const kept = appReducer(initialAppState, { type: A['ADMIN/KEEP_BOTH'], ids: ['RS-901'] });
  expect(kept.notifications.length).toBeGreaterThan(initialAppState.notifications.length);
});
test('high-risk review can be actioned', () => {
  const next = appReducer(initialAppState, { type: A['ADMIN/RESOLVE_HIGH_RISK'], id: 'RS-771', decision: 'hold', actorRole: 'admin' });
  expect(next).not.toBe(initialAppState);
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/pages/admin` — expected FAIL.

- [ ] **Step 3: Implement admin pages**
Portfolio overview shows seeded counts derived from state (total, verified, flagged duplicates, high-risk) with exact inventory labels. Duplicate queue shows RS-901 / Madina Old Road pair with `Keep both`, `Remove one` and `Review duplicate evidence`. High-risk queue shows RS-442, RS-319, RS-771 with `Review`, `Policy Alert`, `Advance Limit Exceeded`, `Renter Protection Hold`. Review page supports verification decisions only for `inspection_complete` records, otherwise explains what is missing. All admin actions require `actorRole: 'admin'` from the demo session.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/pages/admin`; verify admin dashboard at 768px and 1440px, tables reflow into cards on mobile.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-13-admin
git add src/pages/admin && git commit -m "feat: build admin moderation dashboard"
git checkout main && git merge --ff-only feat/task-13-admin
```

---

### Task 14: Walkthrough player, property video tours, map and motion polish

**Files:**
- Create: `src/components/media/WalkthroughPlayer.jsx`, `PropertyVideoTour.jsx`, `AreaMap.jsx`, `src/components/media/WalkthroughPlayer.test.jsx`, `src/styles/motion.css`, `public/assets/README.md`
- Modify: `src/pages/HomePage.jsx`, `src/pages/PropertyDetailPage.jsx`, `src/styles/components.css`

**Interfaces:**
- Consumes: `motion` (installed Task 1), copy inventory, `prefers-reduced-motion` rule (Task 1).
- Produces: `<WalkthroughPlayer>` with scene list, `<PropertyVideoTour property>`, `<AreaMap area>`.

- [ ] **Step 1: Write failing tests**
```jsx
test('walkthrough has play, pause, replay and captions', async () => {
  render(<WalkthroughPlayer />);
  expect(screen.getByRole('button', { name: /play walkthrough/i })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /play walkthrough/i }));
  expect(screen.getByText(/scene 1/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /pause/i })).toBeInTheDocument();
  expect(screen.getByText(/transcript/i)).toBeInTheDocument();
});
test('walkthrough is explicitly labelled demonstration', () => {
  render(<WalkthroughPlayer />);
  expect(screen.getByText(/demonstration walkthrough/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**
Run: `npm.cmd test -- --run src/components/media` — expected FAIL.

- [ ] **Step 3: Implement media components**
`WalkthroughPlayer` plays seven slides matching the master prompt scenes (problem → discover → examine → verification → viewing → inspection → identity/CTA) with play/pause/next/previous/replay, caption text per slide, keyboard arrows, progress indicator, poster generated locally as SVG/CSS, and a full text transcript. It is labelled `Demonstration walkthrough — no rendered video supplied`. `PropertyVideoTour` renders a `<video>` with poster when `property.videoTour.src` exists, otherwise a clearly labelled `Demonstration footage placeholder` upload slot. `AreaMap` is a schematic SVG with sample area labels from the seed data and a caption `Schematic sample locations — not precise property coordinates`. Add subtle `motion` page/modal/list transitions and card hover effects in `motion.css`, all disabled by the reduced-motion rule. Attempt Figma image export if MCP access allows; otherwise create local SVG placeholders in `public/assets/` and document them in `public/assets/README.md`.

- [ ] **Step 4: Run tests and browser check**
Run: `npm.cmd test -- --run src/components/media`; verify homepage walkthrough controls and property detail video slot at 390px and 1280px; confirm no autoplay audio.

- [ ] **Step 5: Commit**
```bash
git checkout -b feat/task-14-media-motion
git add src/components/media src/styles/motion.css public/assets && git commit -m "feat: add walkthrough, video tours, map and motion"
git checkout main && git merge --ff-only feat/task-14-media-motion
```

---

### Task 15: Full verification, documentation and production build

**Files:**
- Create: `docs/team-roles.md`, `docs/milestones.md`, `docs/testing-report.md`, `docs/deployment.md`, `docs/design-decisions.md`, `docs/qa/bug-log.md`
- Modify: `README.md`, `docs/testing-report.md`, `package.json` only if a script fix is needed

**Interfaces:**
- Consumes: all prior tasks.
- Produces: verified build and honest documentation.

- [ ] **Step 1: Write full test suite run**
Run: `npm.cmd test -- --run`
Expected: all tests PASS. Record the exact summary line in `docs/testing-report.md`.

- [ ] **Step 2: Run coverage and inspect gaps**
Run: `npm.cmd run coverage`
Expected: exits 0; record uncovered critical paths if any. Do not claim 100% coverage.

- [ ] **Step 3: Run production build and preview**
Run: `npm.cmd run build` then `npm.cmd run preview`
Expected: build exits 0 with `dist/` output; preview serves the app.

- [ ] **Step 4: Browser verification at four widths**
Open preview at 320, 768, 1024 and 1440 px. Check: home, browse filters, property details + viewing modal, login role switch, landlord submission validation, inspector checklist, admin queue actions, walkthrough controls. Record pass/fail and any issue in `docs/testing-report.md` and `docs/qa/bug-log.md` with actual observed results only.

- [ ] **Step 5: Write documentation**
`README.md`: setup, scripts, architecture, demo-data disclaimer, Figma source, `npm.cmd` note. `docs/team-roles.md`: PM / Frontend / UI-UX / QA role template with names and dates `TBD`. `docs/milestones.md`: Phases 1–10 from the master prompt with tasks, responsible role, expected output, target date `TBD`, status and outstanding issues. `docs/design-decisions.md`: chosen localStorage approach, derived trust score, demo role guards. `docs/deployment.md`: `npm.cmd run build`, static host instructions, environment variables none, deployment status `not deployed — awaiting team approval and host credentials`.

- [ ] **Step 6: Final commit**
```bash
git add docs README.md && git commit -m "docs: add QA, milestone and deployment documentation"
```

---

## Self-Review Notes

- Spec coverage: foundation (1), discovery (2,3,6,7,8), roles/auth (4,9,10,11,12,13), premium layer (14), testing/docs/deployment prep (15). Git branching is in every task's commit step.
- Review Focus mapping: role escalation → Task 4; incomplete inspection/advance flag → Tasks 4, 12, 13; invalid viewing request → Tasks 3, 8; empty results → Task 7; escrow double-record → Tasks 4, 10.
- Type consistency: `filterProperties`/`sortProperties`/`calculateTrustScore` signatures fixed in Task 2 and reused verbatim; five checklist keys fixed in Task 2 and reused in Tasks 12/13; action constants fixed in Task 4 and reused in later tests.
- Known limitation: Figma MCP starter rate limit prevented a full token sweep; additional state colours are derived from confirmed tokens and documented in `docs/design-decisions.md`.

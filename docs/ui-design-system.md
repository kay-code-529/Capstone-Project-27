# RentSafe Ghana UI Design System

**Status:** Planned extension of the existing React/CSS system. This document records decisions; it does not claim the upgraded components exist yet.

## Direction

Restrained institutional property-technology, not generic SaaS. One cinematic homepage moment, quiet data-dense dashboards, strong typographic hierarchy, layered property imagery, clear verification states, and purposeful motion. Avoid excessive gradients, glassmorphism, decorative 3D, and invented marketing claims.

## Confirmed Figma tokens

| Token | Value | Current CSS variable |
|---|---|---|
| Primary navy | `#00152F` | `--navy` |
| Page background | `#F7F9FF` | `--page` |
| Surface | `#FFFFFF` | `--surface` |
| Secondary text | `#43474E` | `--text-secondary` |
| Input text | `#121D26` | `--input-text` |
| Border | `#C4C6CF` | `--border` |
| Light-blue badge | `#E4EFFD` | `--badge` |
| Card radius | `8px` | `--radius-card` |
| Pill radius | `9999px` | `--radius-pill` |
| Subtle shadow | `0 1px 1px rgba(0,0,0,.05)` | `--shadow-subtle` |
| Display font | Poppins Bold, fallback | `--font-display` |
| UI font | Inter, fallback | `--font-ui` |

## Derived tokens

- From the Figma frames: `--navy-strong #102a4c`, `--accent #1d5ab5` (primary buttons), `--accent-hover #164a98`, `--band #ecf2fe`, `--radius-control 4px`.
- Semantic success/warning/danger text and surface pairs based on existing `#0F7B52`, `#9A5B00`, `#B3261E`.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96 px.
- Type scale: 12, 14, 16, 18, 20, 24, 32, 40, 56 px with disciplined line heights.
- Motion durations: 120 ms micro, 180 ms state, 280 ms expressive.
- Breakpoints: 480, 760, 960, 1024, 1280, 1440 px.
- Z-index scale for sticky header, modal, toast, and tooltip.

## Component inventory

| Primitive | File | Behaviour |
|---|---|---|
| Button | `src/components/ui/Button.jsx` | Variants, sizes, loading, `aria-busy`, icon support |
| Badge / StatusPill | `src/components/ui/Badge.jsx`, `StatusPill.jsx` | Semantic states with text labels, not colour alone |
| Card | `src/components/ui/Card.jsx` | Polymorphic `as`, subtle shadow, 8px radius |
| Field | `src/components/ui/Field.jsx` | Label, hint, `aria-describedby`, `role="alert"` error |
| Modal | `src/components/ui/Modal.jsx` | Radix Dialog, Escape, focus return, labelled title |
| Tabs / Select / Tooltip | `src/components/ui/*.jsx` | Radix JS primitives styled with project CSS |
| Skeleton | `src/components/ui/Skeleton.jsx` | Loading placeholder with reduced-motion-safe shimmer |
| EmptyState / ErrorState | `src/components/ui/*.jsx` | Actionable recovery copy from Figma inventory |
| DataTable | `src/components/ui/DataTable.jsx` | Semantic table, empty state, status cells |
| IconInput | `src/components/ui/IconInput.jsx` | Leading icon, show/hide for passwords |
| PageTransition | `src/components/motion/PageTransition.jsx` | Opacity fade on navigation; scroll to top or to the linked section |
| Reveal | `src/components/ui/Reveal.jsx` | Motion reveal with `useReducedMotion()` |

Feature patterns: `PropertyCard`, `FilterPanel`, `TrustReport`, `VerificationTimeline`, `ViewingRequestModal`, `WalkthroughPlayer`, public header/footer, dashboard shell.

## Layout rules

- Public pages use a contained max-width layout with generous vertical rhythm.
- Signed-in pages use a top bar, a main column and an optional side panel; the bar's links move to the bottom of the screen at 860px. Public pages have a bottom bar at 760px.
- Sticky actions on mobile must not obscure focusable content.
- Every page has one `h1`, visible skip link, landmark roles, and a clear empty/loading/error state.
- Cards use 8px radius; pills use 9999px radius; icons are `lucide-react` only.

## Responsive behaviour

| Width | Expected |
|---|---|
| 320 | Single column, collapsible nav, no horizontal overflow, touch targets ≥44px |
| 768 | Two-column cards/forms where readable; filter drawer |
| 1024 | Dashboard rail plus content; property gallery and trust report side-by-side |
| 1440 | Full cinematic hero, contained content, balanced whitespace |

## Accessibility

- Visible `:focus-visible` outline on all interactive elements.
- Errors announced with `role="alert"` and linked via `aria-describedby`.
- Dialogs labelled, Escape closes, focus returns to trigger.
- Status conveyed by text plus colour; no colour-only meaning.
- All motion gated by `prefers-reduced-motion`.
- No autoplay audio; walkthrough has captions, transcript, play/pause, and replay.
- Media placeholders explicitly labelled; no fake testimonials or statistics.

## Copy rules

Use `docs/source/figma-copy-inventory.md` verbatim for customer-facing copy. New explanatory text must be clearly labelled as project documentation, not a real platform claim. Final brand line for the walkthrough: `A verified rental platform prototype. Sample data for a student project.`

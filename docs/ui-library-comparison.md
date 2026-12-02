# UI Library Comparison

**Research date:** 2026-11-30.
**Decision rule:** adopt only what works in a JavaScript/JSX + plain CSS React 19 + Vite 8 project, with acceptable licensing, accessible behaviour, and a justifiable bundle cost.

## Summary

| Resource | Compatible form | License / terms | Verdict |
|---|---|---|---|
| 21st.dev | React + TypeScript + Tailwind, shadcn registry | Per-author ownership; attribution link required; terms updated 2026-07-20 | Inspiration only |
| Magic UI | TSX + Tailwind via shadcn-style registry | MIT | Reject direct install; inspiration only |
| React Bits | Explicit `JS` + `CSS` variants | MIT + Commons Clause; use inside app permitted, no component resale/redistribution | Selectively adopt |
| Aceternity UI | React 19 but Tailwind v4 + `.tsx`; Pro tier | Custom license restricting redistribution | Inspiration only |
| Motion Primitives | Motion + Tailwind + TypeScript; beta | MIT (file named `LICENCE.md`) | Inspiration only |
| shadcn/ui | JS opt-out exists, but Tailwind required | MIT | Borrow accessibility/composition patterns, do not install |
| Radix UI | Headless JS primitives | MIT | Adopt small set for hard interactions |
| Recharts | JavaScript charts | MIT | Adopt for real-data dashboards |
| TanStack Query | JavaScript server-state library | MIT | Adopt for API state |

## Findings

### 21st.dev

12,000+ hand-crafted components and themes installable through a registry CLI. The site states components are React + TypeScript + Tailwind and can run in Vite, but that directly conflicts with the no-TypeScript/plain-CSS constraint. Free accounts are limited to two prompts/install commands per day and terms require a visible link back to the original component page when copying.

### Magic UI

MIT licensed and actively maintained. Strong animated marketing blocks, but installation follows shadcn conventions with `tsx` imports, Tailwind classes, and `lib/utils.ts`. Some components add WebGL/canvas dependencies such as `cobe`, which conflicts with the performance budget.

### React Bits

The only candidate with first-class JavaScript + CSS variants: `@react-bits/<Name>-JS-CSS`. MIT + Commons Clause permits use as part of an application and prohibits selling or redistributing the components themselves, which is acceptable for this capstone. Some components add GSAP; heavy background/shader pieces need lazy loading and reduced-motion checks. Adopt only restrained text/reveal pieces after per-component audit.

### Aceternity UI

Official installation requires React 19 and Tailwind CSS v4 and states components are written in `.tsx`. The supplied GitHub URL is 404; the official site uses a custom license and Pro token for some items. Not compatible as a direct install.

### Motion Primitives

MIT licensed and uses the Motion runtime already present, but components are Tailwind + TypeScript and the project warns it is in beta with significant updates. Useful choreography reference only.

### shadcn/ui

Excellent accessible component APIs and documentation, with React 19 support and a JavaScript opt-out (`"tsx": false`). However Tailwind remains required. Use its dialog/field/tabs patterns as a checklist for the project's own `.jsx` primitives rather than installing the registry.

## Adopted stack

- Keep `lucide-react` for icons.
- Add `@tanstack/react-query` for server state.
- Add a small Radix set: dialog, dropdown-menu, tabs, select, tooltip.
- Add `recharts` for DB-backed dashboard charts.
- Selectively adapt React Bits `*-JS-CSS` components.
- Keep all styling in `src/styles/` with tokens; no Tailwind, TypeScript, or shadcn CLI output.

## Verification limits

The compatibility findings come from official READMEs/docs, registry metadata, and licenses checked on 2026-11-30. No component was installed or built in RentSafe during this comparison; runtime behaviour with the exact Vite 8 / React 19.3 combination remains unverified until Task 1 and Task 7 of the implementation plan.

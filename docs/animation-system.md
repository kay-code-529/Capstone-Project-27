# RentSafe Ghana Animation System

**Status:** Planned coherent animation stack. GSAP and Lenis are implemented on the homepage only (Task 9); AutoAnimate is not implemented yet.

## Decision

Use a small, layered stack with one primary animation library and narrowly scoped specialists:

| Layer | Library | Use | Decision |
|---|---|---|---|
| Component motion | Motion | Hero reveals, route/page transitions, modals, cards, tabs, verification timeline, form feedback, dashboard state changes | Adopt; already installed |
| DOM list/form polish | `@formkit/auto-animate` | Filter/sort reflow, notifications, validation messages, inspection checklist changes | Adopt |
| Cinematic scroll sequence | `gsap` + `@gsap/react` | Homepage story beats and optional scroll-scrubbed verification narrative; not ordinary UI | Adopt selectively |
| Homepage smooth scroll pilot | `lenis` | Cinematic homepage only; never dashboards/modals/nested scroll | Adopt as pilot |
| Designed vector art | `lottie-web` | Only if a designer supplies Bodymovin JSON | Defer |
| 3D/WebGL | Three.js | No current product requirement | Reject |

## Why this combination

- Motion supports React 19, has clear reduced-motion APIs (`MotionConfig reducedMotion="user"`, `useReducedMotion()`), and already exists in `package.json`.
- AutoAnimate is about 4 kB gzip, reduced-motion-aware by default, and ideal for add/remove/move transitions in lists.
- GSAP + ScrollTrigger is best for the one authored cinematic sequence, but its imperative model is too costly for ordinary components.
- Lenis is small and respects reduced motion, but smooth scrolling can harm dense dashboards, nested scroll regions, and low-end mobile devices.
- Lottie requires After Effects/Bodymovin assets that do not exist.
- Three.js has a large payload, manual GPU resource lifecycle, and weak accessibility/performance fit for this product.

## Usage map

| Screen/area | Primary | Secondary | Avoid |
|---|---|---|---|
| Homepage | Motion staged reveals, GSAP story beats, Motion `useScroll` walk (`HomeWalk`: sticky photo crossfade with captions) | Lenis homepage-only, CSS `flex-grow` area accordion, React Bits JS/CSS text reveal | Three.js, autoplay audio |
| Browse results | Motion `layout` + CSS hover, 3D tilt on property cards (`useTilt`, mouse only) | AutoAnimate filter reflow | GSAP timelines |
| Property detail | Motion gallery/modal/timeline | CSS transform hover | Lenis in nested gallery |
| Auth/forms | CSS focus/error styling + Motion feedback | AutoAnimate validation messages | Heavy timeline engines |
| Dashboards | CSS transitions, Motion tab/panel changes | AutoAnimate rows/notifications | Lenis, GSAP |
| Verification timeline | Motion stagger/`layout`/`whileInView` | Lottie badge only if supplied | Three.js |

## Reduced-motion contract

- The app is wrapped in `<MotionConfig reducedMotion="user">` by `AppMotionProvider`, which loads only Motion's `domAnimation` features.
- Call `useReducedMotion()` for any custom fallback; opacity may remain, transform/layout motion stops.
- Keep AutoAnimate defaults; never set `disrespectUserMotionPreference: true`.
- Use `gsap.matchMedia()` with a `reduceMotion: '(prefers-reduced-motion: reduce)'` branch and `useGSAP()` cleanup.
- Keep Lenis `respectReducedMotion: true`.
- The opening intro (`SiteIntro`, CSS keyframes) plays on every full page load (refresh included, not on in-app navigation), ends early on a click or Escape (no visible skip button), and never plays under `prefers-reduced-motion: reduce`; the page underneath is already rendered.
- The homepage walk renders a static list of its stops (with the sample tag and Browse link) when `useReducedMotion()` is true; the area accordion drops its transitions; card tilt only runs for a mouse under `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)`.
- If Lottie is ever added, implement a manual `matchMedia` listener and `goToAndStop()` fallback.
- No library should disable user preferences.

## Performance budget

- Prefer `transform` and `opacity`; avoid layout-thrashing animation.
- Lazy-load GSAP, Lenis, Recharts, and heavy routes.
- No continuous animation in dashboards.
- No particle/shader/WebGL backgrounds.
- No autoplay media with sound.
- Re-measure the production bundle after each animation addition; the main chunk is 451.43 kB (2026-12-02), below the 500 kB warning.

## QA checks

- At 320/768/1024/1440: no horizontal overflow, no console errors, controls reachable by keyboard.
- With reduced motion enabled: no auto-advance, no smooth-scroll hijack, content remains fully visible.
- Walkthrough: play/pause/replay, captions, transcript, nine scenes, no audio autoplay.
- Browser smoke is not human QA; manual cross-browser/device/accessibility signoff remains pending.

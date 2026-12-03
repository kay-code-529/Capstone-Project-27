import { useEffect } from 'react';

// Homepage-only motion. GSAP and Lenis load in their own chunks, and everything
// runs inside gsap.matchMedia so a reduced-motion preference reverts it all.
export function useCinematicMotion(scopeRef) {
  useEffect(() => {
    let cancelled = false;
    let media;

    // Motion is an enhancement: without ResizeObserver (Lenis needs it) or if a
    // chunk fails to load, the page stays fully visible and static.
    if (
      typeof window.ResizeObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
      import('lenis/dist/lenis.css'),
    ])
      .then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
        if (cancelled || !scopeRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        media = gsap.matchMedia(scopeRef.current);

        media.add('(prefers-reduced-motion: no-preference)', () => {
          const lenis = new Lenis({ autoRaf: false });
          const tick = (time) => lenis.raf(time * 1000);
          lenis.on('scroll', ScrollTrigger.update);
          gsap.ticker.add(tick);

          gsap.from('[data-story-beat]', {
            y: 32,
            opacity: 0,
            duration: 0.6,
            stagger: 0.15,
            scrollTrigger: { trigger: '[data-story]', start: 'top 75%', once: true },
          });

          // The hero photo drifts slower than the page, and the text lifts away.
          gsap.to('.hero__photo', {
            yPercent: 14,
            ease: 'none',
            scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
          });
          gsap.to('.hero__inner', {
            y: -40,
            opacity: 0.35,
            ease: 'none',
            scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true },
          });

          return () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
          };
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      media?.revert();
    };
  }, [scopeRef]);
}

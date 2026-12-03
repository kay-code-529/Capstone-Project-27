import { useEffect } from 'react';

// What fades in as it scrolls into view. Anything already on screen when it
// appears is left alone, so nothing above the fold ever blinks or waits.
export const REVEAL_SELECTOR = [
  '.section-heading',
  '.card',
  '.property-card',
  '.detail-section',
  '.walkthrough-player',
  '.safety-callout__inner',
  '.final-cta__inner',
  '.feedback-list > li',
  '.prose > h2',
  '.credit-list > li',
].join(',');

const STAGGER_MS = 70;
const MAX_STAGGER = 5;

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll reveal for everything inside `scopeRef`, including content that
 * loads later. The hidden state lives only in CSS behind `data-reveal="hidden"`,
 * which is set only on elements the observer found below the fold, so if motion is off,
 * unsupported or broken, the page simply stays visible. A new `resetKey`
 * (the page path) starts again for the new page.
 */
export function useScrollReveal(scopeRef, resetKey) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || typeof window.IntersectionObserver !== 'function' || prefersReducedMotion()) return undefined;

    const show = (element) => {
      // Siblings arriving together cascade instead of popping in at once.
      const siblings = element.parentElement
        ? [...element.parentElement.children].filter((child) => child.dataset.reveal === 'hidden')
        : [];
      const order = Math.min(Math.max(siblings.indexOf(element), 0), MAX_STAGGER);
      element.style.setProperty('--reveal-delay', `${order * STAGGER_MS}ms`);
      element.dataset.reveal = 'shown';
    };

    // The observer's first report on an element says where it really is once
    // layout has settled. On screen (or above): leave it alone. Below the
    // fold: hide it, out of sight, until it scrolls into view.
    const judged = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      const arriving = [];
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!judged.has(target)) {
          judged.add(target);
          const belowFold = boundingClientRect.top > window.innerHeight;
          if (!belowFold || target.parentElement?.closest('[data-reveal="hidden"]')) {
            observer.unobserve(target);
            continue;
          }
          target.dataset.reveal = 'hidden';
          continue;
        }
        if (isIntersecting && target.dataset.reveal === 'hidden') arriving.push(target);
      }
      arriving.forEach(show);
      arriving.forEach((element) => observer.unobserve(element));
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    const seen = new WeakSet();
    const register = (root) => {
      const found = root.matches?.(REVEAL_SELECTOR) ? [root] : [];
      found.push(...(root.querySelectorAll?.(REVEAL_SELECTOR) ?? []));
      for (const element of found) {
        // Skip what another animation already owns (Reveal, the homepage story).
        if (seen.has(element) || element.closest('[data-motion-managed], [data-story]')) continue;
        seen.add(element);
        observer.observe(element);
      }
    };

    register(scope);
    const mutations = new MutationObserver((records) => {
      for (const record of records) record.addedNodes.forEach((node) => { if (node.nodeType === 1) register(node); });
    });
    mutations.observe(scope, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      scope.querySelectorAll('[data-reveal]').forEach((element) => {
        delete element.dataset.reveal;
        element.style.removeProperty('--reveal-delay');
      });
    };
  }, [scopeRef, resetKey]);
}

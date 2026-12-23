import { useCallback } from 'react';

const MAX_TILT_DEG = 6;

function canTilt() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
}

/**
 * Pointer handlers that tilt an element toward a mouse cursor and move a light
 * sheen with it, through CSS variables (see `.tilt` in motion.css). Touch,
 * pens and reduced motion get no tilt.
 */
export function useTilt() {
  const onPointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || !canTilt()) return;
    const element = event.currentTarget;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    element.style.setProperty('--tilt-x', `${((0.5 - y) * MAX_TILT_DEG * 2).toFixed(2)}deg`);
    element.style.setProperty('--tilt-y', `${((x - 0.5) * MAX_TILT_DEG * 2).toFixed(2)}deg`);
    element.style.setProperty('--sheen-x', `${(x * 100).toFixed(1)}%`);
    element.style.setProperty('--sheen-y', `${(y * 100).toFixed(1)}%`);
    element.dataset.tilting = 'true';
  }, []);

  const onPointerLeave = useCallback((event) => {
    const element = event.currentTarget;
    element.style.removeProperty('--tilt-x');
    element.style.removeProperty('--tilt-y');
    delete element.dataset.tilting;
  }, []);

  return { onPointerMove, onPointerLeave };
}

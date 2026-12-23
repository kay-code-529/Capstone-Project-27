import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTilt } from './useTilt';

function cardAt() {
  const element = document.createElement('div');
  element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
  return element;
}

function allowTilt(allowed) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: allowed, media: query }));
}

describe('useTilt', () => {
  afterEach(() => vi.restoreAllMocks());

  it('tilts toward a mouse in the top-right corner and resets on leave', () => {
    allowTilt(true);
    const { result } = renderHook(() => useTilt());
    const card = cardAt();

    result.current.onPointerMove({ pointerType: 'mouse', currentTarget: card, clientX: 200, clientY: 0 });
    expect(card.style.getPropertyValue('--tilt-x')).toBe('6.00deg');
    expect(card.style.getPropertyValue('--tilt-y')).toBe('6.00deg');
    expect(card.dataset.tilting).toBe('true');

    result.current.onPointerLeave({ currentTarget: card });
    expect(card.style.getPropertyValue('--tilt-x')).toBe('');
    expect(card.dataset.tilting).toBeUndefined();
  });

  it('does nothing for touch, or when the device or reduced motion rules it out', () => {
    const { result } = renderHook(() => useTilt());
    const card = cardAt();

    allowTilt(true);
    result.current.onPointerMove({ pointerType: 'touch', currentTarget: card, clientX: 200, clientY: 0 });
    allowTilt(false);
    result.current.onPointerMove({ pointerType: 'mouse', currentTarget: card, clientX: 200, clientY: 0 });

    expect(card.style.getPropertyValue('--tilt-x')).toBe('');
    expect(card.dataset.tilting).toBeUndefined();
  });
});

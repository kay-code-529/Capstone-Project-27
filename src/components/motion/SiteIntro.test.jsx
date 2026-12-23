import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SiteIntro, { SLOGAN } from './SiteIntro.jsx';
import { INTRO_SEEN_KEY } from '../../local/introSeen.js';

function reduceMotion(reduce) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('SiteIntro', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.documentElement.style.overflow = '';
  });

  it('plays once per visit with the name and slogan, then gets out of the way', () => {
    reduceMotion(false);
    const { unmount } = render(<SiteIntro />);
    expect(screen.getByTestId('site-intro')).toHaveTextContent('RentSafe');
    expect(screen.getByText(SLOGAN)).toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('hidden');

    act(() => { vi.advanceTimersByTime(2700); });
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.queryByTestId('site-intro')).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('');
    expect(window.sessionStorage.getItem(INTRO_SEEN_KEY)).toBe('1');
    unmount();

    render(<SiteIntro />);
    expect(screen.queryByTestId('site-intro')).not.toBeInTheDocument();
  });

  it('has no skip button, and ends early on a click or the Escape key', () => {
    reduceMotion(false);
    const { unmount } = render(<SiteIntro />);
    expect(screen.queryByRole('button', { name: /skip/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('site-intro'));
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.queryByTestId('site-intro')).not.toBeInTheDocument();
    unmount();

    window.sessionStorage.clear();
    render(<SiteIntro />);
    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.queryByTestId('site-intro')).not.toBeInTheDocument();
  });

  it('never plays when the visitor prefers reduced motion', () => {
    reduceMotion(true);
    render(<SiteIntro />);
    expect(screen.queryByTestId('site-intro')).not.toBeInTheDocument();
  });
});

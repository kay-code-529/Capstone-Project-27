import { useContext } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MotionConfigContext, useReducedMotionConfig } from 'motion/react';
import { beforeEach, expect, test, vi } from 'vitest';
import App from './App.jsx';
import AppMotionProvider from './components/motion/AppMotionProvider.jsx';

beforeEach(() => {
  window.history.pushState({}, '', '/');
  vi.stubGlobal('matchMedia', (query) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
});

test('renders RentSafe Ghana brand and navigation landmarks', () => {
  render(<App />);
  expect(screen.getAllByText(/RentSafe Ghana/i).length).toBeGreaterThan(0);
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});

test('the app follows the reduced-motion setting and then moves nothing on page change', () => {
  function Probe() {
    const { reducedMotion } = useContext(MotionConfigContext);
    return <p>{`${reducedMotion} ${useReducedMotionConfig()}`}</p>;
  }
  const { unmount } = render(<AppMotionProvider><Probe /></AppMotionProvider>);
  expect(screen.getByText('user true')).toBeInTheDocument();
  unmount();

  const { container } = render(<App />);
  const page = container.querySelector('[data-page-transition]');
  expect(page).toBeInTheDocument();
  expect(page.style.transform).not.toMatch(/translate/);
});

test('changing route swaps the page but keeps one set of landmarks', async () => {
  render(<App />);
  await userEvent.click(screen.getAllByRole('link', { name: /how verification works/i })[0]);
  expect(await screen.findByRole('heading', { level: 1, name: /how verification works/i })).toBeInTheDocument();
  for (const role of ['banner', 'main', 'contentinfo']) expect(screen.getAllByRole(role)).toHaveLength(1);
});

test('lazy pages load inside the public layout', async () => {
  window.history.pushState({}, '', '/terms');
  render(<App />);
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: /privacy & terms/i })).toBeInTheDocument();
});

test('a link to a section of a lazy page scrolls to it', async () => {
  const scrolled = [];
  Element.prototype.scrollIntoView = function scrollIntoView() { scrolled.push(this.id); };
  window.history.pushState({}, '', '/how-verification-works#inspection-standards');
  render(<App />);
  await waitFor(() => expect(scrolled).toContain('inspection-standards'));
  delete Element.prototype.scrollIntoView;
});

test('only the browser storage backend touches browser storage', () => {
  // src/local/ is the switchable browser storage mode; pages and hooks never use storage directly.
  const sources = import.meta.glob(['./**/*.{js,jsx}', '!./**/*.test.*', '!./local/**'], { query: '?raw', import: 'default', eager: true });
  expect(Object.keys(sources).length).toBeGreaterThan(50);
  const offenders = Object.entries(sources).filter(([, text]) => /\b(local|session)Storage\b/.test(text));
  expect(offenders.map(([file]) => file)).toEqual([]);
});

test('the signed-out visitor is sent to sign in from a role page', async () => {
  window.history.pushState({}, '', '/admin');
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
    ok: false,
    status: 401,
    json: async () => ({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }),
  })));
  render(<App />);
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(await screen.findByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
});

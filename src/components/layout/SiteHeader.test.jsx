import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, test, vi } from 'vitest';
import { AuthProvider } from '../../state/AuthProvider.jsx';
import SiteHeader from './SiteHeader.jsx';

const RENTER_USER = {
  id: 'user-1',
  email: 'renter@example.com',
  fullName: 'Demo Renter',
  role: 'RENTER',
  status: 'ACTIVE',
};

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function renderHeader() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AuthProvider>
          <SiteHeader />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test('a failed sign-out keeps the session and shows the error in the header', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url) => {
      if (url === '/api/auth/me') return Promise.resolve(jsonResponse(200, { user: RENTER_USER }));
      if (url === '/api/auth/logout') {
        return Promise.resolve(
          jsonResponse(403, {
            error: { code: 'CSRF_FAILED', message: 'CSRF token mismatch.', details: null },
          }),
        );
      }
      return Promise.reject(new Error(`Unexpected request ${url}`));
    }),
  );

  renderHeader();

  await screen.findByRole('link', { name: /dashboard/i });
  await userEvent.click(screen.getByRole('button', { name: /sign out/i }));

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(/CSRF_FAILED/);
  expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';
import InspectorDashboardPage from './InspectorDashboardPage.jsx';
import InspectionPage from './InspectionPage.jsx';

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function stubSession(user = null) {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        user
          ? jsonResponse(200, { user })
          : jsonResponse(401, {
              error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
            }),
      );
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function AuthStatus() {
  const { status } = useAuth();
  return <span data-testid="auth-status">{status}</span>;
}

beforeEach(() => {
  stubSession();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('all five checklist items and notes are required before approval', async () => {
  stubSession({
    id: 'inspector-1',
    email: 'inspector@demo.rensafe.gh',
    fullName: 'RentSafe Inspector',
    role: 'INSPECTOR',
    status: 'ACTIVE',
  });
  render(
    <MemoryRouter initialEntries={['/inspector/RS-442']}>
      <AppProviders>
        <AuthStatus />
        <Routes>
          <Route path="/inspector/:id" element={<InspectionPage />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );

  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));
  expect(screen.getByText(/all five checks and inspection notes are required/i)).toBeInTheDocument();
});

test('completed checklist sends listing to admin review, not verified', async () => {
  stubSession({
    id: 'inspector-1',
    email: 'inspector@demo.rensafe.gh',
    fullName: 'RentSafe Inspector',
    role: 'INSPECTOR',
    status: 'ACTIVE',
  });
  render(
    <MemoryRouter initialEntries={['/inspector/RS-442']}>
      <AppProviders>
        <AuthStatus />
        <Routes>
          <Route path="/inspector" element={<InspectorDashboardPage />} />
          <Route path="/inspector/:id" element={<InspectionPage />} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );

  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  const checks = screen.getAllByRole('checkbox');
  for (const check of checks) await userEvent.click(check);
  await userEvent.type(screen.getByLabelText(/inspector notes/i), 'All checks passed on site during inspection.');
  await userEvent.click(screen.getByRole('button', { name: /approve and send to admin/i }));
  expect(screen.getByText(/inspection approved/i)).toBeInTheDocument();
  expect(screen.getByText(/sent to administrator for final verification/i)).toBeInTheDocument();
});

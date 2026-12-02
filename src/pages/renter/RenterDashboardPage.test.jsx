import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';
import RenterDashboardPage from './RenterDashboardPage.jsx';
import ReportPage from './ReportPage.jsx';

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

function SeedSaved() {
  const { dispatch } = useAppData();
  return <button type="button" onClick={() => dispatch({ type: A['PROPERTY/SAVE'], id: 'RS-2894' })}>seed-save</button>;
}

beforeEach(() => {
  stubSession();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('saved properties appear on renter dashboard', async () => {
  render(
    <MemoryRouter>
      <AppProviders>
        <SeedSaved />
        <RenterDashboardPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'seed-save' }));
  expect(screen.getByText(/Modern 2-Bedroom Apartment/i)).toBeInTheDocument();
});

test('report submission creates a case and shows saved state', async () => {
  stubSession({
    id: 'renter-1',
    email: 'renter@demo.rentsafe.gh',
    fullName: 'Kofi Mensah',
    role: 'RENTER',
    status: 'ACTIVE',
  });
  render(
    <MemoryRouter>
      <AppProviders>
        <ReportPage />
      </AppProviders>
    </MemoryRouter>,
  );

  await userEvent.selectOptions(screen.getByLabelText(/issue type/i), 'Property does not match the listing');
  await userEvent.type(screen.getByLabelText(/what happened\?/i), 'The meter reading does not match the listing.');
  await userEvent.type(screen.getByLabelText(/contact email/i), 'kofi@example.com');
  await userEvent.click(screen.getByRole('button', { name: /submit report/i }));
  expect(screen.getByText(/Your report has been saved for review/i)).toBeInTheDocument();
});

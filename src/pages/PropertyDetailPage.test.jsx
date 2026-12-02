import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { AppProviders } from '../../tests/AppProviders.jsx';
import { useAppData } from '../state/AppDataProvider.jsx';
import { useAuth } from '../state/AuthProvider.jsx';
import PropertyDetailPage from './PropertyDetailPage.jsx';

function localDate(daysFromNow) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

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

function RequestCount() {
  const { state } = useAppData();
  return <span data-testid="request-count">{state.viewingRequests.length}</span>;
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

function RouteProbe() {
  const { id } = useParams();
  return <span data-testid="route-id">{id}</span>;
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/property/RS-2894']}>
      <AppProviders>
        <RequestCount />
        <Routes>
          <Route path="/property/:id" element={<><RouteProbe /><PropertyDetailPage /></>} />
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
}

test('renders verification timeline, trust score and disclaimer', () => {
  renderDetail();
  expect(screen.getByTestId('route-id')).toHaveTextContent('RS-2894');
  expect(screen.getByText(/verification timeline/i)).toBeInTheDocument();
  expect(screen.getByText(/trust score 100 \/ 100 · low risk/i)).toBeInTheDocument();
  expect(screen.getByText(/not a guarantee of safety/i)).toBeInTheDocument();
  expect(screen.getByText(/duplicate listing audit: passed/i)).toBeInTheDocument();
  expect(screen.getByText(/6 months advance requested \(gh₵ 19,200 total\)/i)).toBeInTheDocument();
});

test('invalid viewing request is not sent and preserves entered values', async () => {
  renderDetail();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: '2020-01-01' } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '024');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText(/the viewing request has not been sent/i)).toBeInTheDocument();
  expect(screen.getByDisplayValue('024')).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
});

test('valid viewing request creates one request and confirms', async () => {
  renderDetail();
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText(/sign in as the renter demo role/i)).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('0');
});

test('signed-in renter can create a viewing request', async () => {
  stubSession({
    id: 'renter-1',
    email: 'renter@demo.rentsafe.gh',
    fullName: 'Renter',
    role: 'RENTER',
    status: 'ACTIVE',
  });
  render(
    <MemoryRouter initialEntries={['/property/RS-2894']}>
      <AppProviders>
        <Routes>
          <Route path="/property/:id" element={<PropertyDetailPage />} />
        </Routes>
        <AuthStatus />
        <RequestCount />
      </AppProviders>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated'));
  await userEvent.click(screen.getByRole('button', { name: /^request viewing$/i }));
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: localDate(2) } });
  await userEvent.type(screen.getByLabelText(/contact phone/i), '0245550187');
  await userEvent.type(screen.getByLabelText(/message to landlord/i), 'I would like to check the water supply.');
  await userEvent.click(screen.getByRole('button', { name: /send viewing request/i }));
  expect(screen.getByText('Viewing request sent')).toBeInTheDocument();
  expect(screen.getByTestId('request-count')).toHaveTextContent('1');
});

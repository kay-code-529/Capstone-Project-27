import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, test, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import ForgotPasswordPage from './ForgotPasswordPage.jsx';

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function stubAuthFetch(requestResponse) {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
        }),
      );
    }
    if (url === '/api/auth/password-reset/request') return Promise.resolve(requestResponse);
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderForgot() {
  return render(
    <MemoryRouter>
      <AppProviders>
        <ForgotPasswordPage />
      </AppProviders>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('requests a reset link from the API and shows a generic acceptance message', async () => {
  const fetchMock = stubAuthFetch(
    jsonResponse(202, { message: 'If the account exists, a reset link has been issued.' }),
  );
  renderForgot();

  await userEvent.clear(screen.getByLabelText(/email address/i));
  await userEvent.type(screen.getByLabelText(/email address/i), 'renter@example.com');
  await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

  await screen.findByRole('status');
  expect(screen.getByText(/if an account matches renter@example\.com/i)).toBeInTheDocument();

  const requestCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/password-reset/request');
  expect(requestCall[1]).toMatchObject({ method: 'POST' });
  expect(JSON.parse(requestCall[1].body)).toEqual({ email: 'renter@example.com' });
});

test('shows a server error code when the reset request fails', async () => {
  stubAuthFetch(
    jsonResponse(429, {
      error: { code: 'RATE_LIMITED', message: 'Too many requests.', details: null },
    }),
  );
  renderForgot();

  await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/RATE_LIMITED/));
});

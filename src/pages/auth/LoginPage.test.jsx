import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, test, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import LoginPage from './LoginPage.jsx';

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function stubAuthFetch(loginResponse) {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
        }),
      );
    }
    if (url === '/api/auth/login') return Promise.resolve(loginResponse);
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderLogin() {
  return render(
    <MemoryRouter>
      <AppProviders>
        <LoginPage />
      </AppProviders>
    </MemoryRouter>,
  );
}

afterEach(() => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('login pre-fills demo credentials for selected role without logging in', async () => {
  const fetchMock = stubAuthFetch(jsonResponse(200, { user: { id: 'u1', email: 'a@b.gh', role: 'INSPECTOR' } }));
  renderLogin();

  await userEvent.click(screen.getByRole('button', { name: /inspector/i }));
  expect(screen.getByLabelText(/email address/i)).toHaveValue('inspector@demo.rensafe.gh');
  expect(fetchMock.mock.calls.some(([url]) => url === '/api/auth/login')).toBe(false);
});

test('demo role switcher is labelled as a non-secure credential prefill', () => {
  stubAuthFetch(jsonResponse(200, { user: null }));
  renderLogin();

  expect(screen.getByText(/non-secure demo only/i)).toBeInTheDocument();
  expect(screen.getByText(/prefills the form/i)).toBeInTheDocument();
});

test('login posts credentials and displays the server validation code on the field', async () => {
  document.cookie = 'XSRF-TOKEN=browser-token';
  const fetchMock = stubAuthFetch(
    jsonResponse(422, {
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed.',
        details: [
          { field: 'password', message: 'Password must be between 8 and 128 characters.' },
        ],
      },
    }),
  );
  renderLogin();

  await userEvent.clear(screen.getByLabelText(/email address/i));
  await userEvent.type(screen.getByLabelText(/email address/i), 'renter@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'short');
  await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));

  await waitFor(() =>
    expect(screen.getByText(/VALIDATION_FAILED: Password must be between 8 and 128 characters\./i)).toBeInTheDocument(),
  );

  const loginCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/login');
  expect(loginCall[1]).toMatchObject({
    method: 'POST',
    headers: { 'X-XSRF-TOKEN': 'browser-token' },
  });
  expect(JSON.parse(loginCall[1].body)).toEqual({
    email: 'renter@example.com',
    password: 'short',
  });
});

test('login shows the server error code for bad credentials', async () => {
  stubAuthFetch(
    jsonResponse(401, {
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.', details: null },
    }),
  );
  renderLogin();

  await userEvent.clear(screen.getByLabelText(/email address/i));
  await userEvent.type(screen.getByLabelText(/email address/i), 'renter@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'WrongPassword1');
  await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/INVALID_CREDENTIALS/));
});

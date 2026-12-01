import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, test, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import ResetPasswordPage from './ResetPasswordPage.jsx';

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function stubAuthFetch(resetResponse) {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
        }),
      );
    }
    if (url === '/api/auth/password-reset/reset-token') return Promise.resolve(resetResponse);
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderReset(initialEntries = ['/reset-password']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProviders>
        <ResetPasswordPage />
      </AppProviders>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('password reset validation blocks weak password', async () => {
  renderReset();

  await userEvent.type(screen.getByLabelText(/new password/i), 'short');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'short');
  await userEvent.click(screen.getByRole('button', { name: /save new password/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/at least 12 characters/i);
});

test('reset posts the token and matching passwords to the API', async () => {
  const fetchMock = stubAuthFetch(
    jsonResponse(200, { message: 'Password updated. Please sign in again.' }),
  );
  renderReset(['/reset-password?token=reset-token']);

  await userEvent.type(screen.getByLabelText(/new password/i), 'StrongPass123');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'StrongPass123');
  await userEvent.click(screen.getByRole('button', { name: /save new password/i }));

  await screen.findByRole('status');
  expect(screen.getByRole('heading', { name: /your password has been changed/i })).toBeInTheDocument();

  const resetCall = fetchMock.mock.calls.find(
    ([url]) => url === '/api/auth/password-reset/reset-token',
  );
  expect(resetCall[1]).toMatchObject({ method: 'POST' });
  expect(JSON.parse(resetCall[1].body)).toEqual({
    password: 'StrongPass123',
    confirmPassword: 'StrongPass123',
  });
});

test('reset without a token shows the expired-link path without posting', async () => {
  const fetchMock = stubAuthFetch(jsonResponse(200, { message: 'unused' }));
  renderReset(['/reset-password']);

  await userEvent.type(screen.getByLabelText(/new password/i), 'StrongPass123');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'StrongPass123');
  await userEvent.click(screen.getByRole('button', { name: /save new password/i }));

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/reset link is invalid or has expired/i));
  expect(
    fetchMock.mock.calls.some(([url]) => String(url).includes('/password-reset/')),
  ).toBe(false);
});

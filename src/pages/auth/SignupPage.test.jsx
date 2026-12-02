import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, test, vi } from 'vitest';
import { AppProviders } from '../../../tests/AppProviders.jsx';
import SignupPage from './SignupPage.jsx';

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function stubAuthFetch(registerResponse) {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
        }),
      );
    }
    if (url === '/api/auth/register') return Promise.resolve(registerResponse);
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderSignup() {
  return render(
    <MemoryRouter>
      <AppProviders>
        <SignupPage />
      </AppProviders>
    </MemoryRouter>,
  );
}

async function fillSignup({ acceptTerms = true } = {}) {
  await userEvent.selectOptions(screen.getByLabelText(/account type/i), 'Landlord');
  await userEvent.type(screen.getByLabelText(/full name/i), 'Ama Mensah');
  await userEvent.type(screen.getByLabelText(/email address/i), 'ama@example.com');
  await userEvent.type(screen.getByLabelText(/phone number/i), '0244000000');
  await userEvent.type(screen.getByLabelText(/^password$/i), 'StrongPass123');
  await userEvent.type(screen.getByLabelText(/confirm password/i), 'StrongPass123');
  if (acceptTerms) {
    await userEvent.click(screen.getByRole('checkbox', { name: /terms and privacy policy/i }));
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('register posts the API payload without inventing a demo identity', async () => {
  const fetchMock = stubAuthFetch(
    jsonResponse(201, {
      user: {
        id: 'u2',
        email: 'ama@example.com',
        fullName: 'Ama Mensah',
        role: 'LANDLORD',
        status: 'ACTIVE',
      },
    }),
  );
  renderSignup();

  await fillSignup();
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));

  await screen.findByRole('status');
  expect(screen.getByText(/account has been created/i)).toBeInTheDocument();
  expect(screen.queryByText(/welcome, ama/i)).not.toBeInTheDocument();

  const registerCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/register');
  expect(registerCall[1]).toMatchObject({ method: 'POST' });
  expect(JSON.parse(registerCall[1].body)).toEqual({
    fullName: 'Ama Mensah',
    email: 'ama@example.com',
    phone: '0244000000',
    password: 'StrongPass123',
    confirmPassword: 'StrongPass123',
    role: 'LANDLORD',
  });
});

test('registration is blocked until the Terms and Privacy Policy are accepted', async () => {
  const fetchMock = stubAuthFetch(jsonResponse(201, { user: { id: 'u3' } }));
  renderSignup();

  await fillSignup({ acceptTerms: false });
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));

  expect(screen.getByRole('alert')).toHaveTextContent(/TERMS_REQUIRED/);
  expect(screen.getByText(/TERMS_REQUIRED: Accept the Terms and Privacy Policy to continue\./i)).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([url]) => url === '/api/auth/register')).toBe(false);
  expect(screen.queryByText(/account has been created/i)).not.toBeInTheDocument();
});

test('register maps server validation details onto the matching field', async () => {
  stubAuthFetch(
    jsonResponse(422, {
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed.',
        details: [{ field: 'email', message: 'Email must be a valid address.' }],
      },
    }),
  );
  renderSignup();

  await fillSignup();
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));

  await waitFor(() =>
    expect(screen.getByText(/VALIDATION_FAILED: Email must be a valid address\./i)).toBeInTheDocument(),
  );
});

test('register shows EMAIL_IN_USE as a server error code', async () => {
  stubAuthFetch(
    jsonResponse(409, {
      error: {
        code: 'EMAIL_IN_USE',
        message: 'An account with this email already exists.',
        details: null,
      },
    }),
  );
  renderSignup();

  await fillSignup();
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/EMAIL_IN_USE/));
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, test, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider.jsx';
import RoleRoute from '../components/layout/RoleRoute.jsx';

const ADMIN_USER = {
  id: 'user-1',
  email: 'admin@example.com',
  fullName: 'Demo Administrator',
  role: 'ADMIN',
  status: 'ACTIVE',
};

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

function renderAuth(ui, { client = makeClient(), initialEntries = ['/'] } = {}) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function SessionProbe() {
  const { user, status, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="user">{user ? `${user.email}:${user.role}` : 'none'}</span>
      <span data-testid="stored">{window.localStorage.getItem('rentsafe.session.v1') || 'empty'}</span>
      <button type="button" onClick={() => login({ email: 'admin@example.com', password: 'Secret123' })}>
        Log in
      </button>
      <button type="button" onClick={() => logout()}>Log out</button>
    </div>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('shows a loading session state before /api/auth/me resolves', async () => {
  let resolveMe;
  const pending = new Promise((resolve) => {
    resolveMe = resolve;
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((url) => (url === '/api/auth/me' ? pending : Promise.reject(new Error(`Unexpected request ${url}`)))),
  );

  renderAuth(<SessionProbe />);

  expect(screen.getByTestId('status')).toHaveTextContent('loading');
  expect(screen.getByTestId('user')).toHaveTextContent('none');

  resolveMe(jsonResponse(200, { user: ADMIN_USER }));

  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
  expect(screen.getByTestId('user')).toHaveTextContent('admin@example.com:admin');
});

test('login posts credentials and keeps only the returned user in memory', async () => {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve(
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
        }),
      );
    }
    if (url === '/api/auth/login') {
      return Promise.resolve(jsonResponse(200, { user: ADMIN_USER }));
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);

  renderAuth(<SessionProbe />);
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));

  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('admin@example.com:admin'));
  expect(screen.getByTestId('status')).toHaveTextContent('authenticated');

  const loginCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/login');
  expect(loginCall).toBeTruthy();
  expect(loginCall[1]).toMatchObject({ method: 'POST', credentials: 'include' });
  expect(JSON.parse(loginCall[1].body)).toEqual({
    email: 'admin@example.com',
    password: 'Secret123',
  });

  expect(screen.getByTestId('stored')).toHaveTextContent('empty');
  expect(window.localStorage.getItem('rentsafe.session.v1')).toBeNull();
  expect(JSON.stringify(window.localStorage)).not.toContain('Secret123');
});

test('logout clears the user and the guarded route redirects to login', async () => {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') return Promise.resolve(jsonResponse(200, { user: ADMIN_USER }));
    if (url === '/api/auth/logout') {
      return Promise.resolve({
        ok: true,
        status: 204,
        json: async () => {
          throw new Error('204 responses have no body');
        },
      });
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);

  renderAuth(
    <Routes>
      <Route
        path="/admin"
        element={
          <RoleRoute allow={['admin']}>
            <SessionProbe />
            <p>Admin area</p>
          </RoleRoute>
        }
      />
      <Route path="/login" element={<p>Login screen</p>} />
    </Routes>,
    { initialEntries: ['/admin'] },
  );

  await screen.findByText('Admin area');
  await userEvent.click(screen.getByRole('button', { name: /log out/i }));

  await screen.findByText('Login screen');
  expect(screen.queryByText('Admin area')).not.toBeInTheDocument();

  const logoutCall = fetchMock.mock.calls.find(([url]) => url === '/api/auth/logout');
  expect(logoutCall).toBeTruthy();
  expect(logoutCall[1]).toMatchObject({ method: 'POST' });
});

test("RoleRoute allow={['admin']} blocks a renter", async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url) =>
      url === '/api/auth/me'
        ? Promise.resolve(jsonResponse(200, { user: { ...ADMIN_USER, role: 'RENTER' } }))
        : Promise.reject(new Error(`Unexpected request ${url}`)),
    ),
  );

  renderAuth(
    <Routes>
      <Route
        path="/admin"
        element={
          <RoleRoute allow={['admin']}>
            <p>Admin area</p>
          </RoleRoute>
        }
      />
      <Route path="/login" element={<p>Login screen</p>} />
    </Routes>,
    { initialEntries: ['/admin'] },
  );

  expect(await screen.findByText('Login screen')).toBeInTheDocument();
  expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
});

test('RoleRoute shows a session loading state before deciding access', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));

  renderAuth(
    <Routes>
      <Route
        path="/admin"
        element={
          <RoleRoute allow={['admin']}>
            <p>Admin area</p>
          </RoleRoute>
        }
      />
    </Routes>,
    { initialEntries: ['/admin'] },
  );

  expect(screen.getByRole('status')).toHaveTextContent(/checking your session/i);
  expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
});

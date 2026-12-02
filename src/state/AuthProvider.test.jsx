import { act, render, screen, waitFor } from '@testing-library/react';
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

async function flushAsyncWork() {
  await act(async () => {
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function SessionProbe() {
  const { user, status, login, logout, logoutError, signIn, setRole } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="user">{user ? `${user.email}:${user.role}` : 'none'}</span>
      <span data-testid="stored">{window.localStorage.getItem('rentsafe.session.v1') || 'empty'}</span>
      <span data-testid="auth-error">{logoutError || 'none'}</span>
      <span data-testid="legacy-helpers">{`${typeof signIn}:${typeof setRole}`}</span>
      <button type="button" onClick={() => login({ email: 'admin@example.com', password: 'Secret123' })}>
        Log in
      </button>
      <button type="button" onClick={() => logout()}>Log out</button>
    </div>
  );
}

afterEach(() => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0';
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
  document.cookie = 'XSRF-TOKEN=test-token';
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
  expect(loginCall[1]).toMatchObject({
    method: 'POST',
    credentials: 'include',
    headers: { 'X-XSRF-TOKEN': 'test-token' },
  });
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

test('failed logout keeps the server session and surfaces the error', async () => {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') return Promise.resolve(jsonResponse(200, { user: ADMIN_USER }));
    if (url === '/api/auth/logout') {
      return Promise.resolve(
        jsonResponse(403, {
          error: { code: 'CSRF_FAILED', message: 'CSRF token mismatch.', details: null },
        }),
      );
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);

  renderAuth(<SessionProbe />);
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));

  await userEvent.click(screen.getByRole('button', { name: /log out/i }));

  await waitFor(() => expect(screen.getByTestId('auth-error')).toHaveTextContent(/CSRF_FAILED/));
  expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
  expect(screen.getByTestId('user')).toHaveTextContent('admin@example.com:admin');
  expect(screen.getByTestId('stored')).toHaveTextContent('empty');
});

test('a delayed unauthenticated /me cannot overwrite a successful login', async () => {
  let resolveMe;
  const pendingMe = new Promise((resolve) => {
    resolveMe = resolve;
  });
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') return pendingMe;
    if (url === '/api/auth/login') return Promise.resolve(jsonResponse(200, { user: ADMIN_USER }));
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  const client = makeClient();

  renderAuth(<SessionProbe />, { client });
  expect(screen.getByTestId('status')).toHaveTextContent('loading');

  await userEvent.click(screen.getByRole('button', { name: /log in/i }));
  await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('admin@example.com:admin'));

  resolveMe(
    jsonResponse(401, {
      error: { code: 'UNAUTHENTICATED', message: 'Authentication required.', details: null },
    }),
  );
  await flushAsyncWork();
  expect(client.getQueryData(['auth', 'session'])).toMatchObject({
    email: 'admin@example.com',
    role: 'admin',
  });
  expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
  expect(screen.getByTestId('user')).toHaveTextContent('admin@example.com:admin');
});

test('a delayed authenticated /me cannot restore the user after logout', async () => {
  let resolveMe;
  const pendingMe = new Promise((resolve) => {
    resolveMe = resolve;
  });
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/me') return pendingMe;
    if (url === '/api/auth/logout') {
      return Promise.resolve({ ok: true, status: 204, json: async () => null });
    }
    return Promise.reject(new Error(`Unexpected request ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);

  const client = makeClient();

  renderAuth(<SessionProbe />, { client });
  expect(screen.getByTestId('status')).toHaveTextContent('loading');

  // Log out while the initial /me request is still in flight, then let the
  // stale authenticated response arrive. It must not restore the user.
  await userEvent.click(screen.getByRole('button', { name: /log out/i }));
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));

  resolveMe(jsonResponse(200, { user: ADMIN_USER }));
  await flushAsyncWork();
  // Assert the cache directly: the DOM can lag the cache and hide the race.
  expect(client.getQueryData(['auth', 'session'])).toBeNull();
  expect(screen.getByTestId('auth-error')).toHaveTextContent('none');
  expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
  expect(screen.getByTestId('user')).toHaveTextContent('none');
});

test('does not expose a non-API signIn or setRole shortcut', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  renderAuth(<SessionProbe />);
  expect(screen.getByTestId('legacy-helpers')).toHaveTextContent('undefined:undefined');
});

test("RoleRoute allow={['admin']} shows an access denied state for an authenticated renter", async () => {
  const fetchMock = vi.fn((url) =>
    url === '/api/auth/me'
      ? Promise.resolve(jsonResponse(200, { user: { ...ADMIN_USER, role: 'RENTER' } }))
      : Promise.reject(new Error(`Unexpected request ${url}`)),
  );
  vi.stubGlobal('fetch', fetchMock);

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

  expect(await screen.findByRole('alert')).toHaveTextContent(/access denied/i);
  expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
  expect(screen.queryByText('Login screen')).not.toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([url]) => url === '/api/auth/login')).toBe(false);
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

test('signing out drops one user\'s cached records but keeps public listings', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['renter', 'saved'], { data: [] });
  client.setQueryData(['viewingRequests'], { data: [] });
  client.setQueryData(['properties', 'featured'], { data: [] });
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (url === '/api/auth/logout') return { ok: true, status: 204, json: async () => null };
    return {
      ok: true,
      status: 200,
      json: async () => ({ user: { id: 'renter-1', role: 'RENTER', fullName: 'Ama' } }),
    };
  }));
  function SignOut() {
    const { status, logout } = useAuth();
    return <button type="button" onClick={logout}>{status}</button>;
  }
  render(
    <QueryClientProvider client={client}>
      <AuthProvider><SignOut /></AuthProvider>
    </QueryClientProvider>,
  );

  await userEvent.click(await screen.findByRole('button', { name: 'authenticated' }));
  await screen.findByRole('button', { name: 'anonymous' });

  expect(client.getQueryData(['renter', 'saved'])).toBeUndefined();
  expect(client.getQueryData(['viewingRequests'])).toBeUndefined();
  expect(client.getQueryData(['properties', 'featured'])).toBeDefined();
});

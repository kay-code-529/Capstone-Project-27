import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProviders } from './AppProviders.jsx';

export function apiUser(role) {
  return {
    id: `${role}-1`,
    email: `${role}@example.com`,
    fullName: `Demo ${role}`,
    role: role.toUpperCase(),
    status: 'ACTIVE',
  };
}

export function listOf(data) {
  return {
    data,
    pagination: { page: 1, pageSize: 50, totalItems: data.length, totalPages: data.length ? 1 : 0 },
  };
}

export function failure(status, code, message, details = null) {
  return { status, payload: { error: { code, message, details } } };
}

/**
 * Stubs fetch with a `"METHOD /path"` map. A handler is a payload, or a function
 * returning either a payload or `{ status, payload }`. Query strings are ignored
 * when matching. Returns the recorded calls.
 */
export function stubApi(user, routes = {}) {
  const calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options = {}) => {
      const method = options.method ?? 'GET';
      const path = String(url).split('?')[0];
      const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
      const body = options.body && !isForm ? JSON.parse(options.body) : options.body;
      calls.push({ method, path, body, headers: options.headers });
      if (path === '/api/auth/me') {
        return user
          ? { ok: true, status: 200, json: async () => ({ user }) }
          : { ok: false, status: 401, json: async () => failure(401, 'UNAUTHENTICATED', 'x').payload };
      }
      const handler = routes[`${method} ${path}`];
      if (handler === undefined) throw new Error(`Unexpected request ${method} ${path}`);
      const result = typeof handler === 'function' ? handler(body, calls) : handler;
      const status = result?.status && 'payload' in result ? result.status : 200;
      const payload = result && typeof result === 'object' && 'payload' in result ? result.payload : result;
      return { ok: status < 400, status, json: async () => payload };
    }),
  );
  return calls;
}

export function renderAt(route, path, element, extra = null) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders>
        <Routes>
          <Route path={path} element={element} />
          {extra}
        </Routes>
      </AppProviders>
    </MemoryRouter>,
  );
}

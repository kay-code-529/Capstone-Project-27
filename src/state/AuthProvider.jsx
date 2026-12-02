import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  QueryClient,
  QueryClientContext,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiError, apiFetch } from '../api/client.js';

const SESSION_QUERY_KEY = ['auth', 'session'];

const PUBLIC_USER_FIELDS = [
  'id',
  'email',
  'fullName',
  'phone',
  'role',
  'status',
  'createdAt',
  'updatedAt',
];

const AuthContext = createContext(null);

export const initialSession = {
  signedIn: false,
  role: 'renter',
  email: '',
  name: '',
  remember: false,
};

// Keep only the public-safe user fields the API already returns. Passwords,
// hashes and session tokens never enter React state or browser storage.
export function toSessionUser(user) {
  if (!user || typeof user !== 'object') return null;
  const projected = {};
  for (const field of PUBLIC_USER_FIELDS) {
    if (user[field] !== undefined) projected[field] = user[field];
  }
  if (typeof projected.role === 'string') projected.role = projected.role.toLowerCase();
  return projected;
}

function readCsrfToken() {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = 'XSRF-TOKEN=';
  const entry = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return entry.slice(prefix.length);
  }
}

function csrfHeaders() {
  const token = readCsrfToken();
  return token ? { 'X-XSRF-TOKEN': token } : undefined;
}

function formatAuthError(error) {
  if (!error) return '';
  const code = error.code || 'REQUEST_FAILED';
  const message = error.message || 'Something went wrong. Please try again.';
  return `${code} — ${message}`;
}

async function fetchSession() {
  try {
    const payload = await apiFetch('/api/auth/me');
    return toSessionUser(payload?.user);
  } catch (error) {
    // A 401 from /api/auth/me simply means there is no session yet.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

function AuthStateProvider({ children }) {
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: fetchSession,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
  const [logoutError, setLogoutError] = useState('');

  const user = sessionQuery.data ?? null;
  const status = sessionQuery.isPending
    ? 'loading'
    : user
      ? 'authenticated'
      : 'anonymous';

  const loginMutation = useMutation({
    mutationFn: ({ email, password }) =>
      apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        headers: csrfHeaders(),
      }),
    onSuccess: async (payload) => {
      setLogoutError('');
      await queryClient.cancelQueries({ queryKey: SESSION_QUERY_KEY });
      queryClient.setQueryData(SESSION_QUERY_KEY, toSessionUser(payload?.user));
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/auth/logout', { method: 'POST', headers: csrfHeaders() }),
  });

  const registerMutation = useMutation({
    mutationFn: (input) =>
      apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: input.fullName,
          email: input.email,
          ...(input.phone ? { phone: input.phone } : {}),
          password: input.password,
          confirmPassword: input.confirmPassword,
          role: String(input.role || 'RENTER').toUpperCase(),
        },
        headers: csrfHeaders(),
      }),
  });

  const requestResetMutation = useMutation({
    mutationFn: (email) =>
      apiFetch('/api/auth/password-reset/request', {
        method: 'POST',
        body: { email },
        headers: csrfHeaders(),
      }),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ token, password, confirmPassword }) =>
      apiFetch(`/api/auth/password-reset/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: { password, confirmPassword },
        headers: csrfHeaders(),
      }),
  });

  const logout = useCallback(async () => {
    setLogoutError('');
    try {
      await queryClient.cancelQueries({ queryKey: SESSION_QUERY_KEY });
      await logoutMutation.mutateAsync();
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
    } catch (error) {
      // The HttpOnly session cookie is still valid when the API rejects
      // logout, so keep the current user and surface the failure.
      setLogoutError(formatAuthError(error));
    }
  }, [logoutMutation, queryClient]);

  const session = useMemo(
    () => ({
      signedIn: Boolean(user),
      role: user?.role || 'renter',
      email: user?.email || '',
      name: user?.fullName || '',
      remember: false,
    }),
    [user],
  );

  const value = {
    user,
    status,
    logoutError,
    login: (credentials) => loginMutation.mutateAsync(credentials),
    logout,
    register: (input) => registerMutation.mutateAsync(input),
    requestReset: (email) => requestResetMutation.mutateAsync(email),
    resetPassword: ({ token, password, confirmPassword }) =>
      resetPasswordMutation.mutateAsync({ token, password, confirmPassword }),
    // Compatibility alias used by the header, account page, and viewing modal.
    session,
    signOut: logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }) {
  const parentClient = useContext(QueryClientContext);
  const [ownedClient] = useState(() =>
    parentClient
      ? null
      : new QueryClient({
          defaultOptions: {
            queries: { retry: false, refetchOnWindowFocus: false },
            mutations: { retry: false },
          },
        }),
  );

  if (parentClient) {
    return <AuthStateProvider>{children}</AuthStateProvider>;
  }

  return (
    <QueryClientProvider client={ownedClient}>
      <AuthStateProvider>{children}</AuthStateProvider>
    </QueryClientProvider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

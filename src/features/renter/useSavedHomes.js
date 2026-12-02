import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';
import { useAuth } from '../../state/AuthProvider.jsx';

const SAVED_KEY = ['renter', 'saved'];

export function useSavedHomes() {
  const { user } = useAuth();
  return useQuery({
    queryKey: SAVED_KEY,
    queryFn: () => apiFetch('/api/renter/saved'),
    enabled: user?.role === 'renter',
  });
}

/**
 * Save state for listing cards. Anonymous visitors are sent to sign in, and
 * roles that cannot save homes get no toggle at all.
 */
export function useSaveToggle() {
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const saved = useSavedHomes();
  const savedIds = new Set((saved.data?.data ?? []).map((home) => home.id));

  const mutation = useMutation({
    mutationFn: ({ id, remove }) =>
      apiSend(`/api/renter/saved/${encodeURIComponent(id)}`, { method: remove ? 'DELETE' : 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_KEY }),
  });

  let toggle;
  if (user?.role === 'renter') {
    toggle = (id) => mutation.mutate({ id, remove: savedIds.has(id) });
  } else if (status === 'anonymous') {
    toggle = () => navigate('/login', { state: { from: location.pathname + location.search } });
  }

  return { savedIds, toggle, error: mutation.error };
}

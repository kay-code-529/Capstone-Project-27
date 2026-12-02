import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

export function useNotifications({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch('/api/notifications'),
    enabled,
    staleTime: 30_000,
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiSend(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';

/** The server scopes this list: renters see their own, landlords see owned listings. */
export function useViewingRequests() {
  return useQuery({
    queryKey: ['viewingRequests'],
    queryFn: () => apiFetch('/api/viewing-requests?pageSize=50'),
  });
}

function usePatchRequest(action) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) =>
      apiSend(`/api/viewing-requests/${encodeURIComponent(id)}/${action}`, { method: 'PATCH', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['viewingRequests'] }),
  });
}

export const useRescheduleRequest = () => usePatchRequest('reschedule');
export const useCancelRequest = () => usePatchRequest('cancel');
export const useRespondToRequest = () => usePatchRequest('respond');

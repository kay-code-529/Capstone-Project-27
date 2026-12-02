import { useMutation, useQueryClient } from '@tanstack/react-query';
import { csrfHeaders } from '../../api/csrf.js';
import { apiFetch } from '../../api/client.js';

export function useViewingRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ propertyId, preferredDate, preferredTime, phone, message }) =>
      apiFetch('/api/viewing-requests', {
        method: 'POST',
        headers: csrfHeaders(),
        body: {
          propertyId,
          preferredDate,
          preferredTime,
          phone,
          ...(message && message.trim() ? { message: message.trim() } : {}),
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['viewingRequests'] });
    },
  });
}

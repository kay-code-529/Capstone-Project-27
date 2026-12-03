import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';
import { apiSend } from '../../api/csrf.js';
import { useAuth } from '../../state/AuthProvider.jsx';

const ownReviewKey = (propertyId) => ['properties', 'review', propertyId];

/** The signed-in renter's own rating of a home, and whether they may rate it. */
export function useOwnReview(propertyId) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ownReviewKey(propertyId),
    queryFn: () => apiFetch(`/api/properties/${encodeURIComponent(propertyId)}/reviews/mine`),
    enabled: Boolean(propertyId) && String(user?.role ?? '').toLowerCase() === 'renter',
    retry: false,
  });
}

export function useSubmitReview(propertyId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rating, body }) =>
      apiSend(`/api/properties/${encodeURIComponent(propertyId)}/reviews`, {
        method: 'POST',
        body: { rating, body },
      }),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['properties', 'detail', propertyId] }),
      queryClient.invalidateQueries({ queryKey: ownReviewKey(propertyId) }),
    ]),
  });
}

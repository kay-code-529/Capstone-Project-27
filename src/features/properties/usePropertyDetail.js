import { useQuery } from '@tanstack/react-query';
import { ApiError, apiFetch } from '../../api/client.js';

export function usePropertyDetail(id) {
  const query = useQuery({
    queryKey: ['properties', 'detail', id],
    queryFn: () => apiFetch(`/api/properties/${encodeURIComponent(id)}`),
    enabled: Boolean(id),
    retry: false,
    staleTime: 30_000,
  });

  return {
    data: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    notFound: query.error instanceof ApiError && query.error.status === 404,
    refetch: query.refetch,
  };
}

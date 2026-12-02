import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';

const FEATURED_PATH = '/api/properties?verification=inspected&sort=trust_desc&pageSize=12';
const FEATURED_COUNT = 3;

// The list endpoint has no status filter, and an inspected listing can still be
// rejected by an admin, so only verified records are featured.
function toFeatured(page) {
  const rows = page?.data ?? [];
  return {
    featured: rows
      .filter((property) => String(property.status).toLowerCase() === 'verified')
      .slice(0, FEATURED_COUNT),
    totalInspected: page?.pagination?.totalItems ?? 0,
  };
}

export function usePublicProperties() {
  return useQuery({
    queryKey: ['properties', 'featured'],
    queryFn: () => apiFetch(FEATURED_PATH),
    select: toFeatured,
    staleTime: 30_000,
  });
}

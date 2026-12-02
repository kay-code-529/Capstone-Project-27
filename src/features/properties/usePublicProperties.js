import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';

const FEATURED_PATH = '/api/properties?verification=inspected&sort=trust_desc&pageSize=12';
const FEATURED_COUNT = 3;

// The list endpoint only returns verified records; keep the status filter as
// defense in depth so a future API change cannot leak unverified homes.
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

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';

const SORT_VALUES = {
  recommended: 'recommended',
  priceAsc: 'price_asc',
  priceDesc: 'price_desc',
  trustDesc: 'trust_desc',
  newest: 'newest',
};

const VERIFICATION_VALUES = {
  all: 'all',
  inspected: 'inspected',
  idChecked: 'id_checked',
  metersTested: 'meters_tested',
};

const RISK_VALUES = {
  all: 'all',
  low: 'low',
  mediumLow: 'medium',
  medium: 'medium',
  high: 'high',
};

const FILTER_KEYS = ['query', 'area', 'type', 'minPrice', 'maxPrice', 'bedrooms', 'verification', 'maxRisk'];

export function toPropertyQuery({ filters = {}, sort = 'recommended', page = 1, pageSize = 12 } = {}) {
  const params = new URLSearchParams();

  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value === undefined || value === null || value === '') continue;
    if (key === 'bedrooms' && value === 'any') continue;
    if (key === 'verification' && value === 'all') continue;
    if (key === 'maxRisk' && value === 'all') continue;
    params.set(key, String(value).trim());
  }

  if (params.has('verification')) {
    const checks = params.get('verification').split(',');
    params.set('verification', checks.map((check) => VERIFICATION_VALUES[check] ?? check).join(','));
  }
  if (params.has('maxRisk')) {
    params.set('maxRisk', RISK_VALUES[params.get('maxRisk')] ?? params.get('maxRisk'));
  }

  params.set('sort', SORT_VALUES[sort] ?? 'recommended');
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  return params;
}

export function useProperties({ filters = {}, sort = 'recommended', page = 1, pageSize = 12 } = {}) {
  const params = toPropertyQuery({ filters, sort, page, pageSize });
  const query = useQuery({
    queryKey: ['properties', 'list', params.toString()],
    queryFn: () => apiFetch(`/api/properties?${params.toString()}`),
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });

  return {
    data: query.data?.data ?? [],
    pagination: query.data?.pagination ?? null,
    facets: query.data?.facets ?? { areas: [], types: {} },
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

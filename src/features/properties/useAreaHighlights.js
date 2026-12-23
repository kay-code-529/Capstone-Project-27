import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../api/client.js';

const AREAS_PATH = '/api/properties?pageSize=50&sort=trust_desc';
const MAX_AREAS = 5;

/**
 * Groups verified listings by area: how many there are, the lowest rent and a
 * photo of one of them. Areas with a photo come first, then by listing count.
 */
export function toAreaHighlights(page) {
  const byArea = new Map();
  for (const property of page?.data ?? []) {
    if (String(property.status).toLowerCase() !== 'verified' || !property.area) continue;
    const entry = byArea.get(property.area) ?? { area: property.area, city: property.city, count: 0, fromRent: Infinity, photo: null };
    entry.count += 1;
    entry.fromRent = Math.min(entry.fromRent, Number(property.monthlyRent) || Infinity);
    const [image] = property.images ?? [];
    if (!entry.photo && image?.src && !image.src.endsWith('.svg')) entry.photo = image;
    byArea.set(property.area, entry);
  }
  return [...byArea.values()]
    .map((entry) => ({ ...entry, fromRent: Number.isFinite(entry.fromRent) ? entry.fromRent : null }))
    .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)) || b.count - a.count || a.area.localeCompare(b.area))
    .slice(0, MAX_AREAS);
}

export function useAreaHighlights() {
  return useQuery({
    queryKey: ['properties', 'areas'],
    queryFn: () => apiFetch(AREAS_PATH),
    select: toAreaHighlights,
    staleTime: 30_000,
  });
}

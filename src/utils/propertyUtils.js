import { utilitiesConfirmed } from '../../shared/inspection.js';
import { calculateTrust } from '../../shared/trust.js';

// Backwards-compatible frontend alias. The shared module owns the formula and
// stores bands as Low/Medium/High; the existing UI expects lowercase labels.
export function calculateTrustScore(property) {
  const { score, band, factors } = calculateTrust(property);
  return { score, riskBand: band.toLowerCase(), factors };
}

export function filterProperties(properties, filters = {}) {
  const {
    query = '',
    area,
    type,
    minPrice,
    maxPrice,
    bedrooms = 'any',
    verification = 'all',
    maxRisk = 'all',
    savedOnly = false,
    savedIds = [],
  } = filters;

  const needle = String(query).trim().toLowerCase();

  return properties.filter((property) => {
    if (needle && !`${property.title} ${property.area} ${property.city} ${property.addressLabel}`.toLowerCase().includes(needle)) return false;
    if (area && property.area !== area) return false;
    if (type && property.type !== type) return false;
    if (minPrice !== undefined && minPrice !== '' && property.monthlyRent < Number(minPrice)) return false;
    if (maxPrice !== undefined && maxPrice !== '' && property.monthlyRent > Number(maxPrice)) return false;
    if (bedrooms === '4+') {
      if (property.bedrooms < 4) return false;
    } else if (bedrooms !== 'any' && bedrooms !== '' && property.bedrooms !== Number(bedrooms)) {
      return false;
    }
    if (verification === 'inspected' && !property.inspectedAt) return false;
    if (verification === 'idChecked' && !property.landlord?.idChecked) return false;
    if (verification === 'metersTested' && !utilitiesConfirmed(property.inspection?.items)) return false;
    const { riskBand } = calculateTrustScore(property);
    if (maxRisk === 'low' && riskBand !== 'low') return false;
    if (maxRisk === 'mediumLow' && riskBand === 'high') return false;
    if (savedOnly && !savedIds.includes(property.id)) return false;
    return true;
  });
}

export function sortProperties(properties, sort = 'recommended') {
  const result = [...properties];
  switch (sort) {
    case 'priceAsc':
      return result.sort((a, b) => a.monthlyRent - b.monthlyRent);
    case 'priceDesc':
      return result.sort((a, b) => b.monthlyRent - a.monthlyRent);
    case 'trustDesc':
      return result.sort((a, b) => calculateTrustScore(b).score - calculateTrustScore(a).score);
    case 'newest':
      return result.sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    default:
      return result.sort((a, b) => {
        const rank = { verified: 0, inspection_complete: 1, changes_requested: 2, submitted: 3, draft: 4, rejected: 5 };
        return (rank[a.status] ?? 6) - (rank[b.status] ?? 6);
      });
  }
}

export function getVerificationSteps(property) {
  return [
    { label: 'Submitted', date: property.submittedAt, note: 'Digital intake complete', done: !!property.submittedAt },
    { label: 'Inspected', date: property.inspectedAt, note: 'On-site field audit conducted', done: !!property.inspectedAt },
    { label: 'Verified', date: property.verifiedAt, note: 'Compliance checked', done: !!property.verifiedAt },
  ];
}

export function formatRent(amount) {
  return `GH₵ ${Number(amount).toLocaleString('en-GH')}`;
}

export function getAdvanceTotal(property) {
  return property.monthlyRent * property.advanceMonths;
}

/** "Area, City, Region" without repeating a place the address already names. */
export function locationLine(property = {}) {
  const seen = new Set();
  return [property.addressLabel, property.city, property.region]
    .filter(Boolean)
    .flatMap((part) => String(part).split(','))
    .map((part) => part.trim())
    .filter((part) => {
      const key = part.toLowerCase();
      if (!part || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
}

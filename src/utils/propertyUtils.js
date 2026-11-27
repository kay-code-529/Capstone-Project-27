const ADVANCE_LIMIT = 6;

export function calculateTrustScore(property) {
  let score = 100;
  const factors = [];

  const add = (label, deduction, detail) => {
    if (deduction <= 0) return;
    score -= deduction;
    factors.push({ label, deduction, detail });
  };

  add(
    'Advance policy',
    property.advanceMonths > ADVANCE_LIMIT ? 30 : 0,
    property.advanceMonths > ADVANCE_LIMIT
      ? `${property.advanceMonths} months requested, above the ${ADVANCE_LIMIT}-month demonstration policy`
      : `${property.advanceMonths} months requested, within the ${ADVANCE_LIMIT}-month demonstration policy`,
  );
  add('Duplicate listing', property.duplicateFlag ? 20 : 0, property.duplicateFlag ? 'A conflicting listing is flagged for review' : 'No duplicate listing found');
  add('Inspection record', property.inspectedAt ? 0 : 20, property.inspectedAt ? 'Physical inspection completed' : 'No completed physical inspection record');
  add('Landlord identity', property.landlord?.idChecked ? 0 : 15, property.landlord?.idChecked ? 'Landlord identity checked in person' : 'Landlord identity not yet checked');
  add('Utilities', property.inspection?.items?.utilitiesConfirmed ? 0 : 10, property.inspection?.items?.utilitiesConfirmed ? 'Water and electricity confirmed on site' : 'Utilities not yet confirmed');
  add('Price benchmark', property.priceOutlier ? 5 : 0, property.priceOutlier ? 'Rent is outside the area benchmark' : 'Rent in line with area benchmark');
  add('Renter reports', property.reportCount > 0 ? 10 : 0, property.reportCount > 0 ? `${property.reportCount} unresolved renter report(s)` : 'No unresolved renter reports');

  score = Math.max(0, Math.min(100, score));
  const riskBand = score >= 85 ? 'low' : score >= 60 ? 'medium' : 'high';
  return { score, riskBand, factors };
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
    if (verification === 'metersTested' && !property.inspection?.items?.utilitiesConfirmed) return false;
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

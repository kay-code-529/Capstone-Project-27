import { utilitiesConfirmed } from './inspection.js';
import { ADVANCE_LIMIT_MONTHS } from './policy.js';

/**
 * Explainable trust estimate. The deductions mirror the
 * existing frontend formula; every recorded factor carries its own reason.
 */
export function calculateTrust(property) {
  let score = 100;
  const factors = [];

  const add = (label, deduction, detail) => {
    if (deduction <= 0) return;
    score -= deduction;
    factors.push({ label, deduction, detail });
  };

  add(
    'Advance policy',
    property.advanceMonths > ADVANCE_LIMIT_MONTHS ? 30 : 0,
    property.advanceMonths > ADVANCE_LIMIT_MONTHS
      ? `${property.advanceMonths} months requested, above the ${ADVANCE_LIMIT_MONTHS}-month advance policy`
      : `${property.advanceMonths} months requested, within the ${ADVANCE_LIMIT_MONTHS}-month advance policy`,
  );
  add('Duplicate listing', property.duplicateFlag ? 20 : 0, property.duplicateFlag ? 'A conflicting listing is flagged for review' : 'No duplicate listing found');
  add('Inspection record', property.inspectedAt ? 0 : 20, property.inspectedAt ? 'Physical inspection completed' : 'No completed physical inspection record');
  add('Landlord identity', property.landlord?.idChecked ? 0 : 15, property.landlord?.idChecked ? 'Landlord identity checked in person' : 'Landlord identity not yet checked');
  const utilities = utilitiesConfirmed(property.inspection?.items);
  add('Utilities', utilities ? 0 : 10, utilities ? 'Water supply and electricity meter confirmed on site' : 'Water and electricity not yet confirmed on site');
  add('Price benchmark', property.priceOutlier ? 5 : 0, property.priceOutlier ? 'Rent is outside the area benchmark' : 'Rent in line with area benchmark');
  add('Renter reports', property.reportCount > 0 ? 10 : 0, property.reportCount > 0 ? `${property.reportCount} unresolved renter report(s)` : 'No unresolved renter reports');

  score = Math.max(0, Math.min(100, score));
  const band = score >= 85 ? 'Low' : score >= 60 ? 'Medium' : 'High';
  return { score, band, factors };
}

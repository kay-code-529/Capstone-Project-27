import { describe, expect, it } from 'vitest';
import { calculateTrustScore, filterProperties, sortProperties, getVerificationSteps, locationLine } from './propertyUtils.js';
import { createInitialState } from '../data/seed.js';

const { properties } = createInitialState();
const clean = properties.find((p) => p.id === 'RS-2894');

describe('calculateTrustScore', () => {
  it('scores a fully checked listing 100 low risk', () => {
    expect(calculateTrustScore(clean).score).toBe(100);
    expect(calculateTrustScore(clean).riskBand).toBe('low');
  });

  it('deducts 30 for a 24-month advance and marks medium risk', () => {
    const flagged = { ...clean, advanceMonths: 24 };
    expect(calculateTrustScore(flagged).score).toBe(70);
    expect(calculateTrustScore(flagged).riskBand).toBe('medium');
    expect(calculateTrustScore(flagged).factors.some((f) => /advance/i.test(f.label))).toBe(true);
  });

  it('deducts for duplicate, missing inspection and reports', () => {
    const risky = { ...clean, duplicateFlag: true, inspectedAt: null, inspection: null, reportCount: 1 };
    expect(calculateTrustScore(risky).score).toBe(40);
    expect(calculateTrustScore(risky).riskBand).toBe('high');
  });
});

describe('filterProperties', () => {
  it('filters by price, area, type and bedrooms together', () => {
    const result = filterProperties(properties, { area: 'East Legon', type: 'Apartment / Flat', bedrooms: '2', minPrice: 1000, maxPrice: 4000 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((p) => p.monthlyRent >= 1000 && p.monthlyRent <= 4000)).toBe(true);
    expect(result.every((p) => p.bedrooms === 2)).toBe(true);
  });

  it('filters saved properties only when savedIds is supplied', () => {
    const result = filterProperties(properties, { savedOnly: true, savedIds: ['RS-2894'] });
    expect(result.map((p) => p.id)).toEqual(['RS-2894']);
  });

  it('returns empty array for an impossible budget', () => {
    expect(filterProperties(properties, { maxPrice: 1 })).toEqual([]);
  });
});

describe('sortProperties', () => {
  it('sorts by price ascending without mutating input', () => {
    const input = [...properties];
    const result = sortProperties(input, 'priceAsc');
    expect(result[0].monthlyRent).toBeLessThanOrEqual(result[1].monthlyRent);
    expect(input).toEqual(properties);
  });
});

describe('getVerificationSteps', () => {
  it('derives timeline from record dates', () => {
    const steps = getVerificationSteps(clean);
    expect(steps.map((s) => s.label)).toEqual(['Submitted', 'Inspected', 'Verified']);
    expect(steps.every((s) => s.done)).toBe(true);
  });
});

describe('locationLine', () => {
  it('does not repeat a city the address already names', () => {
    expect(locationLine({ addressLabel: 'Ambassadorial Enclave, East Legon, Accra', city: 'Accra', region: 'Greater Accra' }))
      .toBe('Ambassadorial Enclave, East Legon, Accra, Greater Accra');
    expect(locationLine({ city: 'Kumasi', region: 'Ashanti' })).toBe('Kumasi, Ashanti');
  });
});

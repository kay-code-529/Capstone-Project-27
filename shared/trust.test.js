import { describe, expect, it } from 'vitest';
import { ADVANCE_LIMIT_MONTHS } from './policy.js';
import { calculateTrust } from './trust.js';
import { createInitialState } from '../src/data/seed.js';

const { properties } = createInitialState();
const clean = properties.find((property) => property.id === 'RS-2894');

describe('ADVANCE_LIMIT_MONTHS', () => {
  it('is the six-month demonstration policy', () => {
    expect(ADVANCE_LIMIT_MONTHS).toBe(6);
  });
});

describe('calculateTrust', () => {
  it('scores a clean listing 100 Low', () => {
    const result = calculateTrust(clean);

    expect(result.score).toBe(100);
    expect(result.band).toBe('Low');
    expect(result.factors).toEqual([]);
  });

  it('deducts 30 for a 24-month advance', () => {
    const result = calculateTrust({ ...clean, advanceMonths: 24 });

    expect(result.score).toBe(70);
    expect(result.band).toBe('Medium');
    expect(result.factors).toEqual([
      expect.objectContaining({ label: 'Advance policy', deduction: 30 }),
    ]);
  });

  it('scores a duplicate listing without an inspection and with a report 40 High', () => {
    const risky = {
      ...clean,
      duplicateFlag: true,
      inspectedAt: null,
      inspection: null,
      reportCount: 1,
    };
    const result = calculateTrust(risky);

    expect(result.score).toBe(40);
    expect(result.band).toBe('High');
    // Duplicate, missing inspection, unconfirmed utilities, and one report.
    expect(result.factors.map((factor) => factor.deduction)).toEqual([20, 20, 10, 10]);
  });

  it('clamps the score between 0 and 100', () => {
    const result = calculateTrust({
      ...clean,
      advanceMonths: 24,
      duplicateFlag: true,
      inspectedAt: null,
      inspection: null,
      landlord: { idChecked: false },
      priceOutlier: true,
      reportCount: 5,
    });

    expect(result.score).toBe(0);
    expect(result.band).toBe('High');
  });

  it('gives every deduction a non-empty reason', () => {
    const result = calculateTrust({
      ...clean,
      advanceMonths: 24,
      duplicateFlag: true,
      inspectedAt: null,
      inspection: null,
      landlord: { idChecked: false },
      priceOutlier: true,
      reportCount: 1,
    });

    expect(result.factors.length).toBeGreaterThan(0);
    for (const factor of result.factors) {
      expect(factor.label.trim().length).toBeGreaterThan(0);
      expect(factor.deduction).toBeGreaterThan(0);
      expect(factor.detail.trim().length).toBeGreaterThan(0);
    }
  });
});

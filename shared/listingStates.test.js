import { describe, expect, it } from 'vitest';
import { transitionListing } from './listingStates.js';

describe('transitionListing', () => {
  it('allows every legal chain step', () => {
    const legal = [
      ['draft', 'submitted', 'landlord'],
      ['submitted', 'inspection_scheduled', 'admin'],
      ['submitted', 'inspection_scheduled', 'inspector'],
      ['inspection_scheduled', 'inspection_complete', 'inspector'],
      ['inspection_scheduled', 'changes_requested', 'inspector'],
      ['changes_requested', 'resubmitted', 'landlord'],
      ['resubmitted', 'inspection_scheduled', 'admin'],
      ['resubmitted', 'inspection_scheduled', 'inspector'],
      ['inspection_complete', 'verified', 'admin'],
      ['inspection_complete', 'rejected', 'admin'],
    ];

    for (const [from, to, role] of legal) {
      expect(transitionListing(from, to, role)).toBe(true);
    }
  });

  it('never lets an inspector verify or reject', () => {
    expect(transitionListing('inspection_complete', 'verified', 'inspector')).toBe(false);
    expect(transitionListing('inspection_complete', 'rejected', 'inspector')).toBe(false);
  });

  it('never lets an admin complete an inspection or request changes', () => {
    expect(transitionListing('inspection_scheduled', 'inspection_complete', 'admin')).toBe(false);
    expect(transitionListing('inspection_scheduled', 'changes_requested', 'admin')).toBe(false);
  });

  it('never lets a landlord complete, request changes, verify or reject', () => {
    expect(transitionListing('inspection_scheduled', 'inspection_complete', 'landlord')).toBe(false);
    expect(transitionListing('inspection_scheduled', 'changes_requested', 'landlord')).toBe(false);
    expect(transitionListing('inspection_complete', 'verified', 'landlord')).toBe(false);
    expect(transitionListing('inspection_complete', 'rejected', 'landlord')).toBe(false);
  });

  it('rejects unknown states and roles', () => {
    expect(transitionListing('draft', 'verified', 'admin')).toBe(false);
    expect(transitionListing('unknown', 'submitted', 'landlord')).toBe(false);
    expect(transitionListing('draft', 'submitted', 'renter')).toBe(false);
    expect(transitionListing('draft', 'unknown', 'landlord')).toBe(false);
  });
});

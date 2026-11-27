import { describe, expect, it } from 'vitest';
import { validateViewingRequest, validateListingDraft, validateResetPassword } from './validation.js';

const base = { date: '2026-11-30', time: '10:00 AM – 11:00 AM', phone: '0245550187', message: 'I would like to check the water supply.' };

describe('validateViewingRequest', () => {
  it('accepts a complete future request', () => {
    expect(validateViewingRequest(base, new Date('2026-11-27T00:00:00Z')).valid).toBe(true);
  });

  it('rejects past date and incomplete phone without altering values', () => {
    const result = validateViewingRequest({ ...base, date: '2026-11-01', phone: '024' }, new Date('2026-11-27T00:00:00Z'));
    expect(result.valid).toBe(false);
    expect(result.errors.date).toMatch(/future/i);
    expect(result.errors.phone).toBeTruthy();
    expect(base.phone).toBe('0245550187');
  });

  it('rejects a message over 400 characters', () => {
    expect(validateViewingRequest({ ...base, message: 'x'.repeat(401) }).valid).toBe(false);
  });
});

describe('validateListingDraft', () => {
  it('requires 4 photos and a declaration', () => {
    const result = validateListingDraft({
      title: 'Flat',
      type: 'Apartment / Flat',
      bedrooms: 2,
      bathrooms: 2,
      area: 'East Legon',
      monthlyRent: 3200,
      advanceMonths: 6,
      photos: [],
      idType: 'National ID',
      idNumber: 'GHA-000000000-0',
      declaration: false,
    });
    expect(result.errors.photos).toBeTruthy();
    expect(result.errors.declaration).toBeTruthy();
  });
});

describe('validateResetPassword', () => {
  it('requires 12 characters and matching confirmation', () => {
    const result = validateResetPassword({ password: 'short', confirm: 'different' });
    expect(result.errors.password).toMatch(/12 characters/i);
    expect(result.errors.confirm).toMatch(/match/i);
  });
});

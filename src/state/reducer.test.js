import { describe, expect, it } from 'vitest';
import { appReducer, initialAppState } from './reducer.js';
import A from './actions.js';

const allowAll = {
  premisesMatchPhotos: true,
  utilitiesConfirmed: true,
  landlordIdChecked: true,
  advanceWithinPolicy: true,
  noDuplicateListing: true,
};

describe('role guards', () => {
  it('denies verify from a renter', () => {
    const next = appReducer(initialAppState, { type: A['ADMIN/VERIFY'], id: 'RS-442', actorRole: 'renter' });
    expect(next).toBe(initialAppState);
  });

  it('denies inspection completion from a landlord', () => {
    const next = appReducer(initialAppState, { type: A['INSPECTION/COMPLETE'], id: 'RS-442', actorRole: 'landlord', items: allowAll, notes: 'Checked' });
    expect(next).toBe(initialAppState);
  });

  it('allows inspector request-changes action only for inspector role', () => {
    const next = appReducer(initialAppState, { type: A['INSPECTION/REQUEST_CHANGES'], id: 'RS-442', actorRole: 'renter', reason: 'bad' });
    expect(next).toBe(initialAppState);
  });
});

describe('inspection and policy gates', () => {
  it('denies approval with an incomplete checklist', () => {
    const next = appReducer(initialAppState, {
      type: A['INSPECTION/COMPLETE'],
      id: 'RS-442',
      actorRole: 'inspector',
      items: { ...allowAll, utilitiesConfirmed: false },
      notes: 'Water not running',
    });
    expect(next).toBe(initialAppState);
  });

  it('denies verification while advance exceeds 6 months', () => {
    const seeded = {
      ...initialAppState,
      properties: initialAppState.properties.map((p) => (p.id === 'RS-442' ? { ...p, status: 'inspection_complete', inspection: { ...(p.inspection || {}), items: allowAll } } : p)),
    };
    const next = appReducer(seeded, { type: A['ADMIN/VERIFY'], id: 'RS-442', actorRole: 'admin' });
    expect(next).toBe(seeded);
  });

  it('does not allow inspection completion to mark over-6-month policy as compliant', () => {
    const next = appReducer(initialAppState, {
      type: A['INSPECTION/COMPLETE'],
      id: 'RS-442',
      actorRole: 'inspector',
      items: allowAll,
      notes: 'All checks passed on site.',
    });
    expect(next).toBe(initialAppState);
  });

  it('records only one escrow hold after a failed simulation is retried', () => {
    const held = appReducer(initialAppState, { type: A['ESCROW/START'], amount: 19200, actorRole: 'renter' });
    const failed = appReducer(held, { type: A['ESCROW/FAIL'], actorRole: 'renter', error: 'connection interrupted' });
    const retried = appReducer(failed, { type: A['ESCROW/RETRY'], amount: 19200, actorRole: 'renter' });
    expect(retried.escrow.attempts).toBe(1);
    expect(retried.escrow.status).toBe('held');
    expect(retried.notifications.filter((n) => /deposit held/i.test(n.message))).toHaveLength(1);
  });

  it('saves and unsaves a property', () => {
    const saved = appReducer(initialAppState, { type: A['PROPERTY/SAVE'], id: 'RS-2894' });
    expect(saved.savedPropertyIds).toContain('RS-2894');
    expect(appReducer(saved, { type: A['PROPERTY/UNSAVE'], id: 'RS-2894' }).savedPropertyIds).not.toContain('RS-2894');
  });
});

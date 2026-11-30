import { describe, expect, it } from 'vitest';
import { buildDemoRows, down, SEEDED_AT } from '../seeders/20261130000001-demo.js';

const EXPECTED_DELETE_ORDER = [
  'auditLogs',
  'policySettings',
  'escrowSimulations',
  'notifications',
  'reports',
  'savedProperties',
  'viewingRequests',
  'reviews',
  'duplicateFlags',
  'trustAssessments',
  'inspections',
  'mediaAssets',
  'properties',
  'passwordResetTokens',
  'users',
];

describe('demo seeder rollback', () => {
  it('stamps every seeded row with the stable marker', () => {
    for (const rows of Object.values(buildDemoRows())) {
      for (const row of rows) {
        expect(row.createdAt).toEqual(SEEDED_AT);
        expect(row.updatedAt).toEqual(SEEDED_AT);
      }
    }
  });

  it('deletes only rows carrying the stable seed marker, in reverse dependency order', async () => {
    const calls = [];
    const queryInterface = {
      bulkDelete: async (table, where) => {
        calls.push({ table, where });
      },
    };

    await down(queryInterface);

    expect(calls.map((call) => call.table)).toEqual(EXPECTED_DELETE_ORDER);
    for (const call of calls) {
      expect(call.where).toEqual({ createdAt: SEEDED_AT });
      expect(call.where).not.toHaveProperty('id');
    }

    const currentIds = new Set(buildDemoRows().users.map((user) => user.id));
    expect(currentIds.has(calls.at(-1).where.id)).toBe(false);
  });
});

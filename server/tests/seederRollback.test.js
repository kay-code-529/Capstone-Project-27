import { describe, expect, it } from 'vitest';
import { Op, Sequelize } from 'sequelize';
import {
  buildDemoRows,
  DEMO_ID_PREFIX,
  down,
  SEEDED_AT,
} from '../seeders/20261130000001-demo.js';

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

const NON_DEMO_ID = 'ffffffff-ffff-4fff-afff-ffffffffffff';

function likePatternMatches(pattern, value) {
  const escaped = String(pattern)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/%/g, '.*');
  return new RegExp(`^${escaped}$`).test(String(value));
}

function discriminatorPattern(column, where) {
  return where[column]?.logic?.[Op.like];
}

function matchesWhere(row, where) {
  return Object.entries(where).every(([column, condition]) => {
    const pattern = condition?.logic?.[Op.like];
    if (pattern !== undefined) {
      return likePatternMatches(pattern, row[column]);
    }
    return row[column] === condition;
  });
}

async function captureDeleteCalls() {
  const calls = [];
  await down({
    bulkDelete: async (table, where) => {
      calls.push({ table, where });
    },
  });
  return calls;
}

describe('demo seeder rollback', () => {
  it('uses a fixed hex discriminator on deterministic demo UUIDs', () => {
    expect(DEMO_ID_PREFIX).toMatch(/^[0-9a-f]{8}$/i);

    for (const rows of Object.values(buildDemoRows())) {
      for (const row of rows) {
        expect(row.createdAt).toEqual(SEEDED_AT);
        expect(row.updatedAt).toEqual(SEEDED_AT);
        if (row.id) {
          expect(row.id).toHaveLength(36);
          expect(row.id.startsWith(DEMO_ID_PREFIX)).toBe(true);
        }
      }
    }
  });

  it('deletes only rows carrying both the timestamp and discriminator, in reverse dependency order', async () => {
    const calls = await captureDeleteCalls();

    expect(calls.map((call) => call.table)).toEqual(EXPECTED_DELETE_ORDER);
    for (const call of calls) {
      const discriminatorColumn = call.table === 'savedProperties' ? 'userId' : 'id';
      expect(call.where.createdAt).toBe(SEEDED_AT);
      expect(discriminatorPattern(discriminatorColumn, call.where)).toBe(
        `${DEMO_ID_PREFIX}%`,
      );
    }
  });

  it('does not match a non-demo row stamped with SEEDED_AT', async () => {
    const calls = await captureDeleteCalls();
    const usersWhere = calls.find((call) => call.table === 'users').where;
    const sequelize = new Sequelize('postgres://demo@localhost:5432/rentsafe_test', {
      logging: false,
    });

    try {
      const sql = sequelize.getQueryInterface().queryGenerator.deleteQuery(
        'users',
        usersWhere,
        {},
      );
      expect(sql).toContain(`CAST("id" AS TEXT) LIKE '${DEMO_ID_PREFIX}%'`);
    } finally {
      await sequelize.close();
    }

    const demoUser = buildDemoRows().users[0];
    const nonDemoRow = { id: NON_DEMO_ID, createdAt: SEEDED_AT };

    expect(matchesWhere(demoUser, usersWhere)).toBe(true);
    expect(matchesWhere(nonDemoRow, usersWhere)).toBe(false);
  });
});

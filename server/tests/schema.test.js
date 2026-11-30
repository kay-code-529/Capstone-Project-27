import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { DataTypes, Sequelize } from 'sequelize';
import { down as migrateDown, ENUM_TYPES, up as migrateUp } from '../migrations/20261130000000-initial.js';
import { buildDemoRows, DEMO_SEED_COUNTS, down as seedDown, up as seedUp } from '../seeders/20261130000001-demo.js';

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || '';

// A missing URL must be reported as SKIPPED, never as a passing database suite.
const describeWithDatabase = TEST_DATABASE_URL ? describe : describe.skip;

const TABLES = [
  'users',
  'passwordResetTokens',
  'properties',
  'mediaAssets',
  'inspections',
  'trustAssessments',
  'duplicateFlags',
  'reviews',
  'viewingRequests',
  'savedProperties',
  'reports',
  'notifications',
  'escrowSimulations',
  'policySettings',
  'auditLogs',
];

function assertDisposableTestUrl(url) {
  const parsed = new URL(url);
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  const marker = `${databaseName} ${parsed.hostname}`.toLowerCase();
  if (!marker.includes('test')) {
    throw new Error('TEST_DATABASE_URL must name a clearly disposable test database (host or database must include "test").');
  }
  return parsed;
}

describeWithDatabase('schema migration and demo seeder', () => {
  let sequelize;

  afterAll(async () => {
    if (sequelize) await sequelize.close();
  });

  it('creates tables, enforces constraints, seeds sample counts, and rolls back', async () => {
    assertDisposableTestUrl(TEST_DATABASE_URL);
    sequelize = new Sequelize(TEST_DATABASE_URL, { logging: false });
    await sequelize.authenticate();
    const queryInterface = sequelize.getQueryInterface();
    const rows = buildDemoRows();

    // Start from an empty disposable database without touching any other target.
    await queryInterface.dropAllTables({ cascade: true });
    for (const enumType of ENUM_TYPES) {
      await sequelize.query(`DROP TYPE IF EXISTS "${enumType}" CASCADE`);
    }

    await migrateUp(queryInterface, DataTypes);

    const tablesAfterUp = await queryInterface.showAllTables();
    for (const table of TABLES) {
      expect(tablesAfterUp).toContain(table);
    }

    await seedUp(queryInterface, DataTypes);

    for (const [table, expected] of Object.entries(DEMO_SEED_COUNTS)) {
      const [result] = await sequelize.query(`SELECT COUNT(*)::int AS count FROM "${table}"`);
      expect(result[0].count, `${table} row count`).toBe(expected);
    }

    const rejectInsert = async (table, row) => {
      await expect(queryInterface.bulkInsert(table, [row])).rejects.toThrow();
    };

    await rejectInsert('users', { ...rows.users[0], id: randomUUID() });
    await rejectInsert('properties', {
      ...rows.properties[0],
      id: randomUUID(),
      landlordId: randomUUID(),
      reference: 'FK-CHECK',
    });

    const token = {
      id: randomUUID(),
      userId: rows.users[0].id,
      tokenHash: 'demo-duplicate-token',
      expiresAt: new Date('2026-12-01T00:00:00.000Z'),
      usedAt: null,
      createdAt: new Date('2026-11-30T00:00:00.000Z'),
      updatedAt: new Date('2026-11-30T00:00:00.000Z'),
    };
    await queryInterface.bulkInsert('passwordResetTokens', [token]);
    await rejectInsert('passwordResetTokens', { ...token, id: randomUUID() });

    await rejectInsert('mediaAssets', { ...rows.mediaAssets[0], id: randomUUID() });
    await rejectInsert('reports', { ...rows.reports[0], id: randomUUID() });
    await rejectInsert('escrowSimulations', { ...rows.escrowSimulations[0], id: randomUUID() });

    await seedDown(queryInterface, DataTypes);
    const [remainingUsers] = await sequelize.query('SELECT COUNT(*)::int AS count FROM "users"');
    expect(remainingUsers[0].count).toBe(0);

    await migrateDown(queryInterface, DataTypes);
    const tablesAfterDown = await queryInterface.showAllTables();
    for (const table of TABLES) {
      expect(tablesAfterDown).not.toContain(table);
    }
  }, 60_000);
});
